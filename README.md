# Nikhil Simha — orbital portfolio

Open `index.html` directly or run `python3 -m http.server 5173 --bind 127.0.0.1` in this directory and visit `http://127.0.0.1:5173/`. The site is static. It needs no build step, service credentials or remote scripts.

## Exploring the site

- Two comets spiral into a single dot that collects stars and bursts open on a fresh homepage visit. Scroll, tap or press a key to skip it. Direct section links, history returns and reduced motion bypass the sequence.
- Scroll through the introduction to transform the blue knot into a ring and an infinity loop. Hover to scatter the rotating particles. Tap or click the sculpture to fly into Skill orbit. The number of particles adapts to frame times. Without WebGL, the introduction uses three locally rendered images.
- Press Space at the top or select Time travel to fly to the timeline. Scroll, choose a galaxy, or use the previous and next arrows. The timeline map also supports left and right, Home and End. Escape cancels a jump.
- Choose one of the five planets in Skill orbit, then select individual skills to read the associated examples. The selected globe turns while four companions orbit it. Changing direction during the light sweep reverses it in place. Drag the globe horizontally to change its spin. Use the arrows to switch planets and Escape to return. The floating Pip button opens résumé chat on all four pages. Use the arrow keys or swipe to browse enlarged hackathon photos.
- Moving markers follow each project illustration. Each project has its own page with a scroll-driven illustration, an interactive example and a project-specific question for Pip. The routing threshold, API payloads and climate series are illustrative. They run locally without production data or services.
- The site follows the device’s reduced motion setting. Short viewports and reduced motion show all timeline entries in reading order.

## Pip

`tools/index_resume.py` uses pypdf to extract the single-page résumé into 17 source passages. Run `python3 tools/index_resume.py` after changing `public/Nikhil-Simha-CV.pdf`. Check the section boundaries, updated dates and answer templates when changing any résumé facts. The site CV lists NOVATHON in 2025. The portfolio supplies the November 2026 end date for the Deloitte internship, which the PDF leaves open.

`src/retrieval.js` checks whether the question is about Nikhil and indexes the résumé and three portfolio passages in memory with BM25, adds topic labels, ranks phrases, resolves follow-ups, and composes local responses using extracted information and curated summaries. `src/astra.js` provides the chat interface and optional on-device selection of supporting facts. The assistant never calls an external inference server or stores messages across reloads.

The optional Prompt API model can select one additional reviewed fact by number from the retrieved topics. Pip discards free-form output and out-of-range selections. Unknown or unrelated questions bypass the model. The conservative vocabulary can reject unfamiliar phrasings. If a compatible browser reports that its model is downloadable, the visitor can explicitly start that download. Otherwise, local search stays active. Expand Sources to check the evidence and see whether the response used local search or on-device AI. When testing the optional model, use a supported browser on localhost or HTTPS.

## Checks and deployment

Run `node --test tests/*.test.cjs` from the project root with Node.js 20 or later. These checks exercise résumé search, follow-ups, motion, timeline navigation, fallback behavior and the project examples. The tests simulate browser APIs. For visual review, check both portrait and landscape modes, scroll both ways, test touch and keyboard controls, and toggle the system’s reduced motion setting.

Publish these files together, preserving their paths.

- `index.html`, `triage.html`, `aarogya.html`, `climatescope.html`, `favicon.svg` and `vercel.json`
- `src/portfolio.css`, `src/cosmos.css`, `src/case.css`, `src/astra.css`, `src/explore.css` and `src/motion.css`
- `src/portfolio.js`, `src/forms.js`, `src/cosmos.js`, `src/case.js`, `src/astra.js`, `src/retrieval.js`, `src/resume.js`, `src/planets.js`, `src/galaxies.js`, `src/opening.js` and `src/worlds.js`
- `public/horizon.webp`, `public/form0.webp`, `public/form1.webp`, `public/form2.webp`, `public/Nikhil-Simha-CV.pdf`, `public/events/` and `public/type/`
