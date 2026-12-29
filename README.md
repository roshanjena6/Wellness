# WorkWell React build pack

Everything Claude Code needs to rebuild the approved WorkWell prototype in React. The app saves in the browser only.

## Start
1. Put these files in a new, empty project folder. `CLAUDE.md` must be at the top level.
2. Run `git init` and commit.
3. Open the folder in Claude Code and paste Phase 0 from `docs/BUILD-PROMPTS.md`.
4. Continue one phase at a time.

You need Node.js 22 or newer. Open `reference/prototype.html` in a browser to see the target. It needs internet once for its animation and scanner libraries.

## What's here
| File | What it is |
|---|---|
| `CLAUDE.md` | Rules Claude Code reads at the start of every session |
| `docs/REQUIREMENTS.md` | Every page, field, message and check |
| `docs/DESIGN-AND-MOTION.md` | Colours, type, layout, components, animation values |
| `docs/DATA-AND-RULES.md` | Browser storage, permissions, formulas |
| `docs/BUILD-PROMPTS.md` | 11 prompts to paste in order |
| `reference/prototype.html` | The approved prototype |
| `reference/screens/` | 42 pictures each for desktop and phone |
| `reference/types.ts` | Data model |
| `reference/data/` | Sample data, 78 foods, figures, icons, sky colours |
| `reference/source/` | The prototype's code, for checking behaviour |
| `reference/prototype-tests.py` | The prototype's checks, to rebuild in Playwright |

Demo password: `Shift2026!`

Browser-only sign-in is for demonstration. Do not enter real passwords or employee health details until there is a secure server.

## Hosting
`npm run build` puts the app in `dist/`. Installing on a phone needs HTTPS. The host must:
- send every path that isn't a file to `index.html`
- serve `manifest.webmanifest` as `application/manifest+json`
- send `sw.js`, `index.html` and `manifest.webmanifest` with `Cache-Control: no-cache`. Files in `assets/` can be cached for a year.

### GitHub Pages
The demo is at https://roshanjena6.github.io/Wellness/, from the `gh-pages` branch. `npm run build:pages` makes `dist-pages/` for it, with `/Wellness/` in every address. That branch holds only the built files, so replace all of them to publish a new version.
