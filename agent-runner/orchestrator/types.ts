import z from "zod"

export const QueueInputSchema = z.object({
    projectId: z.string(),
    prompt: z.string().optional()
})

