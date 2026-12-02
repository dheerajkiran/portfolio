import { useEffect } from 'react'
import { projects } from '../data/resume.js'

export default function ProjectDetail() {
  const slug = window.location.pathname.replace(/\/+$/, '').split('/').slice(2).join('/')
  const project = projects.find((item) => item.slug === slug)

  useEffect(() => {
    const previousTitle = document.title
    document.title = project ? `${project.title} | Dheeraj Kiran Enna` : 'Project not found | Dheeraj Kiran Enna'
    return () => { document.title = previousTitle }
  }, [project])

  return (
    <main className="bg-bg min-h-screen font-body px-6 py-16 sm:py-24">
      <div className="max-w-3xl mx-auto">
        <a
          href="/#projects"
          className="text-cyan-glow underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-glow"
        >
          Back to projects
        </a>
        {project ? (
          <article className="mt-12">
            <p className="text-sm text-cyan-glow mb-4">{project.tag} · {project.date}</p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-slate-100 leading-tight mb-6">
              {project.title}
            </h1>
            <p className="text-slate-400 leading-relaxed text-lg">{project.summary}</p>
            <div className="mt-10 rounded-2xl border border-line bg-panel/60 p-6 sm:p-8">
              <p className="text-slate-400 leading-relaxed">
                Project details, results, and images will be added here soon.
              </p>
            </div>
          </article>
        ) : (
          <div className="mt-12">
            <h1 className="font-display text-3xl font-semibold text-slate-100 mb-4">Project not found</h1>
            <p className="text-slate-400">Return to the projects section to explore the selected work.</p>
          </div>
        )}
      </div>
    </main>
  )
}
