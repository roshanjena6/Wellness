# Design and motion

The prototype is the approved design. This file gives the values. `reference/screens/` shows the result.

## 1. Tokens
Copy `reference/source/1-tokens.css` to `src/styles/tokens.css` unchanged.

| Role | Light |
|---|---|
| Primary | `#173F35` |
| Secondary | `#2C7965` |
| Accent | `#C4DD8B` |
| Background | `#F5F7F3` |
| Surface | `#FFFFFF` |
| Text | `#26352F` |
| Success, warning, error | `#21845B`, `#D69A31`, `#C64D4D` |

- Use the `-text` versions of success, warning and error for words. The plain ones are too light to read as text.
- Dark mode follows the device through `prefers-color-scheme`. `data-theme="light"` or `"dark"` on the root element overrides it. People choose this under Your account → Appearance.
- Company branding sets only `--brand`, `--on-brand`, `--brand-edge` and `--brand-2`, at runtime. It changes the logo tile, primary buttons and the menu marker, nothing else. Coach and Platform admin always use the WorkWell colours, except on Platform admin's People page, which shows the chosen company's brand.
- `--on-brand` is white or black, whichever has more contrast with the brand colour. `--brand-edge` shows a border when the brand colour has under 3:1 contrast with the surface.

## 2. Typography
Mona Sans variable, self-hosted, with weight and width axes. One family everywhere.

| Use | Size | Weight | Width | Letter spacing |
|---|---|---|---|---|
| Page title | `clamp(2.35rem, 5.2vw, 4.4rem)`, smaller on inner pages: `clamp(2.1rem, 3.6vw, 3.1rem)`, 2.35rem on phones | 640 | 112% | -0.04em |
| Panel title | 1.4rem | 640 | 108% | -0.022em |
| Small title | 1.06rem to 1.24rem | 620 to 640 | 100 to 106% | -0.022em |
| Large figures | 3.5rem (2.3rem small, 2.7rem in KPI cards) | 660 | 118% | -0.05em |
| Body | 1rem, line height 1.55 | 400 | 100% | normal |

Do not use tabular figures: this font's tabular digits look like code.

## 3. Layout
- **Desktop:** left menu 248px, or 88px collapsed. Content sits in a column with a 12-column grid and 14px gaps. Maximum width 1480px.
- **Menu:** sticky, full height, with logo, navigation, and Collapse menu at the bottom. Starts collapsed from 761px to 1079px wide. The choice is remembered.
- **Phone (760px and under):** the menu becomes a floating bar at the bottom with up to 5 items, icon above label. Pages marked "more" in the page list are reached from Your account → More pages. Panels are one column.
- **Panels:** surface colour, 1px border, 22px radius, 26px by 28px padding (22px by 20px on phones), no shadow. One dark green panel per page at most, to anchor the eye.
- **Controls:** 46px high, 12px radius. Buttons at least 44px high.
- Page width never scrolls sideways at 360, 390, 768 or 1024px. Wide tables scroll inside their own box, which is focusable by keyboard.
- Respect safe areas on phones with `viewport-fit=cover` and `env(safe-area-inset-*)`.

## 4. The sky header (signature element)
A rounded header at the top of every page. It never remounts between pages: it changes height and the drawing glides.

- **Heights:** full on Today: 570px, or 560px on phones. Compact on other pages: 226px, or 224px on phones.
- **Colour:** a vertical gradient mixed from `reference/data/sky-palette.json` for the exact time of day.
- **Stars:** 90, fixed positions, faded by daylight. **Hills:** two layers at the bottom, 34% and 62% dark green.
- **Arc:** the employee's wellness day, from day start on the left to day start on the right. Height at fraction `f` of the day is `sin(π f)`.
  - Shift: thick accent band with a pale reflective stripe. Sleep: thick pale band. Bands wrap if they cross day start.
  - Sun or moon sits at the current time, with "Now" above it on Today. It cross-fades between 5:24 and 6:24 am, and 6:06 and 7:06 pm.
  - On Today: white dots for food, accent squares for workouts, labels for shift and sleep, and five hour labels.
  - Compact: the arc shrinks to the right 40%. On phones the compact header hides the arc.
  - Other roles see only a thin arc and the sun or moon. Never show an employee's shift to an admin.
- **Glow** follows the sun or moon. Hills and stars shift slightly with the mouse.
- See `drawSky`, `skyAt`, `starsInit` and `skyTo` in `reference/source/1-app-core.js` for exact geometry. In React, build one `<Sky>` component with SVG paths driven by motion values.
- Give it an `aria-label` that says the shift, sleep and current time in words.

**Top controls inside the sky:** role dropdown, company dropdown, date and time, +6 hours, Demo, notifications bell with unread count, and account initials. On phones: role, Demo icon, bell and account only. The rest move into the Demo sheet.

## 5. Components
| Component | Requirements |
|---|---|
| Dropdown | Custom listbox for role, company, account and chart data. Icon, label, small description, tick on the current item. Arrow keys, Home, End, type to find, Enter or Space to choose, Esc or Tab to close, click outside to close, focus returns to the button. Bottom sheet with a shade on phones |
| Select | Native select in forms, styled with a custom arrow |
| Colour field | Swatch and HEX box side by side, both 46px high. Accepts `#RGB` or `#RRGGBB`, with or without `#`. Turns 3 digits into 6. Shows an error in words. For the main colour, shows the contrast ratio |
| Company logo | Always `object-fit: contain`, on a white tile. Wide logos (ratio over 1.9) fill the menu width with the name below. Others sit in a 48px tile beside the name. Collapsed menu: wide logos become initials. No logo or a broken image: initials on the brand colour |
| Error toaster | See section 6 |
| Success message | Dark green, bottom centre, 4.2 seconds |
| Info note | Small "i" button. Opens a dialog with title, "Works here" and "At launch", from `reference/data/info-notes.json`. Esc and click outside close it. Bottom sheet on phones |
| Pager | "Showing 11 to 20 of 258 entries", Previous, first page, neighbours, last page, Next, with … for gaps. Hidden when one page is enough, and then says "Showing all 8 entries" |
| Tabs and segmented buttons | One sliding highlight. On phones the selected tab scrolls into view |
| Status tag | Active green, Invited amber, Deactivated or Suspended red. Always with a word |
| Switch | 44 by 26px |
| Progress bar and ring | Continue from their last value |
| Medal | Round badge with an icon. Filled when earned, dashed outline when not |
| Exercise figure | Stick figure that moves between two poses from `reference/data/exercise-figures.json`. Order of numbers: head, neck, hip, knee, foot, elbow, hand (x, y each). A 15th number curves the back |
| Recipe picture | Uploaded photo, or a drawn plate generated from the recipe id |
| Icons | `reference/data/icons.json`: one SVG path each on a 24 by 24 grid, 1.8 stroke, round caps |

## 6. Error toaster
- Top right, 18px from the edges, 390px wide. Full width at the top on phones. Above everything else.
- Background `--color-error-solid`, white text, warning icon, bold title, one sentence, close button, and a thin bar showing time left.
- Closes after 9 seconds. Pauses on hover and keyboard focus. Errors marked "stays" have no timer.
- At most 3 at once. The same message again shakes the existing one and restarts its timer.
- Any success, or moving to another page, clears them.
- `role="alert"`. Mark the field `aria-invalid`, focus it, and clear that when the person types.
- **An error never clears what the person typed.**

## 7. Charts (Recharts)
Build wrappers: `LineChartCard`, `AreaChartCard`, `BarChartCard`, `CompareBarsCard`, `DonutCard`, `KpiCard`.
- Each has a title, a one-line description, axis names, a legend when there is more than one series, a tooltip, and View as a table.
- Colours only from `--chart-1`, `--chart-2`, `--chart-3` and `--chart-muted`. The lime series needs a `--chart-edge` outline.
- Previous period is a dashed muted line. Bars have rounded tops. Percent charts run 0 to 100.
- Missing days are gaps, never zero. The tooltip says "Nothing logged".
- States: loading skeleton, empty with a reason, error with Try again.
- Keyboard: focus the chart, arrow keys move between points and announce them, Esc hides the tooltip.

| Use | Chart |
|---|---|
| Trend over time | Line |
| Comparison | Bars |
| Share of a whole | Donut |
| Running total | Area |
| Headline number | KPI card |

## 8. Motion
Import from `motion/react`. Put these in `src/components/motion/presets.ts`. "Spring b, d" means `{ type: "spring", bounce: b, visualDuration: d }`.

| Moment | Animation | Timing | How in React |
|---|---|---|---|
| First load | The sky sweeps from 9 hours earlier to now while the bands draw in | 2.1s, ease `[.22,.8,.2,1]` | `animate()` on motion values |
| Clock moves | Sun or moon travels, colours change | 1.25s, same ease | same |
| Page change | Sky height and arc change shape | 0.75s, same ease | same |
| Page title | Each word rises from behind a mask, `y: 105% → 0` | Spring .12, .7, stagger .055s | variants |
| Page subtitle | Fade, `y: 12 → 0` | 0.6s, delay .22s | variants |
| Panels on page change | Fade, `y: 34 → 0` | Spring .14, .62, stagger .06s, start at .06s | `staggerChildren` |
| Menu and tab highlight | Slides and resizes | Spring .22, .42 | `layoutId` |
| New list item | Fade, `scale: .96 → 1` | Spring .2, .45 | `AnimatePresence` |
| Items changing order | Glide to the new place | Spring .16, .5 | `layout="position"` |
| Removed item | Quick fade | 0.18s | `exit` |
| Numbers | Count from the last value to the new one | 0.9s, ease `[.2,.8,.2,1]` | `useMotionValue`, `animate` |
| Bars and rings | Grow from the last value | Spring .14, .9 | motion values |
| Charts | First view draws from the left or grows from zero. A data change moves from old to new | 1s, then 0.6s | Recharts animation props |
| Below the screen | Numbers, bars and charts wait until visible | once | `useInView` |
| Dropdown | Fade, `scale: .95 → 1`, `y: -8 → 0`. Phones: `y: 60 → 0` | Spring .16, .28 | `AnimatePresence` |
| Form dialog | Fade, `scale: .95 → 1`, `y: 16 → 0`. Phones: `y: 60 → 0` | Spring .16, .28. Out 0.18s | `AnimatePresence` |
| Error toast | In: `x: 60 → 0` and fade. Out: `x: 40` and fade. Repeat: shake `[0,-7,7,-4,0]` | Spring .2, .4. Out 0.2s. Shake 0.35s | `AnimatePresence` |
| Badge earned | Shade fades in, the medal spins from -140° and scales from 0, 18 strips fly out, the text rises, then everything fades | Medal spring .42, .7. Strips 1.25s. Total 2.3s | overlay with `AnimatePresence` |
| Exercise demo | Moves between two poses, 4 half-turns, then stops | 1.05s each, ease in-out | `animate()` with `repeat: 3` |
| Mouse over the sky | Hills move up to 13px, stars 7px the other way | Spring 0, .9 | `useSpring` |
| Button press | `scale: .96` | 0.18s | `whileTap` |
| Theme change | The new colours spread in a circle from the button pressed | 0.75s, ease `[.22,.8,.2,1]` | `animate()` with a view transition. Browsers without one change at once |
| Program card hover | Lifts 3px, and its dots light up one by one | 0.35s | `whileHover` |

**Reduced motion:** wrap the app in `<MotionConfig reducedMotion="user">`, and set custom value animations straight to their end. The badge moment becomes a normal success message. Nothing may depend on an animation finishing.
Remember last values by a stable key (person, role, metric), so numbers continue from where they were instead of restarting at zero.

## 9. Accessibility
WCAG 2.2 AA. Visible focus everywhere, accent-coloured on dark green. Labels on every field and icon button. After a page change, focus moves to the page title. Colour is never the only signal. Run axe on every page in both colour modes.
