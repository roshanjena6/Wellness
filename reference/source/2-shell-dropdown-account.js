/* ---------- icons ---------- */
const IC = {
  today:
    "M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7",
  train: "M7 7v10M17 7v10M4 9.5v5M20 9.5v5M7 12h10",
  eat: "M7 4v6a2 2 0 0 0 4 0V4M9 12v8M16 4c-2 2-2 7 0 9v7",
  challenges: "M8 4h8v5a4 4 0 0 1-8 0zM8 5H5c0 3 1 5 3 5M16 5h3c0 3-1 5-3 5M12 13v4M8.5 20h7",
  community: "M5 5h14v10h-8l-4 4v-4H5z",
  docs: "M7 3.5h7l4 4V20H7zM14 3.5v4h4M10 12h5M10 15.5h5",
  you: "M12 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7M5 20c.6-4 3.4-6 7-6s6.400 2 7 6",
  people:
    "M9 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6M3.500 19c.4-3.400 2.600-5 5.500-5s5.100 1.600 5.500 5M16 5.500a3 3 0 0 1 0 5.500M17.500 14.300c1.800.700 2.800 2.200 3 4.700",
  reports: "M4 20h16M7 16v-5M12 16V6M17 16V9",
  brand:
    "M12 4a8 8 0 1 0 0 16c1.500 0 2-1 1.500-2-.7-1.500.3-3 2-3H18c1.300 0 2-1 2-2.500C20 8 16.500 4 12 4M8 12h.01M10 8h.01M14.500 8h.01",
  audit: "M12 7v5l3 2M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16",
  crec: "M6 11h12a6 6 0 0 1-12 0M5 20h14M9 8c0-2 1.500-2 1.500-4M13.500 8c0-2 1.500-2 1.500-4",
  comps: "M5 20V5h8v15M13 10h6v10M3 20h18M8 9h2M8 13h2M8 17h2M16 14h.01M16 17h.01",
  shield: "M12 3.500l7 3v5c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9v-5zM9 12l2 2 4-4",
  clip: "M8 5H6v15h12V5h-2M9 3.500h6v3H9zM9 11h6M9 15h4",
  chev: "M6 9l6 6 6-6",
  tick: "M5 12.500l4.500 4.500L19 7.500",
  fold: "M14 6l-6 6 6 6M19 5v14",
  sliders: "M4 8h9M17 8h3M15 6v4M4 16h3M11 16h9M9 14v4",
  info: "M12 11v5M12 8h.01M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16",
};
Object.assign(IC, {
  alert: "M12 4l9 16H3zM12 10v4.500M12 17.300h.01",
  x: "M6 6l12 12M18 6L6 18",
  find: "M11 4.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13M16 16l4.500 4.500",
  list: "M4 6h16M4 12h16M4 18h16",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  cal: "M4 6h16v14H4zM4 10.500h16M8 3.500v4M16 3.500v4",
  rep: "M5 12a7 7 0 0 1 12-5l2 2M19 5v4h-4M19 12a7 7 0 0 1-12 5l-2-2M5 19v-4h4",
  cdocs: IC.docs,
  caudit: IC.audit,
  cprog: IC.train,
  xrep: IC.reports,
  mod: IC.community,
});
const ico = (n, c = "") =>
  `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n] || IC.info}"/></svg>`;
const status = (s) =>
  `<span class="st ${s == "Active" ? "ok" : s == "Invited" ? "warn" : "bad"}">${s}</span>`;
/* ---------- tenant branding ---------- */
const normHex = (s) => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((s || "").trim());
  return m ? "#" + (m[1].length == 3 ? [...m[1]].map((x) => x + x).join("") : m[1]).toUpperCase() : null;
};
const lum = (c) =>
    [1, 3, 5]
      .map((i) => {
        const v = parseInt(c.substr(i, 2), 16) / 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      })
      .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0),
  ratio = (a, b) => {
    const x = lum(a),
      y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
const onCol = (c) => (ratio(c, "#FFFFFF") >= ratio(c, "#000000") ? "#FFFFFF" : "#000000");
function theme() {
  const c = S.role == "super" || S.role == "coach" ? { color: "#173F35" } : C(),
    r = document.documentElement,
    s = r.style,
    sf = getComputedStyle(r).getPropertyValue("--color-surface").trim();
  s.setProperty("--brand", c.color);
  s.setProperty("--on-brand", onCol(c.color));
  s.setProperty("--brand-2", c.color2 || "#C4DD8B");
  s.setProperty(
    "--brand-edge",
    ratio(c.color, normHex(sf) || "#FFFFFF") < 3 ? "var(--color-border-strong)" : "transparent",
  );
}
const initials = (n) =>
  n
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toUpperCase();
function org(c, name, min) {
  const g = c.logo,
    wide = g && g.r > 1.9;
  return `<div class="org ${wide && !min ? "wide" : ""}">${g && !(wide && min) ? `<span class="plate"><img src="${esc(g.src)}" alt="" data-in="${esc(initials(name))}"></span>` : `<span class="mark" aria-hidden="true">${esc(initials(name))}</span>`}<b>${esc(name)}</b></div>`;
}
document.addEventListener(
  "error",
  (e) => {
    const p = e.target.closest && e.target.closest(".plate");
    if (p) p.outerHTML = `<span class="mark" aria-hidden="true">${esc(e.target.dataset.in)}</span>`;
  },
  true,
);
/* ---------- custom dropdown (listbox pattern) ---------- */
const RI = { employee: "you", company: "comps", coach: "clip", super: "shield" },
  RD = {
    employee: "Your own wellness",
    company: "People, reports and branding",
    coach: "Programs and recipes",
    super: "Every company",
  };
const DATA = {
  ok: ["Loads normally", ""],
  loading: ["Still loading", "Shows chart loading states"],
  empty: ["No data yet", "Shows empty states"],
  error: ["Request fails", "Shows error states"],
};
const DD = {
  role: {
    t: "Switch role",
    val: () => S.role,
    opts: () => myRoles().map((r) => [r, ROLES[r][0], RD[r], RI[r]]),
    set(v) {
      if (!myRoles().includes(v)) return fail("That role isn’t assigned to you", "Not allowed");
      S.role = v;
      U.page = "";
      U.open = "";
      U.rows = null;
      U.edit = null;
      U.logo = undefined;
      session();
    },
  },
  comp: {
    t: "Company",
    val: () => S.cid,
    opts: () => myComps().map((c) => [c.id, c.name, c.on ? c.tz + " time" : "Suspended", "comps"]),
    set(v) {
      if (!myComps().some((c) => c.id == v)) return;
      S.cid = v;
      U.open = "";
      U.rows = null;
      U.csv = "";
      U.logo = undefined;
    },
  },
  acct: {
    t: "Switch demo account",
    val: () => S.auth?.id,
    opts: () =>
      demoAccounts().map(({ p, c }) => [
        p.id,
        p.first + " " + p.last,
        p.all ? "All four roles" : p.roles.map((r) => ROLES[r][0]).join(", "),
        "you",
      ]),
    set(v) {
      signIn(v);
    },
  },
  data: {
    t: "Chart data",
    val: () => U.data,
    opts: () => Object.entries(DATA).map(([k, a]) => [k, a[0], a[1], "reports"]),
    set(v) {
      U.data = v;
    },
  },
};
const ddb = (id, l) => {
  const d = DD[id],
    o = d.opts().find((x) => x[0] == d.val()) || ["", "None", "", "info"];
  return `<button class="dd" id="dd-${id}" data-dd="${id}" aria-haspopup="listbox" aria-expanded="false" aria-label="${l}: ${esc(o[1])}">${ico(o[3])}<span>${esc(o[1])}</span>${ico("chev", "chev")}</button>`;
};
let dd = null;
function ddOpen(id) {
  ddClose();
  const t = $("#dd-" + id),
    d = DD[id],
    o = d.opts();
  let i = Math.max(
    0,
    o.findIndex((x) => x[0] == d.val()),
  );
  const p = $("#pop");
  p.innerHTML = `<h3 id="poph">${d.t}</h3><div role="listbox" tabindex="-1" aria-labelledby="poph" id="lb">${o.map((x, k) => `<div class="op" role="option" id="op${k}" data-k="${k}" aria-selected="${x[0] == d.val()}">${ico(x[3])}<span>${esc(x[1])}${x[2] ? `<small>${esc(x[2])}</small>` : ""}</span>${ico("tick", "tick")}</div>`).join("")}</div>`;
  const r = t.getBoundingClientRect();
  p.style.top = Math.min(r.bottom + 8, Math.max(8, innerHeight - p.offsetHeight - 8)) + "px";
  p.style.left = cl(r.right - p.offsetWidth, 8, innerWidth - p.offsetWidth - 8) + "px";
  t.setAttribute("aria-expanded", "true");
  $(".shade").classList.add("on");
  dd = {
    id,
    o,
    i,
    act(n) {
      this.i = (n + o.length) % o.length;
      p.querySelectorAll(".op").forEach((e, k) => e.classList.toggle("act", k == this.i));
      $("#lb").setAttribute("aria-activedescendant", "op" + this.i);
      $("#op" + this.i).scrollIntoView({ block: "nearest" });
    },
    pick(n) {
      const v = o[n][0],
        same = v == d.val();
      ddClose();
      if (!same) {
        d.set(v);
        render();
      }
      $("#dd-" + id)?.focus({ preventScroll: true });
    },
  };
  dd.act(i);
  $("#lb").focus({ preventScroll: true });
  an(
    p,
    innerWidth > 760 ? { opacity: [0, 1], scale: [0.95, 1], y: [-8, 0] } : { opacity: [0, 1], y: [60, 0] },
    spr(0.16, 0.28),
  );
}
function ddClose(back) {
  if (!dd) return;
  const id = dd.id;
  dd = null;
  $("#pop").innerHTML = "";
  $(".shade").classList.remove("on");
  const t = $("#dd-" + id);
  t?.setAttribute("aria-expanded", "false");
  if (back) t?.focus({ preventScroll: true });
}
let ta = "",
  tat = 0;
document.addEventListener("keydown", (e) => {
  const b = e.target.closest?.("[data-dd]");
  if (b && !dd && (e.key == "ArrowDown" || e.key == "ArrowUp")) {
    e.preventDefault();
    return ddOpen(b.dataset.dd);
  }
  if (!dd) {
    if (e.key == "Escape" && U.demo) {
      U.demo = 0;
      render();
      $("#dbtn")?.focus();
    }
    return;
  }
  const k = e.key;
  if (k == "Tab") return ddClose(true);
  if (k == "ArrowDown") dd.act(dd.i + 1);
  else if (k == "ArrowUp") dd.act(dd.i - 1);
  else if (k == "Home") dd.act(0);
  else if (k == "End") dd.act(dd.o.length - 1);
  else if (k == "Enter" || k == " ") dd.pick(dd.i);
  else if (k == "Escape") ddClose(true);
  else if (k.length == 1) {
    ta = e.timeStamp - tat > 700 ? k : ta + k;
    tat = e.timeStamp;
    const n = dd.o.findIndex((x) => x[1].toLowerCase().startsWith(ta.toLowerCase()));
    if (n >= 0) dd.act(n);
  } else return;
  e.preventDefault();
});
document.addEventListener("pointerdown", (e) => {
  if (dd && !e.target.closest("#pop") && !e.target.closest(`[data-dd="${dd.id}"]`)) ddClose();
  else if (U.demo && !e.target.closest("#dp,#pop,.shade,.demo")) {
    U.demo = 0;
    dp();
  }
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-dd]"),
    o = e.target.closest(".op");
  if (b) dd?.id == b.dataset.dd ? ddClose(true) : ddOpen(b.dataset.dd);
  else if (o && dd) dd.pick(+o.dataset.k);
});
document.addEventListener("pointermove", (e) => {
  const o = e.target.closest?.(".op");
  if (o && dd && +o.dataset.k != dd.i) dd.act(+o.dataset.k);
});
function dp() {
  const inn = !!S.auth,
    cc = inn && (S.role == "employee" || S.role == "company" || U.page == "speople");
  $("#dbtn")?.setAttribute("aria-expanded", !!U.demo);
  $("#dp").innerHTML = U.demo
    ? `<div class="row between" style="margin-bottom:14px"><h2 style="font-size:1.15rem">Demo controls</h2>${btn("Close", "demo", "", "txt")}</div>${inn ? `<div class="f">Signed in as${ddb("acct", "Signed in as")}</div>` : ""}${cc ? `<div class="f co">Company${ddb("comp", "Company")}</div>` : ""}${inn ? `<div class="f">Chart data${ddb("data", "Chart data")}</div><label class="chk" style="padding:.2rem 0 .7rem"><input type="checkbox" id="real" ${S.real ? "checked" : ""}>Use the real time</label>` : ""}${S.real ? "" : `<p class="small muted">${dt(NOW())}, ${hm(NOW())}</p><div class="row">${btn("+1 hour", "clock", 1)}${btn("+6 hours", "clock", "6b")}</div>`}<div class="row" style="margin-top:12px">${btn(`Demo inbox (${S.mail.length})`, "box")}${btn("What’s real", "go", "about", "txt")}</div><p class="small muted" style="margin-top:12px">${ico("info")} ${syncText()}</p>${U.rs ? `<p class="small">Reset everything${sync.on ? " for everyone who can open this page" : ""}?</p><div class="row">${btn("Yes, reset", "reset", "", "pri")}${btn("Keep my changes", "rsno", "", "txt")}</div>` : btn("Reset demo", "rsask", "", "txt")}`
    : "";
}
/* ---------- shell ---------- */
let booted = 0,
  lastPage = "";
let side;
try {
  side = localStorage.getItem("workwell-side");
} catch (e) {}
function setSide() {
  document.documentElement.dataset.side = side || (innerWidth < 1080 && innerWidth > 760 ? "min" : "full");
}
function boot() {
  setSide();
  session();
  starsInit();
  render();
  document.fonts?.ready.then(drawSky);
}
function render(focus) {
  session();
  const inn = !!S.auth,
    nav = inn ? ROLES[S.role][1] : [];
  if (!inn) U.page = "login";
  else if (!nav.some((n) => n[0] == U.page) && !XP.includes(U.page)) U.page = nav[0][0];
  document.body.classList.toggle("out", !inn);
  if (inn) reminders();
  const a = document.activeElement,
    k =
      a &&
      (a.id && a.id != "h1"
        ? "#" + a.id
        : a.dataset?.a
          ? `[data-a="${a.dataset.a}"][data-i="${CSS.escape(a.dataset.i || "")}"]`
          : "");
  const here =
      S.role +
      S.cid +
      U.page +
      (U.page == "eat" ? U.tab : U.page == "train" ? U.ttab : U.page == "login" ? U.am : ""),
    changed = here != lastPage,
    old = changed ? null : rects();
  lastPage = here;
  theme();
  const won = award();
  save();
  const c = C(),
    emp = inn && S.role == "employee",
    cc = emp || S.role == "company" || U.page == "speople",
    min = document.documentElement.dataset.side == "min";
  const un = inn ? inbox().filter((n) => !n.read).length : 0;
  $("#demo").innerHTML = inn
    ? ddb("role", "Role") +
      (cc ? `<span class="dt">${ddb("comp", "Company")}</span>` : "") +
      `<span class="now">${dt(NOW()).replace(/^(\w{3})\w*/, "$1")}, ${hm(NOW())}</span>${S.real ? "" : `<span class="dt">${btn("+6 hours", "clock", 6)}</span>`}<button id="dbtn" data-a="demo" data-i="" aria-expanded="${!!U.demo}" aria-label="Demo controls">${ico("sliders")}<span class="dt">Demo</span></button><button class="sq" data-a="go" data-i="inbox" aria-label="Notifications, ${un} unread">${ico("bell")}${un ? `<i class="bdg">${un > 9 ? "9+" : un}</i>` : ""}</button><button class="sq me" data-a="go" data-i="acct" aria-label="Your account">${esc(initials(myName()))}</button>`
    : `<button id="dbtn" data-a="demo" data-i="" aria-expanded="${!!U.demo}" aria-label="Demo controls">${ico("sliders")}<span>Demo inbox and controls</span></button>`;
  if (innerWidth <= 760) $("#demo #dd-comp")?.closest(".dt").remove();
  dp();
  const name =
    S.role == "super" && !cc ? "WorkWell platform" : S.role == "coach" ? "WorkWell content" : c.name;
  $("#side").innerHTML =
    org(cc ? c : {}, name, min) +
    `<nav aria-label="Main"><span class="pill" aria-hidden="true"></span>${nav.map((n) => `<button data-a="go" data-i="${n[0]}" class="${n[2] ? "x" : ""}" ${min ? `title="${n[1]}"` : ""} ${n[0] == U.page ? 'aria-current="page"' : ""}>${ico(n[0])}<span>${n[1]}</span></button>`).join("")}</nav><button class="fold" data-a="side" data-i="" aria-expanded="${!min}" ${min ? 'title="Expand menu"' : ""}>${ico("fold")}<span>${min ? "Expand menu" : "Collapse menu"}</span></button>`;
  $("#main").innerHTML =
    inn && !c.on && cc && S.role != "super" && !XP.includes(U.page)
      ? head("Access is paused", `${esc(c.name)} is suspended.`) +
        "<section><p>Its employees and admins can’t sign in. A platform admin can reactivate it under Companies.</p></section>"
      : P[U.page]();
  title(true);
  skyTo(!booted);
  hydrate();
  pill($("#side nav"), "nav");
  pill($("#main .tabs"), "tabs" + U.page);
  gauges();
  drawCharts();
  $("#arc").setAttribute(
    "aria-label",
    emp
      ? `Your day from ${hs(E().start)}. ${E().shiftOn ? `Shift ${hs(E().s)} to ${hs(E().e)}. ` : ""}Sleep ${hs(E().sl)} to ${hs(E().sle)}. It is now ${hm(NOW())}.`
      : `The sky at ${hm(NOW())}`,
  );
  if (changed) enter();
  else flip(old);
  if (focus) {
    window.scrollTo(0, 0);
    $("#h1").focus({ preventScroll: true });
  } else if (k && !dd) document.querySelector(k)?.focus({ preventScroll: true });
  lastSeen();
  if (won.length && booted) setTimeout(() => celebrate(won[0]), 250);
  booted = 1;
}
