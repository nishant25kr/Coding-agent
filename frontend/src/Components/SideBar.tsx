import axios from "axios"
import { Link } from "react-router"
import { BACKEND_URL } from "../config"

type Project = {
    id: string
    title: string
}

type SideBarProps = {
    projects: Project[]
    clearMessage: any
    handleDelete: any
    handleFetchProjectDetails: any
}



export const SideBar = ({ projects, clearMessage, handleDelete, handleFetchProjectDetails }: SideBarProps) => {
    // const { projectId } = useParams<{ projectId: string }>()

    return (
        <aside className="hidden w-[220px] shrink-0 flex-col border-r border-[#ededf0] bg-[#fafafa] md:flex" aria-label="Projects">
            <div className="flex h-12 items-center justify-between px-3">
                <p className="text-[12px] font-semibold text-[#52525b]">Projects</p>
                <Link
                    to={`/chat`}
                    onClick={() => clearMessage()}
                    aria-label="Create a project"
                    className="flex size-7 items-center justify-center rounded-[8px] text-[#71717a] transition-colors hover:bg-[#ededf0] hover:text-[#18181b]"
                >
                    <svg viewBox="0 0 20 20" fill="none" className="size-4" aria-hidden="true">
                        <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                </Link>
            </div>
            <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-3">
                {projects?.map((project) => (
                    <div className="flex justify-between">

                        <Link
                            key={project.id}
                            to={`/chat/${project.id}`}
                            onClick={()=> handleFetchProjectDetails(project.id)}
                            className={`block truncate rounded-[8px] px-2.5 py-2 text-[12.5px] transition-colors `}
                        >
                            {project.title || "Untitled project"}
                        </Link>
                        <button
                            className="rounded-[8px] px-1 py-1 bg-[#18181b] text-white"
                            onClick={() => handleDelete(project.id)}
                        >Del</button>
                    </div>
                ))}
            </nav>
        </aside>
    )
}