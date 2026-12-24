import type { Request, Response } from 'express'
import { DeleteProjectSchema, SignInSchema, SignUpSchema } from '../types'
import { prisma } from '@repo/database'
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import { randomBytes } from "node:crypto"
import { OAuth2Client } from "google-auth-library"
import { GOOGLE_CLIENT_ID, JWT_SECERET, SALT_BCRYPT } from '../config'
import { GoogleSignInSchema } from "../types"

const googleClient = new OAuth2Client()

export const SignUp = async (req: Request, res: Response) => {
    const parsedData = SignUpSchema.safeParse(req.body)

    if (!parsedData.success) {
        console.log("heool")
        return res.status(411).json({
            message: 'Validation failed'
        })
    }

    try {
        const existUser = await prisma.user.findUnique({
            where: {
                username: parsedData.data.username
            }
        })

        if (existUser) {
            return res.status(409).json({
                message: "User already exist"
            })
        }

        const PlainPassword = parsedData.data?.password
        const encryptedPassword = await bcrypt.hash(PlainPassword, SALT_BCRYPT)
        const user = await prisma.user.create({
            data: {
                username: parsedData.data.username,
                password: encryptedPassword
            },
            select: {
                id: true,
                username: true
            }
        })

        res.status(200).json({
            message: "User created successfully",
            user: user
        })
    } catch (error: any) {
        console.log(error.message)
        return res.status(411).json({
            message: "Failed to create user profile"
        })
    }

}

export const SignIn = async (req: Request, res: Response) => {
    const parsedData = SignInSchema.safeParse(req.body)

    if (!parsedData.success) {
        return res.status(411).json({
            message: 'Validation failed'
        })
    }

    try {
        const user = await prisma.user.findUnique({
            where: {
                username: parsedData.data.username
            }
        })

        if (!user) {
            return res.status(409).json({
                message: "Invalid username"
            })
        }

        if (!await bcrypt.compare(parsedData.data.password, user.password)) {
            return res.status(401).json({
                message: "Unauthorized"
            })
        }

        const token = jwt.sign({ id: user.id }, JWT_SECERET)

        res.status(200).json({
            message: "User signIn successfully",
            token: token
        })
    } catch (error) {
        return res.status(411).json({
            message: "Failed to create user profile"
        })
    }

}

export const GoogleSignIn = async (req: Request, res: Response) => {
    console.log(req.body)
    const parsedData = GoogleSignInSchema.safeParse(req.body)

    if (!parsedData.success) {
        return res.status(400).json({
            message: "Google credential is required"
        })
    }

    if (!GOOGLE_CLIENT_ID) {
        return res.status(500).json({
            message: "Google sign-in is not configured"
        })
    }

    let email: string
    try {
        const ticket = await googleClient.verifyIdToken({
            idToken: parsedData.data.credential,
            audience: GOOGLE_CLIENT_ID
        })
        const payload = ticket.getPayload()

        if (!payload?.email || payload.email_verified !== true) {
            return res.status(401).json({
                message: "Google account email is not verified"
            })
        }

        email = payload.email
    } catch {
        return res.status(401).json({
            message: "Invalid Google credential"
        })
    }

    try {
        const user = await prisma.user.upsert({
            where: { username: email },
            update: {},
            create: {
                username: email,
                password: await bcrypt.hash(randomBytes(32).toString("hex"), SALT_BCRYPT)
            },
            select: {
                id: true,
                username: true
            }
        })
        const token = jwt.sign({ id: user.id }, JWT_SECERET)

        return res.status(200).json({
            message: "Google sign-in successful",
            token,
            user
        })
    } catch (error) {
        console.error("Failed to sign in with Google", error)
        return res.status(500).json({
            message: "Failed to sign in with Google"
        })
    }
}

export const GetDetails = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id

        const user = await prisma.user.findUnique({
            where: {
                id: userId
            },
            select: {
                id: true,
                username: true,
                projects: true
            }
        })

        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        return res.status(200).json({ user })
    } catch (error) {
        console.error("Failed to get user details", error)
        return res.status(500).json({ message: "Failed to get user details" })
    }
}

export const GetMessages = async (req: Request, res: Response) => {
    console.log("hello there")
    try {
        const userId = (req as any).user.id
        const projectId = req.params.projectId

        if (typeof projectId !== "string" || !projectId) {
            return res.status(400).json({ message: "Project ID is required" })
        }

        const project = await prisma.project.findFirst({
            where: {
                id: projectId,
                ownerId: userId
            }
        })

        if (!project) {
            return res.status(404).json({ message: "Project not found" })
        }

        const messages = await prisma.message.findMany({
            where: {
                projectId: project.id
            },
            orderBy: {
                timestamp: "asc"
            }
        })

        return res.status(200).json({ messages })
    } catch (error) {
        console.error("Failed to get project messages", error)
        return res.status(500).json({ message: "Failed to get project messages" })
    }
}

export const DeleteProject = async (req: Request, res: Response) => {

    const parsedData = DeleteProjectSchema.safeParse(req.params)

    if (!parsedData.success) {
        return res.status(409).json({ message: "Validation failed" })
    }

    try {
        const project = await prisma.project.findUnique({
            where: {
                id: parsedData.data.projectId
            }
        })

        if (!project) {
            return res.status(411).json({
                message: "Project not available"
            })
        }

        if (project.ownerId !== (req as any).user.id) {
            return res.status(411).json({
                message: 'Unauthorized request'
            })
        }

        await prisma.project.delete({
            where: {
                id: parsedData.data.projectId
            }
        })

        return res.status(200).json({
            message: "successfully delted"
        })
    } catch (error: any) {
        return res.status(409).json({
            message: "Internal sever error"
        })
    }

}