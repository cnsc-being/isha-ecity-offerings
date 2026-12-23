# Adding a tool

1. Create a folder under `tools/<tool-id>/`.
2. Add a self-contained `index.html`, `app.js`, and `styles.css`.
3. Place tool-owned assets under `tools/<tool-id>/assets/`.
4. Add one metadata entry to `data/tools.js` (title, description, category, href, icon, status).
5. Add its route/link to navigation only if it belongs in primary navigation; otherwise it appears in the Tools directory.
6. Add all required offline resources to the service-worker asset manifest.
7. Document privacy, browser requirements, inputs/outputs, and export behavior in the tool README.
8. Test direct navigation, refresh, GitHub Pages project-subpath deployment, mobile layout, and offline behavior.

## Shared utility criteria

Extract code into shared core only when:
- It has stable semantics across at least two tools.
- It has no hidden dependency on a particular DOM structure.
- Its inputs/outputs are explicit.
- A small test/demo can validate it.
- Sharing does not make one tool's behavior regress when the other evolves.

Do not create a generic framework for one use case. Tool code should remain understandable and easy to modify.
