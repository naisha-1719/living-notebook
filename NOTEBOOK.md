# Native notebook upgrade

The application continues to use the original public site, the existing React shell, the practice bank, the three fictional PDFs and the original source and review controls.

## Short demonstration

1. On Home, open **Gradient Descent**. Govind's three pages cover the rule, a worked update and a convergence doubt. Select **Highlighter** and drag across the loss equation. Write with Pen and undo one stroke.
2. Use **Text** and tap the page. Type or select a phrase and use the formatting toolbar. The equation tool takes LaTeX. In **Select**, drag a mark or choose a handwritten line to explore a linked example.
3. Click **Create Living Notes**. Compare the original with the structured explanation. Use **Enhanced notes** or the graph shortcut. Predict first at 0.75 or 1.1, submit and compare the plots. Open Lecture 7 page 4.
4. Accept or remove a learning block. In the contextual Studio, ask a doubt and schedule revision. Both link to the notebook through the review queue.
5. For Vivek, return Home and start from course material. Use the existing practice, hints and review workflow without creating a note.
6. For a local PDF, use Import, select a file, review its course and lecture, and confirm. Open it in the course source list, choose a page and use **Annotate**. Its marks persist separately from the file.

## Writing and navigation

Use **My notebooks** to create, rename, search, duplicate, move and remove notes. To create a course, open My courses or use the folder button beside Semester 3. Existing source documents stay with their original lecture when moving or duplicating notes. The sidebar tree is expandable. Desktop focus mode hides navigation and Studio until closed or Escape is pressed. At phone width, scroll the toolbar horizontally, use the right panel icon to open learning tools, and use zoom to enlarge the paper. Comparison stacks on narrow screens.

Mouse, touch and pen inputs use browser Pointer Events. Pen outlines use perfect-freehand and supplied pen pressure. Pencil and highlighter have separate render styles. The eraser removes whole marks. Select moves a single object, including an inserted photo or typed text box. Pan scrolls zoomed paper. Undo and redo cover the current open note, up to 60 snapshots. Use the Text tool to return to an existing text box and edit a link, checklist or table. Text editing uses Tiptap with KaTeX inline equations. The notebook page size is fixed. Use a new page for more space.

## Boundaries and data

Dark mode is the default. Settings can switch to light, independently of each sheet's paper choice. PDF and image annotations use the document itself as their page background. The prepared handwritten sample is rendered from styled text and vector paths. No handwriting recognition, palm rejection or live AI service is claimed. The prepared lesson uses selected text and a small set of topic matches, falling back to page context. Suggestions come from the fictional lecture. Other typed notes support excerpt-based recall and manual review. Feedback and questions stay on the device.

The original localStorage key and file database remain intact. Native books, pages, embedded images and study blocks live in a separate IndexedDB database named living-notebook-pages. Autosave writes after committed changes. Wait for Saved before closing. There is no server sync or multi-tab merge. Browser storage limits apply. Removing an annotated source removes the background, leaving separate marks. Reset demo clears both databases and restores the illustrative notes and demo data. Avoid using private or irreplaceable material in the prototype.

## Typing and Hybrid

Choose Typing above the page for a continuous document. In the Week 5 demo, Typed example opens a separate Gradient Descent page. The same action is available in Note options. Use Hybrid to draw over the document and Type or Draw to change tools. On narrow screens swipe the formatting row for more tools. Table opens row and column controls inside an existing table. Code block changes the language when used inside code.

The optional page body is Tiptap JSON in the existing IndexedDB record. Existing notebooks open in Handwriting. Each document starts below any pre-existing ink or source page in Hybrid. Drawing coordinates stay fixed to the paper when text changes, so extensive edits can require repositioning annotations with Select. Typing reflows the text to the available width and hides the drawing layer. Rich paste keeps basic structure and safe web links, stripping external images, styling and active content. Use Insert image for local photos.

Create Living Notes uses prepared Lecture 7 content. It does not infer new explanations from arbitrary text. Text selections can supply excerpts to the existing study tools.

## Checks

From living-notebook run npm ci and npm run dev. Supply the actual preview URL to the Playwright scripts.

```powershell
node scripts/check.mjs http://localhost:5173/
node scripts/editor-check.mjs http://localhost:5173/
node scripts/hybrid-check.mjs http://localhost:5173/
npm.cmd run build
```

The same scripts accept a public URL and create fresh browser contexts. Test data and screenshots are excluded from the deployment. The tests simulate viewport sizes and touch. Physical pen behavior still depends on hardware and browser capabilities.
