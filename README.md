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
npm run dev       # start the dev server at http://localhost:5173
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

The floating assistant answers questions from the public facts in `src/data/resume.js`.
Update that file to expand its knowledge. Both the main portfolio and project pages include chat.

Configure these **server-side** environment variables in Vercel:

- `CHAT_PROVIDER`: `anthropic` (default); `openai` is also supported.
- `CHAT_MODEL`: `claude-haiku-4-5` for Claude, or another exact model ID enabled in your provider account.
- `OPENAI_API_KEY` or `ANTHROPIC_API_KEY`: the matching provider key.

Redeploy after configuring variables. Never use a `VITE_` prefix for secrets.
For local API testing, copy `.env.example` to `.env.local`, fill it privately,
and run `vercel dev` using the Vercel CLI. Plain `npm run dev` serves only the frontend.
The assistant displays an unavailable message until provider configuration is complete.
Conversations stay in browser memory and reset on reload; the server forwards recent
messages to the selected provider. OpenAI requests disable response storage.

Requests allow up to 20 alternating messages with 2,000 characters each and cap output
length. Before enabling a public production key, configure rate limits in Vercel Firewall
and provider spending controls; application-level distributed rate limiting is not included.
