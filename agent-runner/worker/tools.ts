export const tools = [
    {
        type: "function" as const,
        name: "bash",
        description: "Runs a bash command",
        parameters: {
            type: "object",
            properties: {
                command: {
                    type: "string",
                    description: "The bash command to run"
                }
            },
            required: ["command"]
        }
    }
]

export const bashExecute = async (command: string, cwd: string) => {
    if (!command.trim()) {
        return {
            stdout: "",
            stderr: "Command is required"
        }
    }

    try {
        const result = await Bun.$`bash -lc ${command}`.cwd(cwd).nothrow()

        return {
            stdout: result.stdout.toString(),
            stderr: result.stderr.toString(),
            exitCode: result.exitCode
        }

    } catch (error) {
        return {
            stdout: "",
            stderr: error instanceof Error ? error.message : String(error),
            exitCode: 1
        }
    }
}

