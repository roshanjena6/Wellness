/* ---------- screens changed in this release ---------- */
const sample = (t) => `<div class="note">${ico("info")}<p>${t}</p></div>`;
const days = (n) => Array.from({ length: n }, (_, i) => today() - n + 1 + i),
  dLab = (d, n) => {
    const x = new Date(d * DAY);
    return n > 7 ? x.getUTCDate() + "" : D[x.getUTCDay()].slice(0, 3);
  };
function empCharts() {
  const e = E(),
    n = U.er,
    ds = days(n),
    lab = ds.map((d) => dLab(d, n)),
    full = ds.map((d) => dt(d * DAY)),
    u = e.unit == "kJ" ? 4.184 : 1,
    cal = ds.map((d) => {
      const f = e.food.filter((x) => x.d == d);
      return f.length ? sum(f, "cal") * u : null;
    }),
    ex = ds.map((d) => e.work.filter((w) => w.d == d).length),
    t = totals(),
    g = e.target;
  let c = 0;
  const cum = ds.map((d) => (c += e.work.filter((w) => w.d == d).reduce((s, w) => s + (+w.sets || 1), 0))),
    en2 = (v) => num0(v),
    mt = t.p * 4 + t.c * 4 + t.f * 9 || 1,
    mac = [t.p * 4, t.c * 4, t.f * 9].map((v) => (v / mt) * t.cal * u),
    lg = cal.filter((v) => v != null),
    cc = myChs()
      .filter((c) => e.joined.includes(c.id) && chState(c) == "Running")
      .map((c) => {
        const n = daysOf(e, c.count, c.start, c.end).size,
          m = c.type == "goal" ? c.goal : c.end - c.start + 1;
        return [
          c.title,
          Math.min(1, n / m) * 100,
          `${Math.min(n, m)} of ${m} days${c.type == "goal" ? "" : " with activity"}`,
        ];
      });
  return (
    `<div class="row between" style="padding:14px 4px 0"><h2 style="font-size:1.6rem">Your progress</h2>${seg(
      [
        [7, "7 days"],
        [14, "14 days"],
      ],
      n,
      "erange",
    )}</div>` +
    chart({
      id: "cal",
      cls: "s7",
      type: "bar",
      title: "Energy against your target",
      desc: "Total logged each wellness day.",
      xl: n > 7 ? "Day in December" : "Wellness day",
      yl: e.unit,
      labels: lab,
      full,
      series: [{ n: "Logged", c: "var(--chart-2)", v: cal }],
      target: g ? { n: "Target", v: g.cal * u } : null,
      fmt: en2,
      pad: 52,
      nul: "Nothing logged",
      sum: lg.length
        ? `Average ${en2(
            avg(
              lg.map((v) => ({ v })),
              (x) => x.v,
            ),
          )} ${e.unit} on days you logged.`
        : "",
      empty: "Log a meal and it will show here.",
    }) +
    chart({
      id: "mac",
      cls: "s5",
      type: "donut",
      title: "Where today’s energy comes from",
      desc: "Share from each macronutrient.",
      xl: "Macronutrient",
      yl: e.unit,
      labels: ["Protein", "Carbohydrates", "Fat"],
      cols: ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)"],
      series: [{ n: "Energy", v: mac }],
      mid: en2(mac.reduce((a, b) => a + b, 0)),
      midl: e.unit,
      fmt: (v) => en2(v) + " " + e.unit,
      et: "Nothing logged today",
      empty: "Your first meal of this wellness day will show here.",
    }) +
    chart({
      id: "wkt",
      cls: "s5",
      type: "bar",
      title: "Workout activity",
      desc: "Exercises logged each wellness day.",
      xl: n > 7 ? "Day in December" : "Wellness day",
      yl: "Exercises",
      labels: lab,
      full,
      series: [{ n: "Exercises", c: "var(--chart-1)", v: ex }],
      pad: 30,
      sum: `${ex.filter(Boolean).length} days with a workout.`,
      empty: "Log an exercise from Train and it will show here.",
    }) +
    chart({
      id: "cum",
      cls: "s7",
      type: "area",
      title: "Sets completed",
      desc: `Running total over the last ${n} days.`,
      xl: n > 7 ? "Day in December" : "Wellness day",
      yl: "Sets",
      labels: lab,
      full,
      series: [{ n: "Total sets", c: "var(--chart-2)", v: cum }],
      sum: `${c} sets in total.`,
      empty: "Your total builds as you log sets.",
    }) +
    `<section class="${e.widgets.badges ? "s8" : ""}"><h2>Challenge completion</h2>${U.data == "loading" ? '<p class="muted" role="status">Loading</p>' : cc.length ? cc.map(([a, v, s]) => `<div style="margin-top:1.2rem"><div class="row between"><strong>${a}</strong><span class="muted">${s}</span></div>${bar(v, 100, "cc" + a + wk())}</div>`).join("") : "<p>Join a challenge to track it here.</p>"}<p style="margin-top:1.4rem">${btn("View challenges", "go", "challenges")}</p></section>${e.widgets.badges ? `<section class="s4 stack"><h2>Latest badge</h2>${((l) => (l ? `<div class="medal" style="margin:auto">${medal(l, 1)}<h3>${l}</h3></div>` : "<p>Log a workout to earn your first.</p>"))(Object.keys(e.badges).pop())}</section>` : ""}`
  );
}
Object.assign(P, {
  today() {
    const e = E(),
      d = new Date(NOW()),
      h = d.getUTCHours(),
      m = h * 60 + d.getUTCMinutes(),
      a = toMin(e.s),
      b = toMin(e.e),
      on = e.shiftOn && (a < b ? m >= a && m < b : m >= a || m < b),
      w = e.widgets,
      pr = S.programs.find((p) => p.id == e.prog),
      t = totals(),
      pl = place(),
      done = new Set(e.work.filter((x) => x.d > today() - 7).map((x) => x.d)).size;
    head(
      `${on ? "You’re on shift" : h < 5 ? "Quiet hours" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"}, ${esc(e.name)}`,
      `Your day began at ${hs(e.start)} on ${D[new Date(today() * DAY).getUTCDay()]}. Everything until ${hs(e.start)} next counts towards it.`,
    );
    return `<section class="s7"><div class="row between"><h2>Energy</h2><div class="row">${btn(e.unit == "Cal" ? "Show kJ" : "Show Cal", "unit", "", "txt")}${btn("Log food", "tab", "log", "pri")}</div></div><div style="height:1.2rem"></div>${macros()}</section>
 <section class="s5 deep stack"><h2>${pr ? esc(pr.title) : "No program yet"}</h2>${pr ? `<p style="margin-top:1.4rem"><span class="fig">${cnt(done, "sd" + wk())}</span></p><p class="muted">${done == 1 ? "session" : "sessions"} in the last seven days. Goal: ${pr.days}.${e.paused ? " Paused." : ""}</p>${bar(done, pr.days, "sdb" + wk())}` : '<p class="muted">Pick one that fits around your roster.</p>'}<div class="push">${btn(pr ? "Open workout" : "Choose a program", "go", "train", "hv")}</div></section>
 <section class="${w.challenge ? "s7" : ""}"><h2>Logged so far</h2>${
   t.l.length
     ? `<ul class="list">${t.l
         .slice()
         .sort((x, y) => y.t - x.t)
         .slice(0, 4)
         .map(
           (f) =>
             `<li class="row between" data-k="t${f.id}"><span><strong>${esc(f.name)}</strong><br><span class="muted small">${f.meal}, ${hm(f.t)}</span></span><span>${en(f.cal * f.q)}</span></li>`,
         )
         .join("")}</ul>`
     : "<p>Nothing yet. Your first meal of the day will show here.</p>"
 }</section>
 ${w.challenge ? `<section class="s5 stack"><h2>${esc(mainCh()?.title || "Challenges")}</h2>${mainCh() && e.joined.includes(mainCh().id) ? `<p style="margin-top:1rem"><span class="fig">${cnt(points(), "pt" + wk())}</span></p><p class="muted">points${pl ? `, and place ${pl} of ${board().length}` : ""}. Ends ${dt(mainCh().end * DAY).replace(/^\w+ /, "")}.</p>` : `<p>${mainCh() ? "You haven’t joined yet." : "No challenges are running."}</p>`}</section>` : ""}
 ${empCharts()}${
   w.recommend
     ? `<div class="tiles">${S.programs
         .filter((p) => p.live && p.id != e.prog)
         .slice(0, 3)
         .map(tile)
         .join("")}</div>`
     : ""
 }`;
  },
  reports() {
    const c = C(),
      n = U.mr,
      q = query(["eng", c.id, n, c.min, endMonth(), liveKey(c)].join(), () => API.engagement(c.id, n)),
      d = q.data,
      st = q.st == "ok" ? (d.months.some(Boolean) ? "ok" : "empty") : q.st,
      ms = d?.months || [],
      pv = d?.previous,
      lab = ms.map((_, i) => mName(d.from + i)),
      full = ms.map((_, i) => mName(d.from + i, 1) + (d.from + i == endMonth() ? " to date" : "")),
      pc =
        (k, b = "people") =>
        (x) =>
          (x[k] / x[b]) * 100,
      ser = (l, f) => (l || []).map((x) => (x ? f(x) : null)),
      dep = (d?.departments || []).filter((x) => !x.suppressed),
      last = ms[ms.length - 1],
      plast = pv?.[pv.length - 1],
      Q0 = { st },
      o = st == "ok",
      per = o ? `${mName(d.from, 1)} to ${mName(d.to, 1)}` : "";
    head("Reports", "Grouped results only. You can’t see anyone’s food, workouts or health details.");
    const A0 = (t, k, f, unit) =>
      kpi(
        t,
        o ? avg(ms, f) : null,
        unit,
        k,
        o ? delta(avg(ms, f), pv ? avg(pv, f) : null, n, unit == "%") : "",
        Q0,
      );
    return (
      `<div class="row between">${sample(`<strong>Sample figures plus people added here.</strong> ${per ? per + ", in " + c.tz + " time. The current month is to date." : "Dates appear once the figures load."}`)}<div class="row">${inf("reports")}${seg(
        [
          [3, "3 months"],
          [6, "6 months"],
          [12, "12 months"],
        ],
        n,
        "mrange",
      )}</div></div>
 <div class="kpis">${kpi("Activation rate", o ? pc("activated")(last) : null, "%", "ac", o ? delta(pc("activated")(last), plast ? pc("activated")(plast) : null, n, 1) : "", Q0)}${A0("Active people a month", "am", (x) => x.active, "")}${A0("Workout participation", "wp", pc("workout"), "%")}${A0("Challenge participation", "cp", pc("challenge"), "%")}</div>` +
      chart({
        st,
        id: "act",
        cls: "s7",
        type: "line",
        title: "Active people",
        desc: "People who used WorkWell at least once in the month.",
        xl: "Month",
        yl: "People",
        labels: lab,
        full,
        series: [{ n: "This period", c: "var(--chart-2)", v: ser(ms, (x) => x.active) }].concat(
          pv
            ? [{ n: `Previous ${n} months`, c: "var(--chart-muted)", dash: 1, v: ser(pv, (x) => x.active) }]
            : [],
        ),
        empty: "Reports appear once your people start using WorkWell.",
      }) +
      chart({
        st,
        id: "don",
        cls: "s5",
        type: "donut",
        title: "Account activation",
        desc: "Of everyone invited, at the end of the period.",
        xl: "Status",
        yl: "People",
        labels: ["Activated", "Not yet activated"],
        cols: ["var(--chart-2)", "var(--chart-3)"],
        series: [{ n: "People", v: o ? [last.activated, last.people - last.activated] : [] }],
        mid: o ? num0(last.people) : "",
        midl: "people",
      }) +
      chart({
        st,
        id: "wrk",
        cls: "s6",
        type: "bar",
        title: "Monthly workout participation",
        desc: "Share of people who logged at least one workout.",
        xl: "Month",
        yl: "Share of people",
        labels: lab,
        full,
        series: [{ n: "Took part", c: "var(--chart-1)", v: ser(ms, pc("workout")) }],
        fmt: pct,
        max: 100,
        pad: 48,
      }) +
      chart({
        st,
        id: "cha",
        cls: "s6",
        type: "line",
        title: "Challenge participation",
        desc: "Share of people who joined a challenge.",
        xl: "Month",
        yl: "Share of people",
        labels: lab,
        full,
        series: [{ n: "This period", c: "var(--chart-1)", v: ser(ms, pc("challenge")) }].concat(
          pv
            ? [{ n: `Previous ${n} months`, c: "var(--chart-muted)", dash: 1, v: ser(pv, pc("challenge")) }]
            : [],
        ),
        fmt: pct,
        max: 100,
        pad: 48,
      }) +
      chart({
        st,
        id: "cmd",
        type: "line",
        title: "Community and documents",
        desc: "Share of people who took part in the community or opened a document.",
        xl: "Month",
        yl: "Share of people",
        labels: lab,
        full,
        series: [
          { n: "Community", c: "var(--chart-1)", v: ser(ms, pc("community")) },
          { n: "Documents", c: "var(--chart-2)", v: ser(ms, pc("docs")) },
        ],
        fmt: pct,
        max: 100,
        pad: 48,
      }) +
      chart({
        st,
        id: "dep",
        type: "hbar",
        h: Math.max(1, dep.length) * 96,
        title: "Engagement by department",
        desc: o
          ? `${full[full.length - 1]}. ${d.departments.length - dep.length ? `${d.departments.length - dep.length} ${d.departments.length - dep.length == 1 ? "department is" : "departments are"} hidden for having fewer than ${c.min} people.` : "Every department is large enough to show."}`
          : "Latest month.",
        xl: "Department",
        yl: "Share",
        labels: dep.map((x) => x.name),
        series: [
          { n: "Active", c: "var(--chart-1)", v: dep.map(pc("active")) },
          { n: "Did a workout", c: "var(--chart-2)", v: dep.map(pc("workout")) },
          { n: "In a challenge", c: "var(--chart-3)", v: dep.map(pc("challenge")) },
        ],
        fmt: pct,
        max: 100,
        empty: "Departments appear once they’re large enough to report on.",
      }) +
      `<section><div class="row between"><h2>Smallest group shown</h2>${btn("Export report as CSV", "rexp")}</div><div class="row" style="gap:1.4rem"><label style="width:190px"><span class="vh">Smallest group</span><select id="min">${opt(
        [5, 10, 15, 20, 25].map((x) => [x, x + " people"]),
        c.min,
      )}</select></label><p class="muted" style="flex:1 1 300px">A department smaller than this in any month shown is hidden, and left out of every total so its results can’t be worked out.</p></div></section>`
    );
  },
  xrep() {
    const n = U.mr,
      q = query(
        ["plat", n, S.companies.length, S.companies.map((c) => c.min + liveKey(c)).join(), endMonth()].join(),
        () => API.overview(n),
      ),
      d = q.data,
      st = q.st,
      o = st == "ok",
      ms = d?.months || [],
      pv = d?.previous,
      L = ms[ms.length - 1],
      P0 = pv?.[pv.length - 1],
      lab = ms.map((x) => mName(x.month)),
      full = ms.map((x) => mName(x.month, 1) + (x.month == endMonth() ? " to date" : "")),
      v = (k) => ms.map((x) => x[k]),
      Q0 = { st },
      cs = (d?.companies || []).filter((x) => !x.none),
      pc = (k) => cs.map((x) => (x[k] / x.people) * 100);
    head("Overview", "Totals across every company. No individual records.");
    return (
      `<div class="row between">${sample(`<strong>Sample data.</strong> ${o ? `${mName(d.from, 1)} to ${mName(d.to, 1)}. The current month is to date.` : "Dates appear once the figures load."}`)}<div class="row">${inf("reports")}${seg(
        [
          [3, "3 months"],
          [6, "6 months"],
          [12, "12 months"],
        ],
        n,
        "mrange",
      )}</div></div>
 <div class="kpis">${kpi("Companies", o ? L.companies : null, "", "xc", o ? `<span class="muted">${ms.reduce((s, x) => s + x.added, 0)} joined in this period</span>` : "", Q0)}${kpi("Total employees", o ? L.employees : null, "", "xe", o ? delta(L.employees, P0?.employees, n) : "", Q0)}${kpi("Monthly active users", o ? L.mau : null, "", "xm", o ? delta(L.mau, P0?.mau, n) : "", Q0)}${kpi("Active rate", o && L.base ? (L.mau / L.base) * 100 : null, "%", "xr", o ? delta((L.mau / L.base) * 100, P0?.base ? (P0.mau / P0.base) * 100 : null, n, 1) : "", Q0)}</div>` +
      chart({
        st,
        id: "xmau",
        cls: "s7",
        type: "line",
        title: "Monthly active users",
        desc: "People in reportable groups who used WorkWell in the month.",
        xl: "Month",
        yl: "People",
        labels: lab,
        full,
        series: [{ n: "This period", c: "var(--chart-2)", v: v("mau") }].concat(
          pv
            ? [{ n: `Previous ${n} months`, c: "var(--chart-muted)", dash: 1, v: pv.map((x) => x.mau) }]
            : [],
        ),
      }) +
      chart({
        st,
        id: "xon",
        cls: "s5",
        type: "bar",
        title: "Companies onboarded",
        desc: "New companies each month.",
        xl: "Month",
        yl: "Companies",
        labels: lab,
        full,
        series: [{ n: "New companies", c: "var(--chart-1)", v: v("added") }],
        pad: 30,
        et: "No new companies",
        empty: "None joined in the dates you’ve chosen.",
      }) +
      chart({
        st,
        id: "xemp",
        cls: "s6",
        type: "area",
        title: "Total employees",
        desc: "Everyone with an account, at month end.",
        xl: "Month",
        yl: "People",
        labels: lab,
        full,
        series: [{ n: "Employees", c: "var(--chart-1)", v: v("employees") }],
      }) +
      chart({
        st,
        id: "xco",
        cls: "s6",
        type: "area",
        title: "Company growth",
        desc: "Total companies on WorkWell.",
        xl: "Month",
        yl: "Companies",
        labels: lab,
        full,
        series: [{ n: "Companies", c: "var(--chart-2)", v: v("companies") }],
        pad: 30,
      }) +
      chart({
        st,
        id: "xeng",
        type: "hbar",
        h: Math.max(1, cs.length) * 96,
        title: "Engagement by company",
        desc: `${o ? full[full.length - 1] : "Latest month"}. Small groups are left out.${
          d && d.companies.length > cs.length
            ? ` No activity yet at ${esc(
                d.companies
                  .filter((x) => x.none)
                  .map((x) => x.name)
                  .join(", "),
              )}.`
            : ""
        }`,
        xl: "Company",
        yl: "Share",
        labels: cs.map((x) => x.name),
        series: [
          { n: "Active", c: "var(--chart-1)", v: pc("active") },
          { n: "Did a workout", c: "var(--chart-2)", v: pc("workout") },
          { n: "In a challenge", c: "var(--chart-3)", v: pc("challenge") },
        ],
        fmt: pct,
        max: 100,
      })
    );
  },
  brand() {
    const c = C(),
      g = U.logo === undefined ? c.logo : U.logo;
    head("Branding", "Changes apply to your company only.");
    return `<section class="s8"><h2>Company identity ${inf("tenants")}</h2><div class="frow"><div class="lb"><label for="bn">Display name</label></div><div class="ct"><input id="bn" value="${esc(U.bn ?? c.name)}" maxlength="40"></div></div><div class="frow"><div class="lb"><label for="blogo">Logo</label><small>PNG, JPG, WebP or SVG, up to 300 KB</small></div><div class="ct"><input type="file" id="blogo" accept="image/png,image/jpeg,image/webp,image/svg+xml"><span class="er" id="blogo_e">Any shape works. It’s never stretched or cropped.</span><div class="row">${btn("Try a wide logo", "logo", "wide")}${btn("Try a tall logo", "logo", "tall")}${g ? btn("Remove logo", "nologo", "", "txt") : ""}</div></div></div>${colourRow("Main colour", "Logo tile and main buttons", "bc", U.bc ?? c.color)}${colourRow("Highlight colour", "Marks the current page in the menu", "bc2", U.bc2 ?? (c.color2 || "#C4DD8B"))}<p style="margin-top:1.2rem">${btn("Save branding", "bsave", "", "pri")}</p></section>
 <section class="s4"><h2>Preview</h2><div id="bprev">${brandPrev()}</div></section>`;
  },
  comps() {
    head("Companies", "Each keeps its own people, documents, branding and reports.");
    return `<div class="tiles">${S.companies.map((c) => `<div class="tile" data-k="co${c.id}" style="--brand:${c.color};--on-brand:${onCol(c.color)}">${org(c, c.name)}<p class="muted" style="margin:0 0 .8rem">${c.tz} time. Joined ${mName(c.since, 1)}.</p><div>${status(c.on ? "Active" : "Suspended")}</div>${U.edit == c.id ? `<div class="box">${fld("Name", "en", c.name, 'maxlength="40"')}<label style="margin:.7rem 0">Time zone<select id="etz">${opt(Object.keys(TZ), c.tz)}</select></label>${btn("Save company", "csave2", c.id, "pri")}</div>` : ""}<div class="push row">${btn(U.edit == c.id ? "Close" : "Edit", "edit", c.id, "", `aria-label="${U.edit == c.id ? "Close" : "Edit"} ${esc(c.name)}"`)}${btn(c.on ? "Suspend" : "Reactivate", "csus", c.id, "", `aria-label="${c.on ? "Suspend" : "Reactivate"} ${esc(c.name)}"`)}</div></div>`).join("")}</div><section><h2>Add a company ${inf("tenants")}</h2><div class="frow"><div class="lb"><label for="cn">Name</label></div><div class="ct"><input id="cn" maxlength="40"></div></div><div class="frow"><div class="lb"><label for="ct">Time zone</label></div><div class="ct"><select id="ct" style="margin:0">${opt(["Adelaide", "Brisbane", "Darwin", "Hobart", "Melbourne", "Perth", "Sydney"], "Sydney")}</select></div></div>${colourRow("Main colour", "They can change this later", "cc", "#2C7965")}<p style="margin-top:1.2rem">${btn("Add company", "cadd", "", "pri")}</p></section>`;
  },
});
/* ---------- colour field ---------- */
const hint = (v, id) => {
  const h = normHex(v);
  if (!h) return "Enter a HEX colour, such as #2C7965";
  if (id == "bc2") return "Used as a marker only, never behind text";
  const r = ratio(h, onCol(h));
  return `${onCol(h) == "#FFFFFF" ? "White" : "Black"} text on this colour has ${r.toFixed(1)}:1 contrast`;
};
const colourRow = (l, h, id, v) =>
  `<div class="frow"><div class="lb"><label for="${id}">${l}</label><small>${h}</small></div><div class="ct"><div class="cf"><input type="color" id="${id}_s" data-hex="${id}" value="${(normHex(v) || "#173F35").toLowerCase()}" aria-label="${l}, colour picker"><input class="hex" id="${id}" data-swatch="${id}_s" value="${esc(v)}" maxlength="7" spellcheck="false" autocomplete="off" aria-describedby="${id}_e" aria-invalid="${!normHex(v)}"></div><span class="er ${normHex(v) ? "" : "on"}" id="${id}_e">${hint(v, id)}</span></div></div>`;
function brandPrev() {
  const c = C(),
    col = normHex(U.bc ?? c.color) || c.color,
    c2 = normHex(U.bc2 ?? c.color2 ?? "#C4DD8B") || "#C4DD8B",
    g = U.logo === undefined ? c.logo : U.logo;
  return `<div class="prev" style="--brand:${col};--on-brand:${onCol(col)};--brand-2:${c2};flex-direction:column;align-items:flex-start">${org({ logo: g }, U.bn ?? c.name)}<div style="display:flex;align-items:center;gap:12px;background:var(--color-surface);border:1px solid var(--color-border);border-radius:13px;height:46px;width:210px;font-weight:640;overflow:hidden"><span style="width:5px;height:22px;border-radius:0 3px 3px 0;background:var(--brand-2);box-shadow:0 0 0 1px var(--chart-edge)"></span>${ico("people")}People</div><span style="display:inline-grid;place-items:center;min-height:44px;padding:0 18px;border-radius:12px;background:var(--brand);color:var(--on-brand);font-weight:580">Log food</span></div><p class="small muted" style="margin-top:1rem">Success, warning and error colours stay the same for every company, so their meaning never changes.</p>`;
}
document.addEventListener("input", (e) => {
  const t = e.target,
    id = t.dataset?.hex || (t.dataset?.swatch ? t.id : "");
  if (id) {
    const h = $("#" + id),
      s = $("#" + id + "_s"),
      er = $("#" + id + "_e");
    if (t == s) h.value = s.value.toUpperCase();
    const v = normHex(h.value);
    if (v) s.value = v.toLowerCase();
    h.setAttribute("aria-invalid", !v);
    er.textContent = hint(h.value, id);
    er.classList.toggle("on", !v);
    if (id == "bc" || id == "bc2") U[id] = h.value;
  } else if (t.id == "bn") U.bn = t.value;
  else return;
  if ($("#bprev")) $("#bprev").innerHTML = brandPrev();
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.dataset?.swatch) {
    const v = normHex(t.value);
    if (v) t.value = v;
    return;
  }
  if (t.id != "blogo" || !allowed("logo")) return;
  const f = t.files[0],
    er = (m) => {
      fail(m, "Logo not added");
      $("#blogo_e").textContent = m;
      $("#blogo_e").classList.add("on");
    };
  if (!f) return;
  if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(f.type)) return er("Choose a PNG, JPG, WebP or SVG file");
  if (f.size > 3e5) return er("That file is over 300 KB. Choose a smaller one.");
  const r = new FileReader();
  r.onload = () => takeLogo(r.result, er);
  r.readAsDataURL(f);
});
function takeLogo(src, er) {
  const i = new Image();
  i.onload = () => {
    const w = i.naturalWidth || 1,
      h = i.naturalHeight || 1;
    if (src.length > 6e4 && !src.startsWith("data:image/svg")) {
      const k = document.createElement("canvas"),
        s = Math.min(1, 360 / Math.max(w, h));
      k.width = w * s;
      k.height = h * s;
      k.getContext("2d").drawImage(i, 0, 0, k.width, k.height);
      src = k.toDataURL("image/webp", 0.86);
    }
    U.logo = { src, r: w / h };
    render();
  };
  i.onerror = () => er("That image couldn’t be read. Try another file.");
  i.src = src;
}
const LOGOS = {
  wide: '<svg xmlns="http://www.w3.org/2000/svg" width="420" height="90" viewBox="0 0 420 90"><path d="M8 78L42 12l34 66zM42 78l22-40 22 40z" fill="#2C7965"/><text x="104" y="62" font-family="Arial" font-size="46" font-weight="700" fill="#173F35">Sample Co</text></svg>',
  tall: '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="150" viewBox="0 0 80 150"><path d="M40 6l32 60H8zM40 50l32 60H8z" fill="#2C7965"/><path d="M34 110h12v34H34z" fill="#173F35"/></svg>',
};
const okName = (v, id) => v || (fail("Enter a name"), $(id).focus(), 0);
Object.assign(A, {
  demo() {
    U.demo = U.demo ? 0 : 1;
    dp();
    if (U.demo) $("#dd-acct").focus();
    else $("#dbtn").focus();
    return 2;
  },
  side() {
    side = document.documentElement.dataset.side == "min" ? "full" : "min";
    try {
      localStorage.setItem("workwell-side", side);
    } catch (e) {}
    setSide();
    delete pills.nav;
  },
  retry() {
    U.data = "ok";
    Object.keys(Q).forEach((k) => delete Q[k]);
  },
  mrange(n) {
    U.mr = +n;
  },
  erange(n) {
    U.er = +n;
  },
  logo(k) {
    takeLogo("data:image/svg+xml;utf8," + encodeURIComponent(LOGOS[k]), fail);
    return 2;
  },
  nologo() {
    U.logo = null;
  },
  bsave() {
    const n = val("bn"),
      a = normHex(val("bc")),
      b = normHex(val("bc2"));
    if (!okName(n, "#bn")) return 2;
    if (!a || !b) {
      $(a ? "#bc2" : "#bc").focus();
      fail("Enter a valid HEX colour, such as #2C7965", "Branding not saved");
      return 2;
    }
    const c = C();
    c.name = n;
    c.color = a;
    c.color2 = b;
    if (U.logo !== undefined) c.logo = U.logo;
    U.logo = U.bc = U.bc2 = U.bn = undefined;
    log("Updated branding");
    toast("Branding saved");
  },
  cadd() {
    const n = val("cn"),
      h = normHex(val("cc"));
    if (!okName(n, "#cn")) return 2;
    if (!h) {
      $("#cc").focus();
      fail("Enter a valid HEX colour, such as #2C7965", "Company not added");
      return 2;
    }
    if (S.companies.some((c) => c.name.toLowerCase() == n.toLowerCase())) {
      fail("A company with that name already exists", "Company not added");
      return 2;
    }
    const id = uid();
    S.companies.push({
      id,
      name: n,
      color: h,
      color2: "#C4DD8B",
      since: endMonth(),
      tz: val("ct"),
      on: true,
      min: 10,
      depts: [],
    });
    S.people[id] = [];
    S.audit.unshift({ t: NOW(), cid: id, who: "Platform admin", what: "Created company" });
    toast(n + " added");
  },
});
const _go = A.go;
A.go = (i) => {
  U.logo = U.bc = U.bc2 = U.bn = undefined;
  return _go(i);
};
const _ck = A.clock;
A.clock = (i) => _ck(parseInt(i));
