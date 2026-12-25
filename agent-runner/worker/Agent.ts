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
    console.log(projectDir)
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
        const projectInstruction = `${SYSTEM_PROMPT}
        ## Current project
        - Build or modify only a React frontend in ${this.repo}. If no project exists, create it in ${this.repo} folder.
        - Use paths relative to this folder. Do not create or change files outside this folder.
        - Ensure package.json has a start script that runs the app on port 3000 and binds to 0.0.0.0.
        - Do not run npm i or npm start. After generation, the worker copies the project into the E2B sandbox, runs npm i, and starts it with npm start.`

        while (1) {

            const input = this.message.map((entry) => {
                if (typeof entry === "string") {
                    return {
                        type: "user_input" as const,
                        content: [{ type: "text" as const, text: entry }]
                    };
                }

                if (entry && typeof entry === "object" && "contents" in entry) {
                    const text = typeof entry.contents === "string"
                        ? entry.contents
                        : JSON.stringify(entry.contents);

                    return {
                        type: entry.role === "assistant" ? "model_output" as const : "user_input" as const,
                        content: [{ type: "text" as const, text }]
                    };
                }

                return entry;
            });
            console.log("input", input)
            const interaction: GoogleGenAIInteraction = await ai.interactions.create({
                model: "gemini-3.6-flash",
                input,
                system_instruction: projectInstruction,
                tools: tools
            });

            if (interaction.output_text) {
                console.log(interaction.output_text)
            }

            this.message.push(...interaction.steps)

            const steps = interaction.steps ?? []
            const fcStep = steps.filter(s => s.type === "function_call");

            if (fcStep.length == 0) {
                if (interaction.output_text) {
                    process.stdout.write(interaction.output_text);
                }
                break;
            }

            for (const step of fcStep as any[]) {
                let result = [];

                console.log("steps", step)
                if (step.name == "bash") {
                    const res = await bashExecute(step.arguments.command, this.repo)
                    result.push(res)
                }
                else {
                    result.push({ error: `Unknown tool: ${step.name}` })
                }

                this.message.push({
                    type: 'function_result',
                    name: step.name,
                    call_id: step.id,
                    result: [{ type: 'text', text: JSON.stringify(result) }]
                })
            }

        }

        while (this.pendingMessages.length != 0) {
            this.message.push(this.pendingMessages.pop())
            while (1) {
                const input = this.message.map((entry) => {
                    if (typeof entry === "string") {
                        return {
                            type: "user_input" as const,
                            content: [{ type: "text" as const, text: entry }]
                        };
                    }

                    if (entry && typeof entry === "object" && "contents" in entry) {
                        const text = typeof entry.contents === "string"
                            ? entry.contents
                            : JSON.stringify(entry.contents);

                        return {
                            type: entry.role === "assistant" ? "model_output" as const : "user_input" as const,
                            content: [{ type: "text" as const, text }]
                        };
                    }

                    return entry;
                });

                const interaction: GoogleGenAIInteraction = await ai.interactions.create({
                    model: "gemini-3.6-flash",
                    input,
                    system_instruction: projectInstruction,
                    tools: tools
                });

                if (interaction.output_text) {
                    console.log(interaction.output_text)
                }

                this.message.push(...interaction.steps)

                const steps = interaction.steps ?? []
                const fcStep = steps.filter(s => s.type === "function_call");

                if (fcStep.length == 0) {
                    if (interaction.output_text) {
                        process.stdout.write(interaction.output_text);
                    }
                    break;
                }

                for (const step of fcStep as any[]) {
                    let result = [];

                    console.log("steps", step)
                    if (step.name == "bash") {
                        const res = await bashExecute(step.arguments.command, this.repo)
                        result.push(res)
                    }
                    else {
                        result.push({ error: `Unknown tool: ${step.name}` })
                    }

                    this.message.push({
                        type: 'function_result',
                        name: step.name,
                        call_id: step.id,
                        result: [{ type: 'text', text: JSON.stringify(result) }]
                    })
                }
            }
        }

        try {
            const project = await prisma.project.findUnique({
                where: {
                    id: this.projectId
                }
            })

            const sandbox = await Sandbox.connect(project?.activeSandboxId!);
            this.sandbox = sandbox
            const host = this.sandbox.getHost(3000)
            this.url = `https://${host}`

            // console.log("url:", this.url);

            const files = readDirectoryFiles(this.repo);
            const packageFile = files.find(file => file.path.endsWith("/package.json"));
            if (!packageFile) {
                throw new Error("Cannot start the preview: package.json was not generated.");
            }

            const packageJson = JSON.parse(packageFile.data.toString()) as {
                scripts?: Record<string, string>;
                dependencies?: Record<string, string>;
                devDependencies?: Record<string, string>;
            };
            const scripts = packageJson.scripts ?? {};
            const hasVite = Boolean(
                packageJson.dependencies?.vite
                || packageJson.devDependencies?.vite
                || scripts.dev?.includes("vite")
            );

            if (!scripts.start && hasVite) {
                packageJson.scripts = {
                    ...scripts,
                    start: "vite --host 0.0.0.0 --port 3000"
                };
                packageFile.data = Buffer.from(JSON.stringify(packageJson, null, 2));
            } else if (!scripts.start) {
                throw new Error("Cannot start the preview: package.json must define a start script.");
            }

            await this.sandbox.files.write(files);

            await this.sandbox.commands.run('npm i');

            await this.sandbox.commands.run('npm start > /tmp/lovable-app.log 2>&1', {
                background: true,
                timeoutMs: 0,
            });
            await this.sandbox.commands.run(
                'for attempt in $(seq 1 30); do curl -fsS http://127.0.0.1:3000/ >/dev/null && exit 0; sleep 1; done; echo "App did not respond on port 3000. Startup log:" >&2; cat /tmp/lovable-app.log >&2; exit 1',
                { timeoutMs: 35_000 }
            );
        } catch (error) {
            console.error("Failed to prepare or start sandbox:", error)
            throw error
        }


        await prisma.project.update({
            where: {
                id: this.projectId
            }, data: {
                activeSandboxId: null
            }
        })
        this.destroy(this.url)

    }
}