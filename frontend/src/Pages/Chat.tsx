import axios from "axios"
import { useEffect, useRef, useState } from "react"
import type { FormEvent } from "react"
import { Link, useLocation, useNavigate, useParams } from "react-router"
import { BACKEND_URL } from "../config"
import { SideBar } from "../Components/SideBar"

type Project = {
    id: string
    title: string
}

type ChatResponse = {
    data?: {
        url?: string
        message?: string

    },
    projectId: string
}

type ChatMessage = {
    id: string
    role: "user" | "assistant"
    type: "user" | "assistant" | "tool_request" | "tool_response" | "thinking"
    contents: unknown
    timestamp: string
}

export const Chat = () => {

    const location = useLocation()
    const navigate = useNavigate()
    const initialPrompt = (location.state as { prompt?: string } | null)?.prompt ?? ""
    const [description, setDescription] = useState(initialPrompt)
    const [url, setUrl] = useState("")
    const [status, setStatus] = useState(initialPrompt ? "Ready" : "Waiting")
    const [error, setError] = useState("")
    const started = useRef(false)
    const [projectId, setProjectId] = useState<string>('')
    const { id } = useParams()
    const [projects, setProjects] = useState<Project[]>([])
    const [messages, setMessages] = useState<ChatMessage[]>([])

    function clearMessage() {
        setMessages([])
    }

    useEffect(() => {

        (async()=> {
            console.log("checking token")
            const token = localStorage.getItem("token")
            if (!token) navigate("/signin")
                //  const token = localStorage.getItem("token")
            const projectResponse = await axios.get<{ user: { projects: Project[] } }>(
                `${BACKEND_URL}/user/details`,
                { headers: token ? { Authorization: `Bearer ${token}` } : undefined }
            )
            setProjects(projectResponse.data.user.projects)
        })()
    }, [navigate])

    const handleSubmit = async (event?: FormEvent) => {
        console.log("hello there")
        event?.preventDefault()
        const prompt = description.trim()
        if (!prompt) return

        setError("")
        setUrl("")
        setStatus("Preparing")
        try {
            const token = localStorage.getItem("token")
            setMessages(prev => [...prev, {
                id: `pending-${Date.now()}`,
                role: "user",
                type: "user",
                contents: prompt,
                timestamp: new Date().toISOString()
            }])
            setDescription("")
            const response = await axios.post<ChatResponse>(
                `${BACKEND_URL}/chat/prompt`,
                { id: id ?? (projectId || null), prompt },
                { headers: token ? { Authorization: `Bearer ${token}` } : undefined }
            )
            console.log("res", response.data)

            if (!id && !projectId) {
                navigate(`/chat/${response.data.projectId}`)
            }

            const nextUrl = response.data.data?.url
            if (nextUrl) setUrl(nextUrl)
            setStatus(nextUrl ? "Preview ready" : "Preparing")
            if (response.data.data?.message) {
                setMessages(prev => [...prev, {
                    id: `response-${Date.now()}`,
                    role: "assistant",
                    type: "assistant",
                    contents: response.data.data?.message,
                    timestamp: new Date().toISOString()
                }])
            }
        } catch (requestError) {
            setStatus("Stopped")
            if (axios.isAxiosError<{ message?: string }>(requestError)) {
                setError(requestError.response?.data?.message ?? "The build could not be started.")
            } else {
                setError("The build could not be started.")
            }
        }
    }

    // useEffect(() => {

    //     console.log("inside the useeffect", id)
    //     if (initialPrompt && !started.current) {
    //         started.current = true
    //         void handleSubmit()
    //     }
    //     if (id) {
    //         setProjectId(id)
    //     }
    //     (async () => {
    //         try {
    //             const token = localStorage.getItem("token")
    //             const projectResponse = await axios.get<{ user: { projects: Project[] } }>(
    //                 `${BACKEND_URL}/user/details`,
    //                 { headers: token ? { Authorization: `Bearer ${token}` } : undefined }
    //             )
    //             setProjects(projectResponse.data.user.projects)

    //             if (!id) return

    //             const messageResponse = await axios.get<{ messages: ChatMessage[] }>(
    //                 `${BACKEND_URL}/user/projects/${id}/messages`,
    //                 { headers: token ? { Authorization: `Bearer ${token}` } : undefined }
    //             )
    //             setMessages(messageResponse.data.messages)

    //             const response = await axios.post<ChatResponse>(
    //                 `${BACKEND_URL}/chat/prompt`,
    //                 { id: id ?? (projectId || null), prompt: null },
    //                 { headers: token ? { Authorization: `Bearer ${token}` } : undefined }
    //             )
    //             const nextUrl = response.data.data?.url

    //             setUrl(nextUrl!)

    //         } catch (error) {
    //             console.error("Failed to load projects", error)
    //         }
    //     })()
    // }, [id])

    async function handleFetchProjectDetails(projectId: string) {
        // id = projectId
        try {
            // if (!id) return
            console.log('helo there')
            const token = localStorage.getItem("token")
            const messageResponse = await axios.get<{ messages: ChatMessage[] }>(
                `${BACKEND_URL}/user/projects/${projectId}/messages`,
                { headers: token ? { Authorization: `Bearer ${token}` } : undefined }
            )
            setMessages(messageResponse.data.messages)

            const response = await axios.post<ChatResponse>(
                `${BACKEND_URL}/chat/prompt`,
                { id: (projectId || null), prompt: null },
                { headers: token ? { Authorization: `Bearer ${token}` } : undefined }
            )
            const nextUrl = response.data.data?.url

            setUrl(nextUrl!)

        } catch (error) {
            console.error("Failed to load projects", error)
        }
    }

    async function handleDelete(projectId: string) {
        try {
            const token = localStorage.getItem("token")
            const res = await axios.delete(`${BACKEND_URL}/user/project/${projectId}`,
                {
                    headers: token ? { Authorization: `Bearer ${token}` } : undefined
                }
            )
            console.log(res)


            if (res.status === 200) {
                const updatedprojects = projects.filter(item => item.id !== projectId)
                setProjects(updatedprojects)
                return;
            }


        } catch (error: any) {
            console.log('err', error.message)
        }
    }

    const messageText = (message: ChatMessage) => {
        if (typeof message.contents === "string") return message.contents
        if (message.contents && typeof message.contents === "object" && "text" in message.contents) {
            return String((message.contents as { text?: unknown }).text ?? "")
        }
        return JSON.stringify(message.contents)
    }

    return (
        <main className="flex h-dvh min-h-[560px] flex-col overflow-hidden bg-[#f7f7f8] text-[#111114]">
            <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#ededf0] bg-white px-4">
                <Link to="/" className="flex items-center gap-2 text-[14px] font-semibold tracking-[-0.02em]">
                    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5 text-violet-600" aria-hidden="true">
                        <path d="M12 2.75 14.6 9.4l6.65 2.6-6.65 2.6L12 21.25l-2.6-6.65L2.75 12l6.65-2.6L12 2.75Z" fill="currentColor" />
                    </svg>
                    Lovable
                </Link>
                <div className="flex items-center gap-2 text-[12.5px] text-[#71717a]">
                    <span className={`size-2 rounded-full ${status === "Preparing" ? "bg-violet-500" : "bg-emerald-500"}`} />
                    {status}
                </div>
            </header>

            <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(220px,42%)_minmax(0,1fr)] md:grid-cols-[520px_minmax(0,1fr)] md:grid-rows-1">
                <aside className="flex min-h-0 border-b border-[#ededf0] bg-white md:border-b-0 md:border-r">
                    <SideBar
                        projects={projects}
                        clearMessage={clearMessage as unknown as void}
                        handleDelete={handleDelete as unknown as void}
                        handleFetchProjectDetails = {handleFetchProjectDetails as unknown as void}
                    />
                    <div className="flex min-w-0 flex-1 flex-col">
                        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
                            <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#71717a]">Conversation</p>
                            {messages.length === 0 && !description ? (
                                <p className="mt-4 text-[13px] leading-5 text-[#a1a1aa]">Describe a page to begin.</p>
                            ) : (
                                <div className="mt-3 space-y-2">
                                    {messages.map((message) => (
                                        <div
                                            key={message.id}
                                            className={`max-w-[88%] rounded-[11px] px-3 py-2.5 text-[13px] leading-5 ${message.role === "user"
                                                ? "ml-auto bg-[#18181b] text-white"
                                                : "mr-auto bg-[#f4f4f5] text-[#3f3f46]"
                                                }`}
                                        >
                                            {messageText(message)}
                                        </div>
                                    ))}
                                </div>
                            )}
                            {error && <p role="alert" className="mt-3 text-[12.5px] leading-5 text-red-600">{error}</p>}
                        </div>

                        <form onSubmit={handleSubmit} className="border-t border-[#ededf0] p-3">
                            <div className="chat-composer flex items-end gap-1 rounded-[12px] bg-white p-1.5">
                                <label htmlFor="chat-prompt" className="sr-only">Describe the website</label>
                                <textarea
                                    id="chat-prompt"
                                    value={description}
                                    onChange={(event) => setDescription(event.target.value)}
                                    onKeyDown={(event) => {
                                        if (event.key === "Enter" && !event.shiftKey) {
                                            event.preventDefault()
                                            event.currentTarget.form?.requestSubmit()
                                        }
                                    }}
                                    rows={2}
                                    placeholder="Describe a change..."
                                    className="min-h-[52px] min-w-0 flex-1 resize-none bg-transparent px-2 py-2 text-[13.5px] leading-5 outline-none placeholder:text-[#a1a1aa]"
                                />
                                <button type="submit"
                                    aria-label="Send prompt"
                                    className="gbtn flex size-10 shrink-0 items-center justify-center rounded-[9px] text-white disabled:opacity-40">
                                    <svg viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]" aria-hidden="true">
                                        <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                </button>
                            </div>
                        </form>
                    </div>
                </aside>

                <section className="min-h-0 bg-[#ececef] p-2 sm:p-3 md:p-5" aria-label="Website preview">
                    <div className="preview-shell h-full overflow-hidden rounded-[10px] bg-white md:rounded-[12px]">
                        {url ? (
                            <iframe title="Generated website preview" src={url} className="h-full w-full border-0" />
                        ) : (
                            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                                <div className="size-9 rounded-[9px] bg-violet-100 p-2 text-violet-700">
                                    <svg viewBox="0 0 24 24" fill="none" className="h-full w-full" aria-hidden="true">
                                        <path d="M12 3.5 14.4 9.6 20.5 12l-6.1 2.4L12 20.5l-2.4-6.1L3.5 12l6.1-2.4L12 3.5Z" fill="currentColor" />
                                    </svg>
                                </div>
                                <p className="mt-4 text-[14px] font-semibold">{status === "Preparing" ? "App is preparing" : "Your preview will appear here"}</p>
                                <p className="mt-1 max-w-[280px] text-[12.5px] leading-5 text-[#71717a]">
                                    {status === "Preparing" ? "The app will appear here after the agent finishes building." : "Add a prompt and start building."}
                                </p>
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </main>
    )
}
