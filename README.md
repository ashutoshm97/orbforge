# orbforge

The orb turns into a Rubik's cube, the cube solves itself while your agent generates the output, and then it unfolds into the result: an interactive **dashboard**, an **Excel** spreadsheet or a **PowerPoint** deck.

- Plain TypeScript and SVG. Works with any framework. The optional `orbforge/react` entry has React components.
- No required dependencies. `.xlsx` export uses `exceljs` and `.pptx` export uses `pptxgenjs`, and both are optional peer dependencies that load only when the user clicks Download.
- Includes a parser and prompt snippet, so an LLM can return the data as a fenced JSON block.

## Install

```bash
npm i orbforge            # from this repo: npm i github:ashutoshm97/orbforge
npm i exceljs pptxgenjs   # optional, for downloads
```

```ts
import 'orbforge/style.css';
```

## Use

```ts
import { createForge, guessKind, splitArtifact, artifactPrompt } from 'orbforge';

// 1. Add the prompt snippet to your agent's system prompt.
const system = `You are a finance assistant.\n${artifactPrompt()}`;

// 2. When a request starts, show the forge if it is asking for an output.
const kind = guessKind(userMessage);            // 'dashboard' | 'sheet' | 'slides' | null
const forge = kind && createForge(kind);
if (forge) chat.appendChild(forge.el);

// 3. When the reply arrives, split out the artifact and unfold.
const { text, artifact, error } = splitArtifact(reply);
showMarkdown(text);
if (artifact) await (forge ?? createForge(artifact.type, { quick: true })).complete(artifact);
else forge?.cancel();
```

The block the model sends looks like this:

````md
Your portfolio is up **10.4% YTD**.

```artifact
{"type":"dashboard","title":"Portfolio YTD","kpis":[{"label":"Value","value":"$412,380","delta":"+$38,940"}],
 "charts":[{"type":"line","title":"Cumulative return","unit":"%","labels":["Jan","Feb"],"series":[{"name":"Portfolio","values":[1.2,2.1]}]}]}
```
````

See [`src/artifact/types.ts`](src/artifact/types.ts) for the three shapes, and `samples` for full examples.

### React

```tsx
import { Forge, ArtifactView, Cube } from 'orbforge/react';

<Forge kind="slides" artifact={artifact /* undefined while generating */} onDone={() => {}} />
<ArtifactView artifact={artifact} />      // the finished card, no animation
<Cube size={28} finished={!running} />    // background-task indicator
```

## API

| Export | What it does |
| --- | --- |
| `createForge(kind, opts)` | Starts the orb → cube animation and returns `{ el, complete(artifact), cancel(), phase() }`. Options: `quick`, `speed`, `ink`, `colors`, `captions`, `onPhase`, plus every `RenderOptions` field. |
| `mountCube(svg, opts)` | Self-solving cube on its own. Returns `{ finish(cb), start(), progress(), destroy() }`. |
| `renderArtifact(a, opts)` / `renderCard(a, opts)` | Renders an artifact without the animation. Options: `palette`, `onDownload` (for example, to build files on your server), `onError`, `noDownload`. |
| `splitArtifact(text, fence = 'artifact')` | Gets `{ text, artifact, error }` from an LLM reply. |
| `artifactPrompt(fence)` | System-prompt instructions describing the JSON shapes. |
| `guessKind(request)` | Guesses the output type from the user's words. |
| `validateArtifact(a)` | Returns a list of problems, or an empty list if the artifact is valid. |
| `xlsxBlob(a)` / `pptxBlob(a)` / `downloadArtifact(a)` | Builds the file, or builds and saves it. |
| `chartSVG(chart, w, h, palette)` | Draws a line, bar, donut or pie chart as an SVG string. |

The `.xlsx` file has styled headers, number formats, frozen headers and live `SUM` totals. The `.pptx` file is 16:9 with editable native charts.

## Theming

All classes start with `of-`. To theme it, override the CSS variables on `.of-forge`: `--of-bg`, `--of-line`, `--of-text`, `--of-mut`, `--of-pos`, `--of-neg`, `--of-accent`, `--of-radius` and `--of-font`. Chart colors come from the `palette` option. The animation respects `prefers-reduced-motion`.

## Develop

```bash
npm i
npm run dev        # demo at http://localhost:5174 with Dashboard / Excel / PowerPoint buttons
npm test           # vitest + jsdom: parser, renderers, xlsx/pptx output, forge, React
npm run typecheck
npm run build      # dist/ (ESM + .d.ts + style.css)
```

How it works:

- **Cube:** 54 stickers are rotated in 3D and projected to SVG polygons on every frame. It scrambles itself with random turns and solves by playing them back in reverse. This is not a general solver.
- **Forge:** places 4 dots on each sticker, starts them on a sphere (the orb), and moves them to the scrambled cube's sticker positions. When the solve finishes, each visible sticker becomes a square that flies to a tile in the rendered artifact (`[data-tile]`), and then the artifact fades in.
