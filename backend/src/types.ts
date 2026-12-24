import z, { string } from "zod"

export const  SignInSchema = z.object({
    username: z.string(),
    password: z.string()
})

export const SignUpSchema = z.object({
    username: z.string(),
    password: z.string()
})

export const GoogleSignInSchema = z.object({
    credential: z.string().min(1)
})

export const DeleteProjectSchema = z.object({
    projectId: z.string()
})