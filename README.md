# Nikhil Simha — orbital portfolio

Open `index.html` directly or run `python3 -m http.server 5173 --bind 127.0.0.1` in this directory and visit `http://127.0.0.1:5173/`. The site is static. It needs no build step, service credentials or remote scripts.

## Exploring the site

- Scroll through the introduction to transform the blue knot into a ring and an infinity loop. Tap or click the sculpture to scatter the particles. A WebGL fallback swaps between three locally rendered images.
- Press Space at the top or select Time travel to fly to the timeline. Scroll, choose a year, or use the previous and next arrows. Escape cancels a jump.
- Select a planet in Skill orbit to see its skills, a project example and a follow-up question for Astra. Use the arrow keys or swipe to browse enlarged hackathon photos.
- Each project has its own page with a scroll-driven illustration, an interactive example and a project-specific question for Astra. The routing threshold, API payloads and climate series are illustrative. They run locally without production data or services.
- The site follows the device’s reduced motion setting. Short viewports and reduced motion show all timeline entries in reading order.

## Astra

`tools/index_resume.py` uses pypdf to extract the single-page résumé into 17 source passages. Run `python3 tools/index_resume.py` after changing `public/Nikhil-Simha-CV.pdf`. Check the section boundaries, updated dates and answer templates when changing any résumé facts. The PDF still has the previous NOVATHON date and an open-ended Deloitte internship. The portfolio supplies the revised dates.

`src/retrieval.js` indexes the passages in memory with BM25, adds topic labels, ranks phrases, resolves follow-ups, and composes local responses using extracted information and curated summaries. `src/astra.js` provides the chat interface and optional on-device generation. The assistant never calls an external inference server or stores messages across reloads.

A browser with an available Prompt API language model can generate answers from the retrieved passages. If a compatible browser reports that its model is downloadable, the visitor can explicitly start that download. Otherwise, local search stays active. Expand Sources to check the evidence and see whether the response used local search or on-device AI. A generative model can still make mistakes. When testing the optional model, use a supported browser on localhost or HTTPS.

## Checks and deployment

Run `node --test tests/*.test.cjs` from the project root with Node.js 20 or later. These checks exercise résumé search, follow-ups, motion, timeline navigation, fallback behavior and the project examples. The tests simulate browser APIs. For visual review, check both portrait and landscape modes, scroll both ways, test touch and keyboard controls, and toggle the system’s reduced motion setting.

Publish these files together, preserving their paths.

- `index.html`, `triage.html`, `aarogya.html`, `climatescope.html`, `favicon.svg` and `vercel.json`
- `src/portfolio.css`, `src/cosmos.css`, `src/case.css`, `src/astra.css` and `src/explore.css`
- `src/portfolio.js`, `src/forms.js`, `src/cosmos.js`, `src/case.js`, `src/astra.js`, `src/retrieval.js`, `src/resume.js`, `src/planets.js` and `src/galaxies.js`
- `public/horizon.webp`, `public/form0.webp`, `public/form1.webp`, `public/form2.webp`, `public/Nikhil-Simha-CV.pdf`, `public/events/` and `public/type/`
