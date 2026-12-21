import { prisma } from "@repo/database"
import { GoogleGenAI, type GoogleGenAIInteraction } from "@google/genai";
import { cpSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bashExecute, tools } from "./tools";
import { Sandbox } from 'e2b'
import { readDirectoryFiles, SYSTEM_PROMPT } from "./config";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

function buildDir(projectId: string) {
    const workerDir = path.dirname(fileURLToPath(import.meta.url))
    const projectsDir = path.join(workerDir, "projects")
    const projectDir = path.join(projectsDir, projectId)

    mkdirSync(projectsDir, { recursive: true })

    if (!existsSync(projectDir)) {
        mkdirSync(projectDir, { recursive: true })

    }

    return projectDir
}

export class Agent {

    private projectId: string
    public message: any[]
    private destroy: any
    private sandbox: Sandbox;
    private pendingMessages: any[]
    private url: string = "";
    private repo;

    constructor(projectId: string, destroy: any) {

        this.projectId = projectId,
        this.message = [],
        this.destroy = destroy,
        this.pendingMessages = [],
        this.repo = buildDir(projectId)

    }

    async initContext() {

        const messages = await prisma.message.findMany({
            where: {
                projectId: this.projectId
            }
        })

        this.message = messages

    }

    getUrl() {
        return this.url
    }

    async agentLoop() {
        console.log("message", this.message)
        const projectInstruction = `${SYSTEM_PROMPT}

        ## Current project
        - check if project is already created in ${this.repo}, if not created create a new react app
        - Use paths relative to this folder.
        - Do not create or change files outside this folder.
        - The React template and every new project file belong in this folder.`
        
        while (1) {

            // const input = this.message.map((entry) => {
            //     if (typeof entry === "string") {
            //         return {
            //             type: "user_input" as const,
            //             content: [{ type: "text" as const, text: entry }]
            //         };
            //     }

            //     if (entry && typeof entry === "object" && "contents" in entry) {
            //         const text = typeof entry.contents === "string"
            //             ? entry.contents
            //             : JSON.stringify(entry.contents);

            //         return {
            //             type: entry.role === "assistant" ? "model_output" as const : "user_input" as const,
            //             content: [{ type: "text" as const, text }]
            //         };
            //     }

            //     return entry;
            // });

            // const interaction: GoogleGenAIInteraction = await ai.interactions.create({
            //     model: "gemini-3.6-flash",
            //     input,
            //     system_instruction: projectInstruction,
            //     tools: tools
            // });

            // if (interaction.output_text) {
            //     console.log(interaction.output_text)
            // }

            // this.message.push(...interaction.steps)

            // const steps = interaction.steps ?? []
            // const fcStep = steps.filter(s => s.type === "function_call");

            // if (fcStep.length == 0) {
            //     if (interaction.output_text) {
            //         process.stdout.write(interaction.output_text);
            //     }
            //     break;
            // }

            // for (const step of fcStep as any[]) {
            //     let result = [];

            //     console.log("steps", step)
            //     if (step.name == "bash") {
            //         const res = await bashExecute(step.arguments.command, this.repo)
            //         result.push(res)
            //     }
            //     else {
            //         result.push({ error: `Unknown tool: ${step.name}` })
            //     }

            //     this.message.push({
            //         type: 'function_result',
            //         name: step.name,
            //         call_id: step.id,
            //         result: [{ type: 'text', text: JSON.stringify(result) }]
            //     })
            // }

            console.log("starting timeout")
            const res = new Promise(async (resolve) => {
                setTimeout(() => {
                    console.log("after 5 sec")
                    resolve("done")
                }, 5000);
            })
            // console.log(res)
            break;

        }

        // while (this.pendingMessages.length != 0) {
        //     this.message.push(this.pendingMessages.pop)
        //     while (1) {
        //     const input = this.message.map((entry) => {
        //         if (typeof entry === "string") {
        //             return {
        //                 type: "user_input" as const,
        //                 content: [{ type: "text" as const, text: entry }]
        //             };
        //         }

        //         if (entry && typeof entry === "object" && "contents" in entry) {
        //             const text = typeof entry.contents === "string"
        //                 ? entry.contents
        //                 : JSON.stringify(entry.contents);

        //             return {
        //                 type: entry.role === "assistant" ? "model_output" as const : "user_input" as const,
        //                 content: [{ type: "text" as const, text }]
        //             };
        //         }

        //         return entry;
        //     });

        //     const interaction:GoogleGenAIInteraction = await ai.interactions.create({
        //     model: "gemini-3.6-flash",
        //     input,
        //     tools: tools
        // });
        // console.log(interaction)

        // this.message.push(...interaction.steps)

        // const fcStep = interaction.steps.filter(s => s.type === "function_call");

        // if (fcStep.length == 0) {
        //     process.stdout.write(String(interaction.output_text));
        //     break;
        // }

        // for (const step of fcStep as any[]) {
        //     let result = [];

        //     //git it access to weather tool.
        //     if (step.name == "get_current_weather") {
        //         const res = ExecuteWeatherTool(step.arguments.location)
        //         result.push(res)
        //     }

        //     //git it access to bash terminal.
        //     if (step.name == "bash"){
        //         const res = await bashExecute(step.arguments.command,repoPath)
        //     }
        //     else {
        //         result.push({ error: `Unknown tool: ${step.name}` })
        //     }

        //     this.message.push({
        //         type: 'function_result',
        //         name: step.name,
        //         call_id: step.id,
        //         result: [{ type: 'text', text: JSON.stringify(result) }]
        //     })
        // }
        // }
        // }

        // const path = process.cwd().concat('/React-TodoList');
        // console.log("path", path)

        try {
            const project = await prisma.project.findUnique({
                where: {
                    id: this.projectId
                }
            })
            console.log("Project",project)
            const sandbox = await Sandbox.connect(project?.activeSandboxId!);
            this.sandbox = sandbox
            const host = this.sandbox.getHost(3000)
            this.url = `https://${host}`

            console.log("url:", this.url);

            const files = readDirectoryFiles(this.repo);
            await this.sandbox.files.write(files);

            await this.sandbox.commands.run('npm i');

            await this.sandbox.commands.run('npm start', {
                background: true,
                timeoutMs: 0,
            });
        } catch (error: any) {
            console.log('error', error.message)
        }

        console.log("com3mand run success")
        await prisma.project.update({
            where:{
                id:this.projectId
            },data:{
                activeSandboxId: null
            }
        })
        this.destroy(this.url)

    }
}