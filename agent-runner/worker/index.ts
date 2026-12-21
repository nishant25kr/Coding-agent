import express from "express"
import { Agent } from "./Agent"
import { prisma } from "@repo/database"

const app = express()
app.use(express.json())
app.listen(8080, () => {
    console.log('server is up')
})

const m = new Map<string, Agent>()

app.post('/message/push', async (req, res) => {
    console.log("hello there")
    const { projectId, prompt } = req.body;

    let agent = m.get(projectId)
    try {
        if (!agent) {
            agent = new Agent(projectId, async (url: string) => {
                m.delete(projectId);
                await prisma.project.update({
                    where: {
                        id: projectId
                    },
                    data: {
                        aliveAgentNodeId: null
                    }
                })

                return res.status(200).json({
                    message: 'Agent loop started',
                    url: url
                })

            })

            await agent.initContext()
            if(prompt){

                agent.message.push(prompt)
            }

            m.set(projectId, agent)
            await agent.agentLoop()

        } else {
            agent.message.push(prompt)
        }

    } catch (error: any) {
        console.log(error.message)
        return res.status(409).json({
            message: error.message
        })
    }
})