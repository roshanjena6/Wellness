# Requirements check

Every line of `REQUIREMENTS.md`, whether it is done, and the test that proves it. Checked on 29 December 2026.

- Files ending in `.spec.ts` are browser tests in `tests/e2e`. Files ending in `.test.ts` are unit tests in `src`.
- **By hand** means the code is there, but only a real phone or another browser can prove it.
- "Every page" tests are in `everyPage.spec.ts`. The checks from `reference/prototype-tests.py` that nothing else covered are in `prototype.spec.ts`.

## 2. Pages
| Requirement | Done | Proof |
|---|---|---|
| Every address opens its page | Yes | `shell.spec.ts` every address opens its page |
| `/` goes to the first page of the role, or to sign in | Yes | `shell.spec.ts` the first address; `accounts.spec.ts` people go back to the page they wanted |
| A page the role can’t use sends the person to their own first page | Yes | `company.spec.ts` an employee can’t open the admin pages; `prototype.spec.ts` people see only their own roles |
| Signed out goes to sign in, then back | Yes | `accounts.spec.ts` people go back to the page they wanted |
| Unknown address shows Page not found | Yes | `shell.spec.ts` every address; `everyPage.spec.ts` page not found |
| Suspended company shows Access is paused; account still opens | Yes | `accounts.spec.ts` a paused company shows why |
| Back button works, tabs included | Yes | `shell.spec.ts` the first address goes to the first page and tabs keep their address |
| Pages match the pictures | Yes | Compared by eye on 29 December, desktop light and phone dark, 38 of the 42 pictures (all but 34, 39, 40 and 41) |

## 3. Shell
| Requirement | Done | Proof |
|---|---|---|
| Role list shows only the person’s roles and opens the role’s first page | Yes | `prototype.spec.ts` people see only their own roles; someone with two roles |
| Company list on the right pages only | Yes | `shell.spec.ts` the role list changes the menu; `platform.spec.ts` a new company starts empty |
| Demo panel: account, company, chart data, reset with a question | Yes | `accounts.spec.ts` the demo panel; `shell.spec.ts` the company can be changed on a phone; `today.spec.ts` chart states |
| Real time, +1 hour, +6 hours | Yes | `prototype.spec.ts` the demo can use the real time; a reminder comes before the shift |
| `VITE_SHOW_DEMO` off hides every demo feature | Yes | `production.spec.ts` without demo features |
| Changing page clears errors and scrolls to the top | Yes | `prototype.spec.ts` long histories |
| Changing page stops the camera | Yes | `eat.spec.ts` reads a barcode from the camera |

## 4. Sign-in
| Requirement | Done | Proof |
|---|---|---|
| All seven messages in the table | Yes | `accounts.spec.ts` the sign-in table, one test for each row |
| Enter submits; choosing a demo account signs in | Yes | `prototype.spec.ts` keyboard alone; `accounts.spec.ts` people go back |
| Set a password makes an invited person active; links work once | Yes | `accounts.spec.ts` an invited person; a reset link works once |
| Old password stops working | Yes | `accounts.spec.ts` a reset link works once |
| A refresh keeps the person signed in; 30 idle minutes signs out with a reason | Yes | `accounts.spec.ts` people go back; 30 idle minutes |

## 5. Employee
| Requirement | Done | Proof |
|---|---|---|
| Today: title for shift and time | Yes | `greeting.test.ts`; `shell.spec.ts` moving the clock |
| Today: energy, program, foods, challenge, badge, suggestions match the logs | Yes | `today.spec.ts` Today’s numbers come from the logs |
| Today: says how much over the target | Yes | `prototype.spec.ts` going over the target says by how much |
| Today: five progress charts, 7 or 14 days | Yes | `today.spec.ts` charts work with arrow keys |
| Today: empty states; day start resets; panels can be off | Yes | `today.spec.ts` a new account; crossing day start |
| Train: log, edit, delete, earlier days, starting values, duplicates | Yes | `train.spec.ts` first four tests |
| Train: panel scrolls with the page | Yes | `prototype.spec.ts` the program panel scrolls away |
| Train: search, filters, sort, list or cards, 8 a page | Yes | `train.spec.ts` find, sort and start; cards view; `programs.test.ts` |
| Train: exercises with figure, safety and video | Yes | `train.spec.ts` exercises filter; `coach.spec.ts` an exercise is added |
| Train: 250 entries page correctly | Yes | `train.spec.ts` pages through 250 entries; deleting the last entry |
| Eat: search, servings, day list, 30 days back | Yes | `eat.spec.ts` first two tests |
| Eat: barcode typed, from a photo, from the camera, and every message | Yes | `eat.spec.ts` barcode and camera tests |
| Eat: scanning on a real phone | **By hand** | A real camera is needed |
| Eat: own food, meal plans, recipes | Yes | `eat.spec.ts` typed barcodes; meal plans; a recipe opens |
| Eat: calculator check and saved target | Yes | `eat.spec.ts` the calculator; `nutrition.test.ts` |
| Challenges: join, leave, ranking, leaderboard switch, pairing | Yes | `today.spec.ts` the Challenges page ranks people; `challenges.test.ts` |
| Badges, earned or not | Yes | `today.spec.ts` finishing a goal; `prototype.spec.ts` a new food badge |
| Community: join, post, support, comment, edit, delete, 15 a page | Yes | `community.spec.ts` joining; the feed shows 15; `prototype.spec.ts` people delete only their own comments |
| Community: report, suspension | Yes | `community.spec.ts` a report reaches moderation; `prototype.spec.ts` a comment tells the author |
| Documents: search, open, download rules | Yes | `community.spec.ts` documents follow the access rules |
| Shift and preferences | Yes | `community.spec.ts` your details; shift times; quiet hours |

## 6. Company admin
| Requirement | Done | Proof |
|---|---|---|
| People: import, problems first, 500 rows, search, export, 20 a page | Yes | `company.spec.ts` the sample CSV; 500 rows; adding, editing, exporting |
| People: resend, deactivate at once, emails unique everywhere | Yes | `company.spec.ts` a deactivated person; an invitation can be resent; `people.test.ts` |
| Groups | Yes | `company.spec.ts` groups can be added |
| Reports: dates, KPI cards, charts, smallest group, CSV | Yes | `company.spec.ts` reports hide small groups; reports show loading; `analytics.test.ts` |
| Challenges, with every error | Yes | `company.spec.ts` a company challenge; `challenges.test.ts` checks the form |
| Documents | Yes | `company.spec.ts` a document with a file |
| Announcements | Yes | `company.spec.ts` an announcement |
| Branding | Yes | `company.spec.ts` branding previews; a big picture; `prototype.spec.ts` a bad brand colour |
| Activity | Yes | `company.spec.ts` the sample CSV; `audit.test.ts` |

## 7. Coach
| Requirement | Done | Proof |
|---|---|---|
| Programs, exercises, recipes, meal plans | Yes | `coach.spec.ts` |
| Hidden content stays in existing plans | Yes | `coach.spec.ts` a hidden program stays; a meal plan reaches employees |

## 8. Platform admin
| Requirement | Done | Proof |
|---|---|---|
| Overview | Yes | `platform.spec.ts` the overview |
| Companies | Yes | `platform.spec.ts` a new company; a company is renamed |
| People for the chosen company | Yes | `platform.spec.ts` a new company starts empty |
| Challenges and badges | Yes | `platform.spec.ts` platform challenges and badges |
| Moderation | Yes | `community.spec.ts` a report reaches moderation |
| Documents, announcements, audit log | Yes | `platform.spec.ts` documents and announcements |

## 9. Everyone
| Requirement | Done | Proof |
|---|---|---|
| Notifications, count, mark as read | Yes | `accounts.spec.ts` notifications open their page |
| Reminders and quiet hours | Yes | `prototype.spec.ts` a reminder comes before the shift; `notifications.test.ts` |
| Your account: Match device, Light or Dark | Yes | `appearance.spec.ts` |
| Your account: password, email code, sign out everywhere | Yes | `accounts.spec.ts` changing the password; wrong code |
| Export and clear my data | Yes | `accounts.spec.ts` data can be exported |
| Demo inbox | Yes | `accounts.spec.ts` an invited person |

## 10. Quality
| Requirement | Done | Proof |
|---|---|---|
| No sideways scrolling at 360, 390, 768 and 1024px | Yes | “never scrolls sideways” tests in every page’s file, and `everyPage.spec.ts` for the rest |
| Controls at least 44px | Yes | `everyPage.spec.ts` controls are at least 44px |
| Chrome | Yes | Every browser test, in Chrome 159 |
| Edge, Safari, Firefox, iPhone Safari, Android Chrome | **By hand** | Not tested. The Edge on the test computer is version 92, from 2021, and the test tool can’t run in it. The others aren’t installed |
| No axe issues in light or dark at 390 and 1360px | Yes | “passes accessibility checks” tests for every page |
| Token contrast | Yes | `prototype.spec.ts` the colour tokens have enough contrast |
| Keyboard reaches everything, with focus showing | Yes | `everyPage.spec.ts` the keyboard reaches everything; `prototype.spec.ts` keyboard alone |
| Reduced motion | Yes | `everyPage.spec.ts` with reduced motion nothing moves; `today.spec.ts` a badge is a normal message |
| No button does nothing | Yes | `everyPage.spec.ts` every button does something, on all 37 pages |
| Every link opens a real page | Yes | `everyPage.spec.ts` every link inside the app |
| Charts and the scanner load only when needed | Yes | `eat.spec.ts` reads a barcode from a photo. Charts: separate files in the build, not in `index.html` |
| 500 people and 1,000 entries stay quick | Yes | `prototype.spec.ts` 1,000 entries; `company.spec.ts` 500 rows |
| An error on one page keeps the rest | Yes | `shell.spec.ts` a page that can’t load |
| No console errors | Yes | `shell.spec.ts` every address; `everyPage.spec.ts` every button |
| Screen readers | **By hand** | Names and roles are tested. Listening with VoiceOver and TalkBack is not |

## 12. Installable app
| Requirement | Done | Proof |
|---|---|---|
| Manifest and icons | Yes | `production.spec.ts` the browser accepts the manifest |
| Install card table, and the pop-up on phones | Yes | `install.spec.ts` first six tests; `install.test.ts` |
| Offline: every page, logging, scanner saved | Yes | `production.spec.ts` opens every page |
| Offline label and outside links | Yes | `install.spec.ts` says when it is offline |
| Updates wait for a click and keep data | Yes | `production.spec.ts` a new version; updating in one tab |
| Storage protection, storage used, app badge | Yes | `install.spec.ts` says when the browser won’t protect saved data |
| Import my data, damaged file refused | Yes | `install.spec.ts` exported data imports; `import.test.ts` |
| Installs and opens full screen on a real Android phone and iPhone | **By hand** | Needs HTTPS and two phones |
| Airplane mode, camera and update in the installed app | **By hand** | Same |

`reference/pwa/` was never supplied, so the manifest and icons were made for this project.

## Not rebuilt from `prototype-tests.py`
- The two-browsers-one-database checks. The app has no shared data.
- Opening data saved by the previous prototype. The app has its own storage and its own version steps, tested in `localRepository.test.ts`.
