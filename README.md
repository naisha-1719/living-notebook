# Gemini Living Notebook

Independent student prototype — proposed Gemini Notebook features. Finbulls3.0, IIT Madras, Product Decode 2026. Based on all five pages of the submitted Round 1 deck. Only the prototype is included.

## Run locally

Use Node 22.12+ or a newer compatible release. In PowerShell from the workspace:

```powershell
Set-Location .\living-notebook
npm.cmd ci
npm.cmd run dev
```

Open the printed URL in a browser or VS Code's integrated browser. Use localhost or HTTPS for browser storage and UUID generation.

- `npm run documents` regenerates the three fictional PDFs from scripts/documents.mjs. The PDFs are already in public.
- `npm run build` type checks and builds a static dist directory. Upload only this directory to a static host. No keys or environment variables are needed.
- `npm run preview` serves the compiled files on port 4173 by default.
- With preview running, run `npm test`. For a deployed instance, run `node scripts/check.mjs https://your-host/`. Windows uses Edge. On other platforms install Playwright Chromium with `npx playwright install chromium`. Screenshots go into the ignored .qa folder. Tests use isolated contexts and fictional files.
- All navigation is local to the app. Refresh returns to the semester dashboard with saved progress. A partially submitted quiz can be resumed through its start page.

## Demo in under three minutes

1. Reset demo, then point out the two starts on the dashboard.
2. Import my notes, inspect Govind’s page, confirm, create Living Notes. Compare and edit or accept the suggestion. Save the enhanced view.
3. Try the graph, predict, submit, compare 0.75 with 1.1, and open page 4. Reset and step through updates.
4. Return home. Start from course material and inspect Lecture 7. Confirm, start practice, choose 1.6, submit. Finish the set, try a hint or direct view, and schedule follow-ups.
5. Open Learning Studio. Flip a card, mark it for review. Refresh and open the review queue to revisit learning history.

## Structure and decisions

- src/data.ts holds prepared lessons, concept links, question banks, demo reviews and initial preferences. The machine learning journey uses Week 5, Lecture 7. Other courses have short lessons, notes and file storage. Both entry points share one demonstration workspace. Govind and Vivek describe workflows, with no student account switching.
- src/main.tsx and context.tsx coordinate navigation and state. src/Dashboard.tsx includes the semester planner, original SVG course designs and timeline. src/Sources.tsx handles file selection, PDF.js rendering and dialogs. src/Notes.tsx pairs the original and proposed explanation. src/Activity.tsx contains attempt capture and the two plots. src/Learning.tsx implements practice, studio, review and preferences.
- The quadratic uses theta at step t equal to 2 times (1 minus 2 alpha) raised to t. After a prediction or direct request the lab shows six steps. Changing alpha recomputes all six. Reset preserves alpha and returns to t = 0. Both axes adapt to the data. The 10-step limit keeps divergent examples legible.
- First-attempt accuracy uses submitted responses in the current set, including assisted submissions. Independent accuracy omits hint-assisted answers and direct views. A new set creates a separate record. No proof of retention is inferred. The deck’s non-exam Learning Week Rate and 30-day Unaided Transfer Score require a controlled pilot and are not estimated from demo clicks.
- Initial tasks, course codes and scheduled reviews are illustrative. Scheduling uses local calendar dates and configurable offsets. Reminders are in-app only. No messages, account access, external synchronisation, telemetry, model calls or genuine student data are required.
- Prepared examples and citations are specific to the fictional PDFs. Original handwritten text uses embedded writing fonts and drawn Greek letters. Classroom, Drive and WhatsApp are simulated channel selections. Uploaded files are never analysed. Selecting a source controls reference availability. Removing a source retains past learning records. Packaged samples can be restored with import or reset.
- Preferences, edits and activity records live in localStorage under finbulls.living.v1. Browser file copies live in the living-notebook-v1 IndexedDB database. Reset clears these records. No cross-device sync. Use fictional files on a shared machine. Browser storage can be evicted. Low-data mode removes illustrations and transitions and lowers PDF canvas resolution. Fonts, source files and scripts are served locally by the host. PDF.js loads on demand.
- Tamil is a prepared example for faculty review in settings and question one, without full translation or claims of approval. Feedback flags stay local. This is a prototype and does not submit reports to faculty.
