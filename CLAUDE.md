# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# WorkWell (React)

Mobile-first wellness web app for Australian shift workers. This project rebuilds an approved HTML prototype in React.
Everything runs and saves in the browser. There is no server, database or API yet.

## Status
Phases 1 to 11 are done: tooling, styles, shared components and the shell; every rule in `src/domain`, saving in `src/data` and the stores in `src/data/stores`; then sign-in, session checks, guards, the Demo panel, Your account and Notifications; then Train and Eat; then the charts, Today, Challenges and badges; then Community, Moderation, Documents, and Shift and preferences; then every Company admin page; then the Coach pages and the rest of the Platform admin pages. Every page is built, and the app installs and works offline. Phase 11 checked everything against the requirements: `docs/REQUIREMENTS-CHECK.md` lists each one with the test that proves it, and what still needs a real phone or another browser. `/dev/components` (development only) shows every component. Work follows the phases in `docs/BUILD-PROMPTS.md`, one at a time. Update this section as phases finish.

## Read before coding
- `docs/REQUIREMENTS.md`: every screen, rule, message and acceptance check
- `docs/DESIGN-AND-MOTION.md`: tokens, layout, components, animation values
- `docs/DATA-AND-RULES.md`: storage, business rules, formulas
- `reference/types.ts`: the data model
- `reference/prototype.html`: the working prototype. If a document and the prototype disagree about look or behaviour, follow the prototype and tell me.
- `reference/screens/`: a picture of every screen (desktop light, phone dark)
- `reference/source/`: the prototype's readable code. Use it to check behaviour. Do not paste it in: it builds HTML strings.

## Reading the prototype source
- Files 1 to 6 share one global scope and load in order. Later files extend or replace earlier code (`Object.assign(P, …)`, `Object.assign(A, …)`, `A.go`), so search all six and trust the last definition.
- `S` saved state, `U` interface state, `P` page renderers, `A` actions, `ACL` role needed per action, `E()` current employee, `C()` current company, `NOW()` local time.
- Times: the prototype stores Brisbane wall-clock time as if it were UTC (`T0` is 01:20). The app stores real UTC (`2026-12-28T15:20:00Z`). Never copy its time arithmetic.
- Names and shapes differ from `reference/types.ts` (for example `S.challs`, `S.emp`). Follow `types.ts` and `reference/data/seed-data.json`.
- Do not port `sync`, `push` or `parts` in file 5. They share data between devices through the prototype's host, which breaks rule 3. For the same reason, skip the shared-data checks in `reference/prototype-tests.py`.
- `reference/prototype-tests.py` is a list of behaviours to rebuild, not a runnable suite: its paths point to another machine.

## Stack
React, TypeScript (strict), Vite, React Router, Motion (`motion/react`, the current name of Framer Motion), Zustand, Recharts, `@zxing/library`, `idb`, Vitest, Testing Library, Playwright. Font: `@fontsource-variable/mona-sans`.
No Tailwind, no UI component library, no CSS-in-JS. Styles are CSS Modules that use the tokens.

## Rules
1. Match the prototype's design. Do not redesign, restyle or add sections.
2. Colours come only from `src/styles/tokens.css`. No hex codes in components. The sky palette is the one exception, in its own file.
3. No network calls. The only outside requests allowed are links a person clicks.
4. Components never touch `localStorage` or IndexedDB. They go through hooks, then services, then `src/data/repository.ts`.
5. Every action checks permission in the service layer, not only in the interface.
6. Business rules are pure functions in `src/domain`, each with unit tests.
7. All animation uses Motion and respects reduced motion.
8. A feature is done only when its logic, saving, validation, permission check, loading, empty and error states, phone layout and tests all work. Never leave a button that does nothing.
9. No `any`, no `dangerouslySetInnerHTML`, no `alert`, `confirm` or `prompt`.
10. Interface text: plain, sentence case, Australian spelling, curly quotes. Use the wording in the documents.

## Data flow
- Services read with `getData()` and change with `updateData(change)` (`src/data/stores/dataStore.ts`). It saves by itself. `change` returns a new object and never edits the old one.
- Services call `authorise(currentViewer(), action, companies, target)` first, then return a `Result` (`src/domain/result.ts`).
- `src/domain/types.ts` is ahead of `reference/types.ts`. A change to `AppData` needs a new `schemaVersion`, a step in `src/data/migrations.ts` and a line in `src/data/appDataCheck.ts`.

- `src/features/auth/service.ts` owns the session. `checkSessionNow()` runs on every change, click and key press: it signs out or moves the person, creates their first profile and sends reminders. When an action changes both the session and the data, do both in the same step.
- `ownProfile(action)` (`src/features/ownProfile.ts`) checks permission and finds the employee’s own profile. Every service that changes wellness data starts with it.
- Admin services start with `companyAdmin(action)` for the chosen company, or `publisher(action)` for what goes to one company or, from a Platform admin, to everyone (`src/features/admin.ts`). They change data with `changeAndRecord`, which also writes the audit entry.
- What every company shares (content, badges) and the companies themselves start with `platformWide(action)` in the same file. Record it with scope "all", or with the company’s id when it is about one company.
- The People, Announcements, Challenges and Documents admin pages, and `AuditTable`, serve both the Company admin and the Platform admin.
- Report pages ask through `useAnalytics` and share `src/features/reports/parts.tsx`. Overview shows fewer active users than the prototype because it hides a group that is small in any month shown, as DATA-AND-RULES.md section 11 says.
- Wide tables use `ScrollTable`.
- Adding to a list and editing an item open a `Dialog` (`src/components/Dialog.tsx`), never a form inside the list or above it. `useEditor` holds what is open. The form ends with `FormActions`, which adds Cancel in a dialog. This replaces the prototype’s inline forms, at the client’s request.
- When only the period of a report changes, `useAnalytics` keeps the old figures on screen until the new ones arrive. Label figures with `shown`, not the chosen period.
- Built tabs go in `tabPages` in `src/app/routes.tsx`, each as a lazy import, so a page loads only when it is opened. The page starts afresh when the profile or company changes.
- Built pages without tabs go in `builtPages` in the same file. Those that write their own title or subtitle go in `ownTitlePages`, and start afresh by keying on the profile themselves.
- Community pages read only through `src/features/community/useCommunity.ts`, which leaves out profile ids. An id leads to an employer, so never pass one to a component there.
- Charts come from `src/components/charts`: give a card its series, `state`, `onRetry` and a `memoryKey` that names the person and metric. A gap is `null`, never 0. `/dev/components` shows all six.
- Badges are given in `checkSessionNow()`, so services never award them.
- Classes shared by pages (rows, boxes, tiles) are in `src/components/layout.module.css`.
- Forms use `useForm` (`src/components/useForm.ts`). It shows a refusal, marks the field named in `field` and moves to it. Never clear what was typed.
- Browser tests start with `startSignedIn` and `startWith` in `tests/e2e/helpers.ts`. `checkLayout` there adds the sideways scrolling and accessibility tests for a page.
- `src/features/install` has the install card, the install pop-up for phones, the update message and service worker registration (`updates.ts`). Only the built app has a service worker, and only a click on Update reloads the page. `npm run build` makes the worker from the settings in `vite.config.ts`.
- `reference/pwa/` was never supplied, so `public/manifest.webmanifest` was written from REQUIREMENTS.md section 12 and `scripts/make-icons.mjs` draws the icons from `public/favicon.svg`.
- Import my data reads the file in `src/data/exportedData.ts` and applies it with `replaceOwnData` (`src/domain/myData.ts`).
- `src/features/appearance/themeStore.ts` owns the theme (Match device, Light or Dark). It is a choice for this browser in `workwell:ui`, so Reset demo keeps it. A script in `index.html` puts it on before the first paint. The prototype has no such setting.
- Links to other websites use `OutsideLink`, which says when the person is offline.
- Browser tests run against builds, never the dev server, because Chrome runs out of resources after about 50 pages from it. Playwright builds `dist`, which `tests/e2e/production.spec.ts` serves itself to test offline use and updates, and `dist-e2e` (mode `e2e`), which keeps `/dev/components`.
- `tests/e2e/everyPage.spec.ts` checks every page for dead buttons, broken links, keyboard reach, reduced motion and small controls. Add a new page to the lists at its top. `prototype.spec.ts` has the checks from `reference/prototype-tests.py` that no other file makes.

## Folders
```
src/app/         routes, providers, shell, guards
src/components/  shared UI: Button, Field, Select, Dropdown, Panel, Toaster, Pager, InfoNote, charts/, motion/, sky/
src/features/    auth, today, train, eat, challenges, community, documents, people, groups, reports, branding, coach, platform, notifications, account, install, demo
src/domain/      types and pure rules
src/data/        repository, local storage, file storage, seed, analytics adapter
src/styles/      tokens.css, base.css
tests/e2e/       Playwright
```

## Commands
`npm run dev`, `npm run typecheck`, `npm run lint`, `npm run test`, `npm run test:e2e`, `npm run build`
One unit test: `npm run test -- src/domain/<file>.test.ts -t "<name>"`
One end-to-end test: `npm run test:e2e -- tests/e2e/<file>.spec.ts -g "<name>"`
Run typecheck, lint and tests before saying a phase is finished, and report the real results.
