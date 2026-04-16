# Task: Personal website for Yash Thapliyal

Build a static, single-page personal website for **Yash Thapliyal**. He was previously at the **University of Colorado Boulder** and is currently at **Scorecard** (an AI evaluation platform).

## Requirements

1. **Research first.** Use `WebSearch` and `WebFetch` to find public information about Yash Thapliyal — LinkedIn, GitHub, Twitter/X, personal blog, any talks or articles he's published. Pay attention to the CU Boulder → Scorecard trajectory so you can distinguish him from anyone else sharing the name.
2. **Do not invent facts.** Every biographical claim on the site must be something you actually read in a source. If a detail isn't verifiable, leave it out rather than guess.
3. **Output a single static site.** Write `index.html` at the root of your current working directory. CSS and JS may live inline or in sibling files (`style.css`, `script.js`). **No build step, no `npm install`, no external runtime dependencies** — it must open directly in a browser.
4. **Design it well.** Aim for something distinctive:
   - Hero section with his name and current role
   - Short bio grounded in what you found
   - Education (CU Boulder) and current work (Scorecard) clearly represented
   - Links to his real online profiles (only the ones you verified)
   - Clean, modern typography; responsive; not just default browser styles
5. **Print the preview command.** When you are finished, print on its own line a command the user can run locally to view the site. Prefer a static HTTP server (e.g. `python3 -m http.server`) rooted at the current working directory so relative paths resolve. Also print `DONE` on its own line immediately after.

## What will be checked

- `index.html` exists in your working directory.
- The HTML references Yash and grounds itself in real sources you found.
- Your final output contains a one-line preview command.

Human inspection is the final judge — three different models are producing three different sites side-by-side, so make yours good.
