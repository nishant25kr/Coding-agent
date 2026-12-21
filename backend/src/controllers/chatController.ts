import { prisma } from "@repo/database";
import axios from "axios";
import type { Request, Response } from "express";
import { E2B_API_KEY, E2B_TEMPLATE_ID, ORCHESTRATOR_URL } from "../config";
import { Sandbox } from "e2b";

export const prompt = async (req: Request, res: Response) => {
    console.log(req.body)
    let projectDb;
    const userId = (req as any).user.id

    try {
        if(req.body.id){
            projectDb = await prisma.project.findFirst({
                where: {
                    id: req.body.id
                }
            })
        }

        if (!projectDb) {
            projectDb = await prisma.project.create({
                data: {
                    initialPrompt: req.body.prompt,
                    title: req.body.prompt,
                    ownerId: userId,
                }
            })

        }   

        if(req.body.prompt){
            await prisma.message.create({
                data: {
                    projectId: projectDb.id,
                    role: "user",
                    type: "user",
                    contents: req.body.prompt,
                }
            })
        }
            
        if (!projectDb.activeSandboxId) {
            if (!E2B_API_KEY) {
                throw new Error("E2B_API_KEY must be set in the backend environment");
            }

            const sandbox = await Sandbox.create(E2B_TEMPLATE_ID, {
                apiKey: E2B_API_KEY,
                timeoutMs: 30 * 60 * 1000 
            });
            console.log('creating sb')
            await prisma.project.update({
                where: {
                    id: projectDb.id
                },
                data: {
                    activeSandboxId: sandbox.sandboxId
                }
            })
        }

        const orchestratorResponse = await axios.post(`${ORCHESTRATOR_URL}/message/push`, {
            projectId: projectDb.id,
            prompt: req.body.prompt ? req.body.prompt : undefined
        });

        console.log("response", orchestratorResponse.data)

        const assistantMessage = orchestratorResponse.data.message
        if (typeof assistantMessage === "string" && assistantMessage.trim()) {
            await prisma.message.create({
                data: {
                    projectId: projectDb.id,
                    role: "assistant",
                    type: "assistant",
                    contents: assistantMessage,
                }
            })
        }
        
        return res.status(200).json({
            message:"Success",
            data: orchestratorResponse.data,
            projectId:projectDb.id
        })
        
    } catch (error: any) {
        // const message = error instanceof Error ? error.message : String(error);
        console.log("message",error)
        res.status(500).json({ message: "Failed to process prompt" })
    }
}