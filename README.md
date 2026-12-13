# Dheeraj Kiran Enna — Portfolio

Personal portfolio for robotics and AI work, with an interactive 3D robotic-arm hero.

**Live site:** https://dheerajkiran.is-a.dev

## Tech stack

- [React 18](https://react.dev) + [Vite](https://vitejs.dev)
- [Tailwind CSS](https://tailwindcss.com)
- [React Three Fiber](https://docs.pmnd.rs/react-three-fiber), [drei](https://github.com/pmndrs/drei), and [postprocessing](https://github.com/pmndrs/react-postprocessing) for the 3D scene
- [Framer Motion](https://www.framer.com/motion/) for scroll animations
- [Lucide](https://lucide.dev) icons

## Getting started

Requires Node.js 18 or newer.

```bash
npm install
npm run dev       # frontend and chat API at http://localhost:5173
npm run build     # production build into dist/
npm run preview   # serve the production build locally
```

## Updating content

All page content lives in [`src/data/resume.js`](src/data/resume.js): profile and contact links, education, skills, projects, experience, publications, and certifications. Edit that file and the sections update automatically.

To update the downloadable resume, replace [`public/Resume.pdf`](public/Resume.pdf).

## Project structure

```
src/
  components/
    Hero.jsx, Scene.jsx         # hero section and 3D canvas
    RoboticArm.jsx, ScanEffects.jsx
    About.jsx, Skills.jsx, Projects.jsx, Experience.jsx,
    Publications.jsx, Contact.jsx, Navbar.jsx, Footer.jsx
    Reveal.jsx, SectionHeading.jsx   # shared UI helpers
  data/resume.js                # site content
public/                         # resume PDF, avatar, favicon
```

## Deployment

Deployed on [Vercel](https://vercel.com). Pushes to `main` trigger a production build; build settings are pinned in [`vercel.json`](vercel.json).

## Portfolio assistant

The floating assistant uses retrieval-augmented generation (RAG) to answer questions
from one editable master document: [knowledge/dheeraj-kiran-enna.md](knowledge/dheeraj-kiran-enna.md).
Both the main portfolio and project pages include chat and numbered source references.

The server reads the master document, preserves its section headings and source links,
splits long sections into overlapping passages, ranks them with BM25 keyword
search, and sends up to eight relevant excerpts to the configured AI provider. No
embedding API or vector database is required. Source titles and links come from server
metadata; the UI displays the sources cited by the model. Citations identify retrieved
evidence but are not an automated check that each generated claim is correct. Questions
with no matching evidence receive a missing-information response without a model call.

This first version searches imported snapshots rather than live LinkedIn/GitHub accounts.
Keyword retrieval has limited paraphrase matching, and a retrieved subset cannot establish
an exhaustive list or total count. The master document currently consolidates the
portfolio and downloadable resume, including source differences and missing details.
The LinkedIn export, repository-specific details, and paper full text have not been
supplied. Update the master document to update chat knowledge; editing `resume.js` or
replacing a PDF alone does not update it. See [knowledge/README.md](knowledge/README.md)
for editing guidance and document/LinkedIn CSV import commands.

Inspect retrieval without using an API key:

```bash
npm run knowledge:search -- "What certifications does Dheeraj have?"
npm test
```

Configure these **server-side** environment variables in Vercel:

- `CHAT_PROVIDER`: `anthropic` (default); `openai` is also supported.
- `CHAT_MODEL`: `claude-haiku-4-5` for Claude, or another exact model ID enabled in your provider account.
- `OPENAI_API_KEY` or `ANTHROPIC_API_KEY`: the matching provider key.

Redeploy after configuring variables. Never use a `VITE_` prefix for secrets.
For local chat, copy `.env.example` to `.env.local`, fill it privately,
and run `npm run dev`. Vite serves the same `/api/chat` handler used on Vercel.
`npm run preview` serves the built frontend only; it does not run the API.
The assistant displays an unavailable message until provider configuration is complete.
Conversations stay in browser memory and reset on reload; the server forwards recent
messages to the selected provider. OpenAI requests disable response storage.

Requests allow up to 20 alternating messages with 2,000 characters each and cap output
length. Before enabling a public production key, configure rate limits in Vercel Firewall
and provider spending controls; application-level distributed rate limiting is not included.
