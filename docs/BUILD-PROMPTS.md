# Build prompts

Paste one at a time into Claude Code. Start each phase in plan mode, read the plan, then let it build. Check the result in the browser before moving on. Commit after each phase and start the next with `/clear`.

## Phase 0: Plan
```
Read CLAUDE.md, everything in docs/, reference/types.ts and the pictures in reference/screens/. Open reference/prototype.html to see how it behaves. Do not write code yet. Give me: the folder and component plan, the state and storage plan, the route map, the main risks, and any place where the documents and the prototype disagree.
```

## Phase 1: Project, design system, shell
```
Set up Vite, React, strict TypeScript, React Router, Motion, Zustand, Vitest, Testing Library and Playwright, with the scripts in CLAUDE.md. Use current stable versions that work together, and pin them. If a tool does not support the newest TypeScript yet, use the version it supports.
Then build: tokens, base styles, Mona Sans, motion presets, icons, and every shared component in DESIGN-AND-MOTION.md section 5, plus the error toaster and success message. Build the shell with the menu, phone bar and full Sky header, with placeholder pages for every route.
Make a /dev/components page that shows each component in every state. Compare with reference/screens/ at 1360px and 390px, in light and dark.
```

## Phase 2: Data and rules
```
Build src/domain, src/data and the stores from DATA-AND-RULES.md: types, repository, local storage, file storage, seed, migrations, tab sync, demo clock, time zones and wellness day, permissions, points, badges, calculator, barcode check, CSV, and analytics with small-group hiding.
Write unit tests for every rule, including all the "Check" values in the document. No screens in this phase.
```

## Phase 3: Accounts
```
Build sign-in, lockout, email code, forgot and set password, demo inbox, session checks, idle time-out, role and company dropdowns, route guards, the Demo panel, Your account and Notifications, following REQUIREMENTS.md sections 3, 4 and 9. Add end-to-end tests for every row in the sign-in table.
```

## Phase 4: Train
```
Build Train: all four tabs, exercise figures, logging, history with paging, and program list, filters and details. Follow REQUIREMENTS.md 5.2 and pictures 02 to 05. Test logging for an earlier day, duplicates and paging with 250 entries.
```

## Phase 5: Eat
```
Build Eat: food log, day arrows, barcode by camera, photo and number, own foods, meal plans, recipes and targets. Follow 5.3 and pictures 06 to 09. Load the scanner code only when needed. Test every message in the table and the calculator check value.
```

## Phase 6: Today, challenges and badges
```
Build the chart components from DESIGN-AND-MOTION.md section 7, then Today, Challenges, badges and the badge celebration. Follow 5.1 and 5.4 and pictures 01 and 10. All numbers must come from the logs. Check the leaderboard against the values in DATA-AND-RULES.md section 7.
```

## Phase 7: Community, documents, preferences
```
Build Community, Moderation, Documents with files in IndexedDB, and Shift and preferences with reminders and quiet hours. Follow 5.5 to 5.7 and 8, and pictures 11 to 13, 30 and 34. Test that an employer is never shown and that access rules hold.
```

## Phase 8: Company admin
```
Build People, CSV import and export, Groups, Reports, Challenges admin, Documents admin, Announcements, Branding and Activity. Follow section 6 and pictures 14 to 21. Test importing 500 rows, small-group hiding, and that a deactivated person is signed out.
```

## Phase 9: Coach and Platform admin
```
Build the Coach pages, and Overview, Companies, People, Challenges and badges, Documents, Announcements and Audit log for the Platform admin. Follow sections 7 and 8 and pictures 22 to 33. Test that a new company starts empty and separate.
```

## Phase 10: Installable app
```
Build the PWA from REQUIREMENTS.md section 12: manifest, icons, service worker, offline use, update message, install card for Android and iPhone, storage protection, app badge, and Import my data. Use the files in reference/pwa/. Test offline and updates against the production build, not the dev server. Then give me short steps to install it on a real Android phone and iPhone, and list what I need to check by hand.
```

## Phase 11: Finish
```
Go through REQUIREMENTS.md line by line and give me a table: requirement, done or not, and the test that proves it. Fix what is missing.
Then rebuild the checks in reference/prototype-tests.py in Playwright, run axe on every page in light and dark at 390px and 1360px, check 360, 390, 768 and 1024px for sideways scrolling, test reduced motion and keyboard use, find any button that does nothing, and run the production build. Report real results, including anything that failed.
```

## If something looks wrong
```
This does not match the prototype. Compare [page] with reference/screens/[desktop or phone]/[file] and with reference/prototype.html. List every difference in spacing, size, colour, type and animation, then fix them.
```
