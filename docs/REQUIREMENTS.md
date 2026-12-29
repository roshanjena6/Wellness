# WorkWell requirements

## 1. What it is
A mobile-first wellness web app for shift workers in Australia, used by several client companies at once. Employees plan training, food and rest around their shifts. Company admins manage people and see grouped reports. Coaches write content. Platform admins run every company.

**This version:** a React progressive web app (PWA) that people can install on their phone. Front end only. All actions must really work and save in this browser. No database, API, real email or phone alerts.
**Later:** up to 500 users, more companies, a hosted database and real sign-in. Keep the code ready for that (see `DATA-AND-RULES.md` section 1).

**Out of scope now:** server, database, real email, phone push, licensed food database, payments, app stores, XLSX import.

## 2. Pages
Pages marked **more** are not in the phone's bottom bar. They are under Your account → More pages.

| Path | Page | Who | Picture |
|---|---|---|---|
| `/login` | Sign in | Signed out | 00 |
| `/forgot-password` | Reset your password | Signed out | |
| `/set-password/:emailId` | Choose a password, from an invitation or reset email | Signed out | |
| `/verify` | Enter your code | Signed out | |
| `/today` | Today | Employee | 01 |
| `/train/program`, `/programs`, `/exercises`, `/history` | Train, 4 tabs | Employee | 02–05 |
| `/eat/log`, `/plans`, `/recipes`, `/targets` | Eat, 4 tabs | Employee | 06–09 |
| `/challenges` | Challenges and badges | Employee | 10 |
| `/community` | Community | Employee | 11, 34 |
| `/documents` | Documents, **more** | Employee | 12 |
| `/you` | Shift and preferences, **more** | Employee | 13 |
| `/company/people` | People | Company admin | 14 |
| `/company/groups` | Groups, **more** | Company admin | 15 |
| `/company/reports` | Reports | Company admin | 16 |
| `/company/challenges` | Challenges | Company admin | 17 |
| `/company/documents` | Documents | Company admin | 18 |
| `/company/announcements` | Announcements, **more** | Company admin | 19 |
| `/company/branding` | Branding | Company admin | 20 |
| `/company/activity` | Activity, **more** | Company admin | 21 |
| `/coach/programs`, `/exercises`, `/recipes`, `/meal-plans` | Content | Coach | 22–25 |
| `/platform/overview` | Overview | Platform admin | 26 |
| `/platform/companies` | Companies | Platform admin | 27 |
| `/platform/people` | People, with company choice | Platform admin | 28 |
| `/platform/challenges` | Challenges and badges | Platform admin | 29 |
| `/platform/moderation` | Moderation | Platform admin | 30 |
| `/platform/documents` | Documents, **more** | Platform admin | 31 |
| `/platform/announcements` | Announcements, **more** | Platform admin | 32 |
| `/platform/audit` | Audit log, **more** | Platform admin | 33 |
| `/notifications` | Notifications | Everyone | 35 |
| `/account` | Your account | Everyone | 36 |
| `/demo/whats-real` | What's real in this prototype | Everyone, signed out too | 37 |
| `/demo/inbox` | Demo inbox | Everyone, signed out too | 38 |

- `/` goes to the first page of the current role, or to `/login`.
- A page the role can't use redirects to that role's first page. Signed out goes to `/login`, then back to the page they wanted.
- Unknown paths show a simple "Page not found" with a link home.
- If the company is suspended, employee and company admin pages show "Access is paused". Account and Notifications still open.
- The browser's back button works everywhere, including tabs.

## 3. Shell
- Menu, sky header, top controls and page area as in `DESIGN-AND-MOTION.md`.
- **Role dropdown** lists only roles the person has. Changing role opens that role's first page.
- **Company dropdown** shows for Employee, Company admin and the platform People page. It lists only allowed companies. Hidden for Coach and other platform pages.
- **Demo panel:** switch demo account, company (phones), chart data (Loads normally, Still loading, No data yet, Request fails), use the real time, +1 hour, +6 hours, Demo inbox with count, What's real, Reset demo with a Yes, reset / Keep my changes step.
- Put demo features behind `VITE_SHOW_DEMO=true` so they can be switched off later. Without it, hide the Demo button, +6 hours, demo account list, demo inbox, What's real and all info notes.
- Changing page clears errors, open rows, search boxes and page numbers, stops the camera, and scrolls to the top.

## 4. Sign-in
**Sign in:** work email, password, Sign in, Forgot password. Enter submits. Beside it, the demo accounts with name, roles and company. Choosing one signs in straight away. The shared password is shown.

| Case | Title | Message | Stays |
|---|---|---|---|
| Wrong email or password | Sign-in failed | That email and password don't match. Check them and try again. | |
| 5th wrong try, or while locked | Sign-in is locked | Too many tries. Wait 60 seconds, then try again. (Shows the seconds left while locked) | |
| Not accepted yet | You can't sign in yet | Accept your invitation first. It's in the demo inbox. | |
| Deactivated | You can't sign in | Your account has been deactivated. Contact your company admin. | ✓ |
| Company suspended | You can't sign in | Your company's access is paused. Contact your company admin. | ✓ |
| Wrong code | Code not accepted | That code isn't right. Check the demo inbox and try again. | |
| Old code | Code not accepted | That code has expired. Sign in again for a new one. | |

- **Set a password:** new password twice. Saving makes an Invited person Active, signs them in and marks the email as used. Links work once.
- **Verify:** 6-digit code, Continue, Open demo inbox, Back.

**Done when:** every row above happens; the old password stops working after a change; a used link can't be used again; refreshing keeps the person signed in; 30 idle minutes signs them out with a reason.

## 5. Employee

### 5.1 Today
- **Title** from the shift and time: "You're on shift", "Quiet hours" before 5 am, "Good morning" before noon, "Good afternoon" before 5 pm, "Good evening", then the first name. Subtitle: "Your day began at 3:00 pm on Monday. Everything until 3:00 pm next counts towards it."
- **Energy:** ring with calories logged and target, "1,815 Cal left in your estimate for this wellness day." or how much over, bars for protein, carbohydrates and fat. Buttons Show kJ / Show Cal and Log food.
- **Program panel (dark):** program name, sessions in the last seven days, goal, bar, Open workout or Choose a program.
- **Logged so far:** latest 4 foods.
- **Main challenge:** points and place. Uses the first running points challenge they joined.
- **Your progress,** 7 or 14 days: Energy against your target (bars with a dashed target line), Where today's energy comes from (donut), Workout activity (bars), Sets completed (area, running total), Challenge completion (bars).
- **Latest badge** and up to 3 **suggested programs**. These and the challenge can be turned off in Shift and preferences.

**Done when:** all numbers match the logs; a new account shows helpful empty states; crossing day start resets the day.

### 5.2 Train
**My program:** dark panel with progress and 7 day blocks, Pause / Resume. Beside it, the session's exercises. Opening one shows the moving figure with Play, instructions, safety note, optional video link, When (this wellness day and 13 earlier days), sets, reps, weight, minutes, distance, notes, Log exercise. Logged ones show a Logged tag. The panel scrolls with the page and is never sticky.
Starting values: 3 sets of 10 for strength, 20 minutes for brisk walk, 3 minutes for plank and stretches.

**Programs:**
- Large search box over name, description, level, gear and exercise names. Filter buttons: Any level, Beginner, Intermediate, Advanced; Any gear, No gear, Dumbbells; Any week, Up to 3 sessions, 4 or more. Sort: Recommended (own program first), Shortest first, Fewest sessions, A to Z. List or cards view.
- Count: "2 programs of 5", with Clear search and filters.
- List row: figure picture, title, Your program tag, description, weeks, number of exercises, gear, level, 7 small blocks for sessions a week, Start or Open, Details. Details opens the exercises with figures.
- 8 a page. Nothing found: "No programs match", advice and a clear button.

**Exercises:** all exercises with a muscle group filter, figure with Play, details, safety, video link.

**History:** table with Exercise, Result, Date, Notes, Edit, Delete. Filter by exercise. 10, 25 or 50 a page. Newest first. Edit opens in place. On phones each row is a stacked card. Logging, or changing a filter or page size, returns to page 1. Deleting the last row on a page moves back a page.

Errors: "Enter sets and reps, minutes or distance" (Workout not saved); "You've already logged this. Edit it in your history instead."

**Done when:** log, edit and delete survive a refresh; earlier days work; 250 entries page correctly.

### 5.3 Eat
**Food log:**
- **Add food:** live search, own foods first, 12 results (5 before typing). Each shows serving, energy, macros and source. Add opens servings and meal, then Log food.
- **Day list:** arrows for today and 30 days back, total against target, change servings in place, Delete. New food goes on the day shown. A long list scrolls inside the panel, which keeps its height.
- **Barcode (dark):** Scan with camera (live picture with a frame, Stop camera), Scan a photo, type a number and Look up, Show a sample barcode (drawn EAN-13 for `2000000000015`).
- **Your own food:** name, serving, protein, carbs, fat. Save opens it ready to log.

| Case | Message |
|---|---|
| Wrong number | That isn't a valid 13-digit barcode. Check the number and try again. |
| Valid but unknown | New product. Add its details below. (Success style, with a note in the panel) |
| No barcode in a photo | No barcode found in that photo. Get closer, keep it flat and try again. |
| Camera refused | The camera is blocked here. Allow it and try again, or scan a photo or type the number. |
| No camera | No camera was found. Scan a photo or type the number instead. |
| Servings | Enter between 0.25 and 20 serves |

**Meal plans:** own plans first, then published ones, favourites at the top. Each shows energy and protein a day. Save to favourites, Copy and edit, Log meal. Own plans: rename in place, change when, recipe and serves (0.5 to 6), add and remove meals, Delete plan.

**Recipes:** cards with picture, minutes, serves, dietary label, a bar showing macros, energy. Open shows ingredients, method and Log one serve.

**Targets:** calculator fields and results table, protein and fat sliders with carbs worked out, Save as my target, the formula in words and the health note.

**Done when:** totals update at once everywhere; camera and photo scanning work on a real phone; the calculator check in the rules passes; Save as my target works for an employee.

### 5.4 Challenges
- One panel for each published challenge open to them, with dates, who it's for, Join challenge or Leave. Goal challenges are dark, private, with progress. The others show a ranking with bars and the person's row highlighted.
- Show me on leaderboards switch.
- All visible badges, earned or not, with the date or the rule.
- Pair a ranking (7 columns) with a goal (5 columns). Put leftover panels side by side, or full width if one is left.

### 5.5 Community
- **Before joining:** display name, what others see, and two recent posts.
- **After:** write a post, feed (newest first, 15 a page), Support with count, Comments, Report, and Edit and Delete on their own. Comments: write, delete own, report others.
- "Keep it kind" panel.
- Suspended people see only a message.

### 5.6 Documents
Search, open in place (text, image, link), download when allowed. Text documents download as `.txt`. "Viewing only. Downloads are turned off." when not allowed.

### 5.7 Shift and preferences
- **Your details** (added after the prototype): first name, last name, preferred name, gender (optional), age, height and weight, Save my details. The names change in the company directory too. The greeting uses the preferred name. Age, height and weight are the ones on Targets, and a saved target stays as it is. Work email, department and team are shown for reference. Only a company admin changes them.
- **Your shift:** switch, preset buttons Night, Morning, Afternoon, then shift start and end, sleep from and until, My day starts at, time zone, Save my day, and a 24-hour strip.
- **Notifications:** switches for workout reminders, challenge updates, new badges, community replies, announcements, also send by email. Security alerts always on. Quiet hours.
- **Today page:** which optional panels show.

## 6. Company admin

### 6.1 People
- **Directory panel:** total, active and invited.
- **Import from CSV:** choose a file or paste, Check rows, Use sample data. Results table shows problems first (40 rows shown). Import N people. Message: "3 imported, 3 skipped".
- **Everyone:** search by name, email, department, team or ID; filter by status; 20 a page. Export CSV. Add a person.
- **Person form:** first name, last name, work email, employee ID, department, team, roles (Employee, Company admin, Coach). Add sends an invitation.
- **Row actions:** Resend (Invited), Edit, Deactivate / Reactivate. Deactivating signs them out at once.
- Emails are unique across all companies.

### 6.2 Groups
Departments and teams with counts. Add, Rename, Delete. Renaming updates people and documents. Only empty groups that were added in the app can be deleted.

### 6.3 Reports
- 3, 6 or 12 months. A line says the dates, time zone and that figures are sample plus people added here.
- **KPI cards:** Activation rate, Active people a month, Workout participation, Challenge participation, each with the change.
- **Charts:** Active people (line, with previous period), Account activation (donut), Monthly workout participation (bars), Challenge participation (line), Community and documents (two lines), Engagement by department (compare bars, latest month, says how many are hidden).
- Smallest group shown: 5 to 25. Export report as CSV.
- When a company has people but every department is too small, the page says the figures are hidden, why, and what to do.

### 6.4 Challenges
Form: title, how it's ranked, what counts, start, end, days to reach (goal only), description. Publish, Edit, Hide / Publish, Delete. Shows how many joined, never who. Company admins can't choose Company averages.
Errors: "Add a title"; "The end date needs to be on or after the start"; "The goal can't be more days than the challenge runs".

### 6.5 Documents
Title, type (Company resource, Guide, Training, Policy, Video), who can see it (everyone, a department or a team), role, file, link, text, allow downloads. Needs at least a file, link or text. Edit, Remove, and number of opens.

### 6.6 Announcements
Title and message. "Sent to 2 people". List of sent ones with date and count.

### 6.7 Branding
Display name; logo (PNG, JPG, WebP or SVG up to 300 KB; shrink large pictures to 360px); Try a wide logo, Try a tall logo, Remove logo; main colour; highlight colour. Live preview of the menu item, logo and button. Nothing changes until Save branding.

### 6.8 Activity
Audit entries for this company, 20 a page.

## 7. Coach
Each page has a form at the top and the full list below, with Edit and Hide / Publish.
- **Programs:** title, level, weeks 1 to 52, sessions 1 to 7, description, at least one exercise. Gear is worked out from the exercises.
- **Exercises:** name, muscle group, gear, level, instructions, safety, video link (https). Only added ones can be edited.
- **Recipes:** title, minutes, serves, dietary label, protein, carbs, fat, ingredients separated by semicolons, method, photo (shrink to 900px, WebP).
- **Meal plans:** name and 4 meals with when, recipe and serves.

Employees see changes straight away. Hidden content disappears for new use but stays in existing plans and history.

## 8. Platform admin
- **Overview:** KPI cards for companies, total employees, monthly active users, active rate. Charts: Monthly active users (line), Companies onboarded (bars), Total employees (area), Company growth (area), Engagement by company (compare bars). Every company has a row. One without figures says “no people yet” or “groups too small to show”.
- **Companies:** cards with logo, name, how many people and how many are active, time zone, joined month, status, Edit (name, time zone), Suspend / Reactivate. Add a company: name, time zone, main colour. Names are unique. A new company starts empty and separate.
- **People:** the same as 6.1 for the chosen company.
- **Challenges:** the same as 6.4 for every company, with Company averages. Also **badges:** name, earned for (workout days, days in a row, food days, posts), how many; Hide / Show.
- **Moderation:** reported posts and comments with the reason: Remove, Keep it, Remove and suspend author. List of suspended people with Lift suspension. Display names only, never employers.
- **Documents and announcements** for everyone. **Audit log** for all companies.

## 9. Everyone
- **Notifications:** list with unread markers, Mark all as read, Open goes to the page. The bell shows the count, or 9+.
- **Your account:** More pages (phones), change password, email code switch, Sign out, Sign out on every device. Appearance: Match device, Light or Dark, kept in this browser (added after the prototype). Employees also: Export my data (JSON), Clear my data with a confirm step (clears logs, targets, plans, badges and notifications; keeps name, display name and preferences).
- **Demo inbox:** every email, newest first, with Accept invitation or Reset password, marked Used after.

## 10. Quality
| Area | Target |
|---|---|
| Phones | Usable at 360px, no sideways scrolling, controls at least 44px |
| Browsers | Current Chrome, Edge, Safari and Firefox, iPhone Safari, Android Chrome |
| Accessibility | WCAG 2.2 AA, no axe issues in light or dark |
| Speed | Pages split by route. Chart and scanner code loads only when needed. 500 people and 1,000 log entries stay smooth |
| Reliability | An error boundary around each page. No console errors |
| Installable | Installs on phones and computers and works offline. See section 12 |

## 11. Definition of done
For every feature: logic works, saves and survives a refresh; permission checked in the service; validation with the messages here; loading, empty and error states; phone, tablet and desktop match the pictures; light and dark; keyboard and screen reader; animation with a reduced-motion version; unit tests for rules and an end-to-end test for the main flow.

## 12. Installable app (PWA), required

### Install
- Use `vite-plugin-pwa` with `reference/pwa/manifest.webmanifest` and the icons beside it. Put icons in `public/icons/` and the two pictures in `public/screenshots/`. Link `apple-touch-icon-180.png` for iPhone.
- Opens full screen without browser bars, with the WorkWell icon, name and a matching splash colour.
- Set `theme-color` for light and dark. Keep content clear of the notch and home bar.
- Android shortcuts: Log food, Log a workout.

**Install card:** show it on Today and in Your account.

| Situation | What it shows |
|---|---|
| Android, Chrome or Edge, and the browser allows it | "Install WorkWell" with an Install button (save the `beforeinstallprompt` event and use it) |
| iPhone or iPad in a browser | "Add WorkWell to your Home Screen" with steps: 1. Tap Share. 2. Tap Add to Home Screen. 3. Tap Add. Use drawn icons for each step |
| Already installed | Nothing |
| Closed by the person | Hide on Today for 30 days. Keep it in Your account |

- Never show the card on the sign-in page, during a form, or before the second visit.
- **Pop-up on phones** (added after the prototype, at the client’s request): “Install WorkWell” opens about a second after the site does, on any page, once each visit, until it is installed. It has an Install button when the browser allows one, and the steps for that phone when it doesn’t. A refresh is the same visit. Safari can’t say that the app is installed, so on an iPhone it still asks in the browser.
- **Warn before installing on iPhone:** "The installed app keeps its own data. What you've logged in this browser won't move across." Offer Export my data. Add **Import my data** to Your account, which reads that file, checks it, shows what will change, and asks before replacing the person's own data.

### Offline
- Cache the app files, font, icons and data files on first load, so every page opens without internet. Load the camera scanner code in the background so scanning works offline too.
- Logging, plans, challenges and everything else saved in the browser keep working. Links to outside videos show "You're offline. This opens when you're connected."
- Show a small "Offline" label in the top controls, and remove it when the connection returns.

### Updates
- When a new version is ready, show "A new version is ready" with Update and Later. Never reload while someone is typing.
- Data must survive an update. Run migrations first.

### Keeping data
- After the first log, call `navigator.storage.persist()`. If the browser refuses, say in Your account that it may clear saved data, and suggest exporting.
- Show storage used in Your account.

### Alerts
Phone push needs a server, so it is not in this version. Keep the in-app inbox. Set the unread count on the app icon with `navigator.setAppBadge` where supported.

### Hosting
Installing on a real phone needs HTTPS. `localhost` works only on the same computer. The host must send every path to `index.html`, serve the manifest with the right type, and never cache the service worker file for long.

**Done when:**
1. It installs on a real Android phone and a real iPhone, and opens full screen with the right icon.
2. In airplane mode it opens, logs food and a workout, and keeps both after closing.
3. An update keeps all data.
4. The install card follows the table, and does not come back after being closed.
5. The camera works in the installed app on both phones.
6. Exported data imports correctly on another device, and a damaged file is refused with a clear error.

`reference/prototype-tests.py` holds the prototype's checks. Rebuild them in Playwright for this app. Manual cases are in the WorkWell manual test cases sheet.
