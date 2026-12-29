# Data, storage and business rules

Types are in `reference/types.ts`. Put each rule in `src/domain` as a pure function with unit tests.

## 1. Where data is saved
Everything stays in this browser.

| What | Where | Key |
|---|---|---|
| All app data (`AppData`) | `localStorage` | `workwell:data` |
| Who is signed in (`SessionState`) | `localStorage` | `workwell:session` |
| Demo clock | `localStorage` | `workwell:clock` |
| Interface choices: menu collapsed, list or cards, page size, theme | `localStorage` | `workwell:ui` |
| Failed sign-in counts | `localStorage` | `workwell:sign-in-attempts` |
| Uploaded files: document files, recipe photos | IndexedDB, database `workwell`, store `files` | file id |

- **First visit:** load `reference/data/seed-data.json` (copy to `src/data/seed/`). It matches `AppData`.
- **Saving:** save after every change, at most once every 300 ms, and again when the page is hidden.
- **Storage full:** show the error "This browser's storage is full, so new changes may be lost when you close the page. Remove a logo or reset the demo." Title "Changes can't be saved". It stays until closed.
- **Damaged or unknown data:** never crash. Keep a copy under `workwell:data:backup`, start from the seed and tell the person.
- **Versions:** `schemaVersion` with a migration function for each step.
- **Several tabs:** listen for the `storage` event so an open tab picks up changes from another.
- **Reset demo:** ask first. Replace data with the seed, clear files, set the clock back, and stay signed in if the account still exists. Interface state such as page numbers and filters must also reset.
- Food catalogue (`food-catalogue.json`), figures, icons and palettes are static imports. Do not store them.

### Prepare for a database later
All reads and writes go through one interface, so an API can replace it without touching screens:
```ts
export interface Repository {
  load(): Promise<AppData>;
  save(data: AppData): Promise<void>;
  reset(): Promise<AppData>;
  getFile(id: Id): Promise<Blob | null>;
  putFile(id: Id, file: Blob): Promise<void>;
  deleteFile(id: Id): Promise<void>;
  subscribe(listener: () => void): () => void;
}
export interface AnalyticsService {
  engagement(companyId: Id, months: 3 | 6 | 12): Promise<EngagementReport>;
  overview(months: 3 | 6 | 12): Promise<PlatformReport>;
}
```
Services in `src/features/*/service.ts` check permission, apply the rule, then update the store. Services return a typed result (`{ ok: true }` or `{ ok: false, title, message, field? }`). They never show messages themselves.

## 2. Time and the wellness day
- Save instants in UTC. Show them in the person's zone using `Intl.DateTimeFormat` with `Australia/<City>`. Daylight saving must be right: at 1:20 am in Brisbane on 29 December it is 2:20 am in Sydney and 11:20 pm on 28 December in Perth.
- **Which zone:** Employee role uses the employee's zone, Company admin the company's, Coach and Platform admin Brisbane.
- **Wellness day** = the local date after subtracting the day start time. With a 3 pm start, 1:20 am on 29 December belongs to 28 December.
- Each entry stores its wellness day when it is logged. Changing the day start later never moves old entries.
- Logging for an earlier day: keep the time of day, move back that many days, and store the chosen wellness day.
- **Demo clock:** starts at `2026-12-28T15:20:00Z` (1:20 am in Brisbane) so the sample data lines up. +1 hour and +6 hours move it. "Use the real time" switches to the device clock.
- When the day rolls over in the Employee role, show "A new wellness day has started".
- Shift presets are in `shift-presets.json`.

## 3. Accounts and security
This is a front-end simulation. Say so in the info note. Do not present it as real protection.

- **Demo password:** `Shift2026!` for accounts with `isDemo` and no `passwordHash`.
- **Passwords:** at least 10 characters with a letter and a number. Save only a PBKDF2 SHA-256 hash, 120,000 rounds, salted with the person id, through Web Crypto.
- **Lockout:** 5 wrong tries for one email locks it for 60 seconds, even for the right password.
- **Email code:** 6 random digits, 10 minutes, 5 tries, sent to the demo inbox. Keep the code in memory only.
- **Time-out:** 30 minutes without a click or key press.
- **Sign out everywhere, password change, deactivation:** raise `sessionVersion`. A session with an older version is signed out.
- **Forgot password:** always answer "If that email has an account, a reset link is in the demo inbox."
- **On every page load and action,** check the account still exists, is Active, has the role and may use that company. If not, sign out or move to an allowed role and page.

### Who can do what
| Action | Employee | Company admin | Coach | Platform admin |
|---|:-:|:-:|:-:|:-:|
| Log food and workouts, plans, targets, own settings | ✓ | | | |
| Join challenges, community, open documents | ✓ | | | |
| Manage people, import, export | | own company | | any company |
| Give roles: Employee, Company admin, Coach | | own company | | any company |
| Groups, reports, branding | | own company | | |
| Create challenges, documents, announcements | | own company | | all companies |
| Create badges | | | | ✓ |
| Programs, exercises, recipes, meal plans | | | ✓ | |
| Add, edit, suspend companies | | | | ✓ |
| Moderate the community | | | | ✓ |
| Audit log | | own company | | ✓ |

- Refused actions show "Your account doesn't have permission to do that", title "Not allowed".
- Nobody can give the Platform admin role in the app. Admins can't remove their own Company admin role or deactivate themselves.
- Admins never see an employee's food, workouts, gender, body details, targets or shifts, anywhere.
- The Demo Reviewer has all roles and companies. In the Employee role they use the company's `sampleProfileId`. If there is none, create an empty profile called Alex.
- Other people get an empty profile the first time they use the Employee role.

## 4. Energy and nutrition
- Resting energy, Mifflin-St Jeor: `10 × kg + 6.25 × cm − 5 × age + k`, where k is −78 midpoint, −161 female, +5 male.
- With activity: resting × 1.2, 1.375, 1.55 or 1.725.
- Target: activity result × 0.9 lose slowly, 1 maintain or 1.1 gain slowly. Never below resting energy. Round to the nearest 10.
- Limits: age 18 to 90, height 130 to 220 cm, weight 35 to 250 kg. Outside these, show the message and disable saving.
- Check: 38 years, 172 cm, 78 kg, midpoint, lightly active, maintain gives 1,587 at rest, 2,182 with activity, target 2,180.
- Protein 15 to 35%, fat 20 to 35%, carbohydrates the rest. Grams: protein and carbs ÷ 4, fat ÷ 9.
- Own foods and coach recipes: calories = protein × 4 + carbs × 4 + fat × 9.
- 1 Cal = 4.184 kJ. The choice applies everywhere.
- Servings 0.25 to 20.
- Always label values as estimates with their source. Show: "These are estimates, not medical advice. If you're pregnant, have a health condition or have a history of disordered eating, talk to your GP or a dietitian instead."

## 5. Barcodes
- Check the 13th digit: weights 1 and 3 alternate from the left. Pad shorter codes with leading zeros.
- Look in the person's own foods first, then the catalogue.
- Unknown valid code: remember it and attach it to the next own food they save. The same code then finds it.
- Test codes: `2000000000015` finds Tuna in springwater. `9300000000019` is valid but unknown. `1234567890123` is invalid.
- Scanning: use `BarcodeDetector` when the browser has it, otherwise ZXing. Read EAN-13, EAN-8 and UPC-A about every 220 ms. Stop the camera after a match, on Stop, and when leaving the page.
- The camera needs HTTPS or localhost.

## 6. Workouts
- An entry needs sets and reps, or minutes, or distance.
- Limits: sets 50, reps 500, weight 500 kg, minutes 600, distance 200 km.
- Same exercise, same wellness day and same numbers logged at the same minute, or again for an earlier day, is a duplicate: refuse it.
- "Sessions in the last seven days" counts wellness days with at least one workout.

## 7. Challenges, points and badges
- **Points:** 10 for each wellness day with a workout, 2 for each with food logged, inside the challenge dates. More entries on a day add nothing. `counts` can limit this to one kind.
- **points:** ranks each person who joined and shows on leaderboards.
- **team:** adds joined employees' points to their department. Only departments at or above the minimum group size.
- **company:** average points of the people who joined, by company.
- **goal:** private. Days that count, against `goalDays`.
- Ties sort by name. Show the first 12.
- **States:** Starts (date), Running, Ended. Nobody can join after it ends.
- **Sample opponents,** for December movement only: Kelpie 128, Tidewater 104, Wattle 76, Bluegum22 24. Team tally starts its sample departments, in order, at 620, 565, 390, then 100. Mark both with the "sample" info note.
- **Check:** with the seed, December movement is Kelpie 128, Tidewater 104, Night Heron 94, Red Dust 88, Wattle 76, Wandoo 62, Pelican 50, Bluegum22 24.
- **Badges:** workout = total workout days, streak = longest run of days, food = total food days, post = posts published, goal = goal challenges finished. Award once, keep it forever. The first time a profile is checked, award quietly. After that, celebrate and notify.

## 8. Notifications
- One list per employee profile, and one per admin. Keep the latest 40.
- Respect the category switch. Security messages ignore switches and quiet hours.
- During quiet hours, save with `deliverAt` at the end of quiet hours and hide until then. Show "1 held until your quiet hours end."
- If "Also send by email" is on, add an email to the demo inbox. Security messages always send one. The demo inbox keeps the latest 40.

| When | Title | Opens |
|---|---|---|
| Shift starts in 20 to 180 minutes, a program is active and nothing is logged. Once per wellness day | Time for a session before your shift? | Train |
| A joined challenge ends today or tomorrow. Once | (name) ends soon | Challenges |
| A challenge is published that they can join | New challenge: (name) | Challenges |
| A badge is earned | Badge earned: (name) | Challenges |
| Someone else supports or comments on their post | (display name) supported / commented on your post | Community |
| An admin sends an announcement | its title | |
| Password changed | Password changed | |

## 9. Community
- Joining is a choice. Display name 3 to 24 characters, unique regardless of capitals.
- Never show an employer, department, real name or health data, in the page or in the component data.
- Posts up to 500 characters, comments up to 300. People edit and delete only their own.
- One support per person per post. Pressing again removes it.
- Suspending someone hides all their posts and comments and blocks the community page. Lifting it lets them back but does not restore posts.

## 10. Documents
- A person sees a document if its scope is all or their company, its audience is empty or their department or team, and its role is empty or one they have.
- Files: PDF, image, text, Word or Excel, up to 5 MB. Links must start with `https://`.
- Opening adds one to `opens` and marks it opened for the report.

## 11. Reports
Months run from January 2025 (index 0) to December 2026 (index 23). Reports end at the current month, or December 2026 if later.

**Sample figures** for a department in month `m`, where `since` is the company's joined month:
```
x = since is 23 ? 1 : (m − since) / (23 − since)
w = m is 23 ? 0 : sin(m × 1.7 + people) × 0.045
share(v, low) = clamp((v / people) × (low + (1 − low) × x) + w × (v / people), 0, 1)
peopleThen = round(people × (0.62 + 0.38 × x^0.8))
activated  = min(peopleThen, round(peopleThen × share(activated, 0.5)))
active     = min(activated,  round(peopleThen × share(active, 0.55)))
workout    = min(active, round(active × (0.62 + 0.14 × x + w)))
challenge  = min(active, round(peopleThen × share(inChallenge, 0.4)))
community  = min(active, round(peopleThen × share(community, 0.4)))
documents  = min(active, round(peopleThen × share(documents, 0.45)))
```
**Live figures:** people with `addedInApp` count in the current month on top of the sample. Not deactivated = people. Active status = activated. Any log, post or opened document this month = active. Also count workout, any joined challenge, any post, any opened document. No department becomes "No department".

**Hiding small groups (required):** hide a department if it has fewer than `minGroupSize` people in any month shown, including the comparison period (ignore months with nobody). Leave it out of every total, and do this inside the analytics service so hidden numbers never reach a component. Minimum group size is 5, 10, 15, 20 or 25.

**Comparison:** the same number of months just before. If the company had not joined for all of them: "No full earlier period to compare". Rates change in points, counts in percent.

**Definitions:** Activation rate = activated ÷ people at the end of the period. Active people = monthly average. Workout and challenge participation = average monthly share.

**Platform totals:** employees counts everyone. Active users and rates leave out small groups.

**Check:** Red Gum for December 2026 shows 172 people across 3 departments. Safety is hidden.

Wait about 480 ms before returning, so loading states are real. The demo control "Chart data" can force loading, empty or error.

## 12. CSV
- **Import columns:** `first_name`, `last_name`, `email` are needed. `department`, `employee_id`, `team` are optional. Ignore capitals and column order. Handle quotes, commas inside quotes, Windows line ends and a leading BOM.
- Up to 500 rows and 1 MB.
- Reasons, in this order: "Name is missing", "Email isn't valid", "Already in your directory", "Email is used by another account", "Repeated in this file".
- Good rows import even when others fail. New team names are added. Send invitations for the first 20 to the demo inbox, and say to use Resend for the rest.
- **Exports:** start with a BOM, and put `'` before any value that starts with `=`, `+`, `-`, `@`, a tab or a return.

## 13. Audit
Record who (role), when, company and what for every admin action: imports, invitations, people edits, role changes, deactivation, groups, documents, challenges, badges, announcements, branding, company changes, moderation, exports and content changes.
