/* ================= accounts, inbox, challenges, scanner, files, groups, sharing ================= */
Object.assign(IC, {
  bell: "M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 20.500h4",
  ann: "M4 10v4h3l8 4V6L7 10zM18 9.500c1 1.500 1 3.500 0 5",
  chal: IC.challenges,
  groups: IC.people,
  speople: IC.people,
  sdocs: IC.docs,
  schal: IC.challenges,
  cplans: IC.eat,
  cex: IC.train,
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  cam: "M4 8h4l1.500-2.500h5L16 8h4v11H4zM12 10.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  star: "M12 4l2.400 5 5.600.700-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700 9.600 9z",
});
const ROLES = {
  employee: [
    "Employee",
    [
      ["today", "Today"],
      ["train", "Train"],
      ["eat", "Eat"],
      ["challenges", "Challenges"],
      ["community", "Community"],
      ["docs", "Documents", 1],
      ["you", "You", 1],
    ],
  ],
  company: [
    "Company admin",
    [
      ["people", "People"],
      ["groups", "Groups", 1],
      ["reports", "Reports"],
      ["chal", "Challenges"],
      ["cdocs", "Documents"],
      ["ann", "Announcements", 1],
      ["brand", "Branding"],
      ["caudit", "Activity", 1],
    ],
  ],
  coach: [
    "Coach",
    [
      ["cprog", "Programs"],
      ["cex", "Exercises"],
      ["crec", "Recipes"],
      ["cplans", "Meal plans"],
    ],
  ],
  super: [
    "Platform admin",
    [
      ["xrep", "Overview"],
      ["comps", "Companies"],
      ["speople", "People"],
      ["schal", "Challenges"],
      ["mod", "Moderation"],
      ["sdocs", "Documents", 1],
      ["ann", "Announcements", 1],
      ["audit", "Audit log", 1],
    ],
  ],
};
const XP = ["acct", "inbox", "about"];
const ACL = {
  ccheck: "company super",
  csample: "company super",
  cimport: "company super",
  padd1: "company super",
  psave1: "company super",
  pact: "company super",
  pinv: "company super",
  pexp: "company super",
  gadd: "company",
  gren: "company",
  gdel: "company",
  dsave: "company super",
  ddel: "company super",
  chsave: "company super",
  cdel: "company super",
  clive: "company super",
  bgadd: "super",
  bglive: "super",
  annsend: "company super",
  bsave: "company",
  logo: "company",
  nologo: "company",
  min: "company",
  rexp: "company",
  gosub: "company",
  psave2: "coach",
  rsave: "coach",
  exsave: "coach",
  mpsave: "coach",
  live: "coach",
  cadd: "super",
  csave2: "super",
  csus: "super",
  mrem: "super",
  mkeep: "super",
  mban: "super",
  munban: "super",
};
const ANY = [
  "pg",
  "code2",
  "forgot",
  "setpw",
  "go",
  "open",
  "clock",
  "reset",
  "rsask",
  "rsno",
  "demo",
  "side",
  "retry",
  "mrange",
  "edit",
  "box",
  "boxact",
  "login",
  "quick",
  "am",
  "logout",
  "outall",
  "pwsave",
  "mfa",
  "read",
  "readall",
  "note",
  "exportme",
  "page",
  "dopen",
  "dfile",
];
const allowed = (a) => {
  if (ANY.includes(a)) return true;
  const need = ACL[a] || "employee",
    ok = !!S.auth && myRoles().includes(S.role) && need.split(" ").includes(S.role);
  if (!ok) fail("Your account doesn’t have permission to do that", "Not allowed");
  return ok;
};
const run = (a, i) => (A[a] && allowed(a) ? A[a](i) : 2);
/* ---------- who is signed in ---------- */
const DEMOPW = "Shift2026!";
const person = (first, last, email, dept, status, o = {}) => ({
  id: o.id || uid(),
  first,
  last,
  email,
  dept: dept || "",
  team: "",
  eid: "",
  status,
  roles: ["employee"],
  mfa: false,
  sess: 1,
  ...o,
});
const allPeople = () =>
  S.staff
    .map((p) => ({ p, c: null }))
    .concat(Object.entries(S.people).flatMap(([c, l]) => l.map((p) => ({ p, c }))));
const me = () => (S.auth ? allPeople().find((x) => x.p.id == S.auth.id) : null);
const demoAccounts = () => allPeople().filter((x) => x.p.demo && x.p.status == "Active");
const myRoles = () => me()?.p.roles || [],
  myComps = () => {
    const m = me();
    return !m ? [] : m.p.all || S.role == "super" ? S.companies : S.companies.filter((c) => c.id == m.c);
  };
const myName = () => {
  const p = me()?.p;
  return p ? p.first + " " + p.last : "";
};
const UK = () => {
  const m = me();
  return !m ? "a" : m.p.all ? S.cid : m.p.key || m.p.id;
};
const blankE = { ...newEmp("", false) };
const E = () => {
  const k = UK();
  if (S.emp[k]) return S.emp[k];
  if (!S.auth || S.role != "employee") return blankE;
  const m = me(),
    e = (S.emp[k] = newEmp(m.p.all ? "Alex" : m.p.first, false));
  e.tz = C().tz;
  e.target = null;
  return e;
};
const ownerOf = (k) => {
  if (S.companies.some((c) => c.id == k)) {
    const p = (S.people[k] || []).find((x) => x.key == k);
    return { c: k, p };
  }
  const x = allPeople().find((y) => (y.p.key || y.p.id) == k);
  return x ? { c: x.c, p: x.p } : { c: null };
};
const keysAt = (cid) =>
  Object.entries(S.people)
    .filter(([c]) => !cid || cid == "all" || c == cid)
    .flatMap(([c, l]) =>
      l.filter((p) => p.status == "Active" && p.roles.includes("employee")).map((p) => p.key || p.id),
    );
function session() {
  const m = me();
  if (!m) {
    S.auth = null;
    return;
  }
  if (m.p.status == "Deactivated") {
    S.auth = null;
    fail("Your account has been deactivated. Contact your company admin.", "You can’t sign in", 1);
    return;
  }
  if ((m.p.sess || 1) != S.auth.sess) {
    S.auth = null;
    U.msg = "You’ve been signed out. Sign in again.";
    return;
  }
  if (Date.now() - S.auth.seen > 18e5) {
    S.auth = null;
    U.msg = "You were signed out after 30 minutes without activity.";
    return;
  }
  if (!myRoles().includes(S.role)) {
    S.role = myRoles()[0];
    U.page = "";
  }
  if (!myComps().some((c) => c.id == S.cid)) {
    S.cid = m.c || S.companies[0].id;
    U.page = "";
  }
}
function lastSeen() {
  if (S.auth) S.auth.seen = Date.now();
}
function signIn(id) {
  const x = allPeople().find((y) => y.p.id == id);
  S.auth = { id, sess: x.p.sess || 1, seen: Date.now() };
  S.role = x.p.roles[0];
  if (x.c) S.cid = x.c;
  U.page = "";
  U.am = "in";
  U.msg = "";
  U.open = "";
  U.edit = null;
  U.rows = null;
  session();
}
const hash = async (pw, salt) => {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, [
      "deriveBits",
    ]),
    b = await crypto.subtle.deriveBits(
      { name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 120000 },
      k,
      256,
    );
  return [...new Uint8Array(b)].map((x) => pad(x.toString(16))).join("");
};
const mail = (to, subj, body, act) => {
  S.mail.unshift({ id: uid(), to, subj, body, at: Date.now(), ...act });
  S.mail = S.mail.slice(0, 40);
};
const code6 = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, "0");
const invite = (p) =>
  mail(
    p.email,
    "You’re invited to WorkWell",
    `Hi ${p.first}, your company has set up a WorkWell account for you. Choose a password to start.`,
    { kind: "set", uid: p.id, label: "Accept invitation" },
  );
/* ---------- time zones, including daylight saving ---------- */
const TZ = { Adelaide: 1, Brisbane: 1, Darwin: 1, Hobart: 1, Melbourne: 1, Perth: 1, Sydney: 1 },
  tzf = {};
const off = (z, u) => {
  const f = (tzf[z] ||= new Intl.DateTimeFormat("en-AU", {
      timeZone: "Australia/" + z,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    })),
    p = {};
  f.formatToParts(new Date(u)).forEach((x) => (p[x.type] = +x.value));
  return (
    Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(u / 6e4) * 6e4) / 6e4) *
    6e4
  );
};
const zone = () =>
    S.auth && S.role == "employee" ? E().tz : S.auth && S.role == "company" ? C().tz : "Brisbane",
  LT = (t) => {
    const u = t - 10 * H;
    return u + off(zone(), u);
  },
  NOW = () => LT(S.now);
setInterval(() => {
  if (!S.real) return;
  const n = Date.now() + 10 * H;
  if (Math.floor(n / 6e4) == Math.floor(S.now / 6e4)) return;
  S.now = n;
  if (!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "") && !dd && !scan) render();
}, 5000);
/* ---------- info notes ---------- */
const INFO = {
  login: [
    "Sign-in security",
    "Passwords, lockout after 5 tries, email codes, two-step sign-in and 30-minute time-out all work in this prototype.",
    "A secure server will hold accounts and check every request. Until then, use demo passwords only.",
  ],
  email: [
    "Email",
    "Every message the app would send appears in the demo inbox, and its links and codes work.",
    "Real emails to your staff, from your own address.",
  ],
  push: [
    "Phone and browser alerts",
    "The in-app inbox works, including quiet hours and preferences.",
    "Alerts on a locked phone or outside the app. An artifact isn’t allowed to send these.",
  ],
  foods: [
    "Food database",
    "Search covers a built-in list of common foods, and any product you add yourself is found by its barcode next time.",
    "A licensed Australian food database with branded products. An artifact can’t connect to one.",
  ],
  scan: [
    "Barcode camera",
    "Scanning works in most browsers after you allow the camera. You can also scan a photo.",
    "Scanning in every browser, including the mobile apps that block cameras inside artifacts.",
  ],
  photos: [
    "Recipe photos",
    "Coaches can upload photos. Recipes without one show a drawing.",
    "Professional photos for every recipe.",
  ],
  video: [
    "Exercise demonstrations",
    "Animated drawings show each movement, and coaches can link a video.",
    "Filmed demonstrations hosted with the app.",
  ],
  files: [
    "Uploaded files",
    "Uploads, downloads and access rules work. Files up to 5 MB stay in the browser that added them.",
    "Secure file storage, so everyone allowed can open a file on any device.",
  ],
  sample: [
    "Sample people",
    "Points for the demo accounts and anyone who joins here are real. The other names and team starting points are samples.",
    "Real employees only.",
  ],
  reports: [
    "Report figures",
    "People you add here are counted live, on top of sample figures for earlier months.",
    "Every figure comes from live company data.",
  ],
  tenants: [
    "Keeping companies apart",
    "Each company sees only its own people, documents, branding and reports.",
    "The server will enforce that separation and be security tested, for 500 people and more companies later.",
  ],
  sync: [
    "Shared demo data",
    "Changes are shared with signed-in people who can open and contribute to this page. Otherwise they’re saved in this browser.",
    "A hosted database with backups, tested for 500 people.",
  ],
  privacy: [
    "Privacy requests",
    "You can export your data, and clearing it removes it from this prototype.",
    "Full request handling, retention rules and an audit trail, checked against Australian privacy law.",
  ],
};
const inf = (k) =>
  `<button class="inf" data-info="${k}" aria-haspopup="dialog" aria-label="Prototype note: ${INFO[k][0]}">${ico("info")}</button>`;
let nt = null;
function noteClose(b) {
  if (!nt) return;
  const t = nt;
  nt = null;
  $("#nt").innerHTML = "";
  if (!dd) $(".shade").classList.remove("on");
  if (b) document.querySelector(`[data-info="${t}"]`)?.focus({ preventScroll: true });
}
function noteOpen(b) {
  const k = b.dataset.info,
    i = INFO[k],
    n = $("#nt");
  nt = k;
  n.innerHTML = `<h3 id="nth">${i[0]}</h3><p><strong>Works here:</strong> ${i[1]}</p><p><strong>At launch:</strong> ${i[2]}</p>${btn("Got it", "note", "", "pri")}`;
  const r = b.getBoundingClientRect();
  n.style.left = cl(r.left - 20, 12, Math.max(12, innerWidth - n.offsetWidth - 12)) + "px";
  n.style.top =
    (r.bottom + 10 + n.offsetHeight > innerHeight
      ? Math.max(10, r.top - n.offsetHeight - 10)
      : r.bottom + 10) + "px";
  $(".shade").classList.add("on");
  n.querySelector("button").focus({ preventScroll: true });
  an(
    n,
    innerWidth > 760 ? { opacity: [0, 1], scale: [0.96, 1] } : { opacity: [0, 1], y: [50, 0] },
    spr(0.16, 0.28),
  );
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-info]");
  if (b) {
    e.preventDefault();
    nt == b.dataset.info ? noteClose(1) : noteOpen(b);
  }
});
document.addEventListener("pointerdown", (e) => {
  if (nt && !e.target.closest("#nt,[data-info]")) noteClose();
});
document.addEventListener(
  "keydown",
  (e) => {
    if (nt && e.key == "Escape") {
      e.stopPropagation();
      noteClose(1);
    } else if (nt && e.key == "Tab") {
      e.preventDefault();
    }
  },
  true,
);
/* ---------- upgrade saved data to this version ---------- */
const MORE = [
  ["Orange", "1 medium", 70, 1, 16, 0],
  ["Pear", "1 medium", 100, 1, 25, 0],
  ["Strawberries", "1 cup", 50, 1, 11, 0],
  ["Avocado", "Half", 160, 2, 2, 15],
  ["Mandarin", "1 medium", 45, 1, 11, 0],
  ["Mango", "1 cup", 100, 1, 25, 1],
  ["White bread", "2 slices", 180, 6, 34, 2],
  ["Wrap, wholemeal", "1 wrap", 190, 6, 30, 4],
  ["White rice, cooked", "1 cup", 205, 4, 45, 0],
  ["Pasta, cooked", "1 cup", 220, 8, 43, 1],
  ["Noodles, cooked", "1 cup", 220, 7, 40, 3],
  ["Potato, boiled", "1 medium", 130, 3, 30, 0],
  ["Sweet potato, baked", "1 medium", 115, 2, 26, 0],
  ["Hot chips", "Small serve", 340, 4, 42, 17],
  ["Broccoli", "1 cup", 35, 3, 4, 0],
  ["Carrot", "1 medium", 25, 1, 5, 0],
  ["Mixed salad, no dressing", "2 cups", 30, 2, 5, 0],
  ["Frozen mixed vegetables", "1 cup", 85, 4, 15, 0],
  ["Sweetcorn", "1 cob", 100, 3, 19, 1],
  ["Lentils, cooked", "1 cup", 230, 18, 38, 1],
  ["Chickpeas", "1 cup", 240, 12, 38, 4],
  ["Lean beef mince, cooked", "120 g", 230, 31, 0, 12],
  ["Rump steak, grilled", "150 g", 270, 45, 0, 10],
  ["Lamb chop, grilled", "1 chop", 220, 21, 0, 15],
  ["Pork sausage", "1 sausage", 220, 11, 4, 18],
  ["Ham", "3 slices", 75, 12, 1, 2],
  ["Salmon, grilled", "150 g", 310, 33, 0, 20],
  ["Prawns, cooked", "120 g", 120, 28, 0, 1],
  ["Barramundi, grilled", "150 g", 190, 36, 0, 5],
  ["Tofu, firm", "120 g", 170, 18, 3, 10],
  ["Milk, full cream", "1 cup", 160, 9, 12, 9],
  ["Milk, skim", "1 cup", 90, 9, 12, 0],
  ["Soy milk", "1 cup", 110, 8, 9, 5],
  ["Cheddar cheese", "2 slices, 40 g", 160, 10, 0, 13],
  ["Cottage cheese", "Half cup", 100, 14, 4, 3],
  ["Butter", "1 tsp", 35, 0, 0, 4],
  ["Peanut butter", "1 tbsp", 120, 5, 3, 10],
  ["Yeast extract spread", "1 tsp", 10, 1, 1, 0],
  ["Honey", "1 tbsp", 85, 0, 21, 0],
  ["Muesli", "Half cup", 220, 6, 36, 6],
  ["Wheat biscuit cereal", "2 biscuits", 110, 4, 20, 0],
  ["Protein shake", "30 g powder in water", 120, 24, 3, 1],
  ["Black coffee", "Regular", 5, 0, 1, 0],
  ["Cappuccino, skim", "Regular", 75, 7, 10, 0],
  ["Tea with milk", "1 mug", 20, 1, 2, 1],
  ["Orange juice", "250 ml", 110, 2, 25, 0],
  ["Cola", "375 ml can", 160, 0, 40, 0],
  ["Energy drink", "250 ml can", 115, 0, 28, 0],
  ["Beer, full strength", "375 ml", 140, 1, 11, 0],
  ["Sausage roll", "1 large", 410, 12, 33, 26],
  ["Chicken sandwich", "1 sandwich", 350, 25, 36, 12],
  ["Ham and cheese toastie", "1 toastie", 390, 20, 34, 19],
  ["Sushi roll", "1 hand roll", 190, 7, 32, 4],
  ["Cheeseburger", "1 burger", 520, 28, 42, 27],
  ["Pizza, margherita", "2 slices", 460, 20, 56, 17],
  ["Fried rice", "1.5 cups", 420, 12, 62, 14],
  ["Butter chicken and rice", "1 serve", 720, 36, 82, 27],
  ["Potato crisps", "50 g bag", 265, 3, 25, 17],
  ["Dark chocolate", "4 squares, 40 g", 220, 3, 18, 16],
  ["Milk chocolate", "4 squares, 40 g", 215, 3, 23, 12],
  ["Lamington", "1 cake", 250, 3, 37, 10],
  ["Anzac biscuit", "1 biscuit", 130, 2, 17, 6],
  ["Rice crackers", "25 g", 100, 2, 20, 2],
  ["Hummus", "2 tbsp", 80, 2, 5, 6],
];
MORE.forEach((a, i) =>
  FOODS.push({
    id: "g" + i,
    name: a[0],
    serve: a[1],
    cal: a[2],
    p: a[3],
    c: a[4],
    f: a[5],
    src: "Sample data, estimated",
    code: "",
  }),
);
const EXB = clone(EX),
  dn = (m, d) => Date.UTC(2026, m - 1, d) / DAY;
function norm(s, auth) {
  const P0 = (l) =>
    l.map((p) =>
      Array.isArray(p)
        ? person(p[0], p[1], p[2], p[3], p[4], {
            src: /@(redgum|harbourline|ironbark|pelicanbay)\.example$/.test(p[2]) ? "" : "new",
          })
        : p,
    );
  Object.keys(s.people).forEach((c) => (s.people[c] = P0(s.people[c])));
  const tag = (c, m, o) => {
    let p = (s.people[c] ||= []).find((x) => x.email.startsWith(m));
    if (!p && o.first)
      s.people[c].push((p = person(o.first, o.last, m + "redgum.example", o.dept, "Active", o)));
    if (p && !p.demo) Object.assign(p, o, { demo: 1 });
  };
  tag("a", "jordan.pike@", { id: "jordan", key: "a" });
  tag("a", "amara.osei@", { id: "amara", roles: ["employee", "company"] });
  tag("a", "luca.ferraro@", { id: "luca" });
  tag("a", "priya.shah@", {
    id: "priya",
    first: "Priya",
    last: "Shah",
    dept: "Safety",
    roles: ["company", "coach"],
  });
  tag("b", "tess.nguyen@", { id: "tess", key: "b" });
  tag("b", "callum.reid@", { id: "callum" });
  tag("c", "sam.whitlock@", { id: "sam", key: "c" });
  tag("d", "noor.haddad@", { id: "noor", key: "d" });
  s.staff ||= [
    person("Demo", "Reviewer", "reviewer@workwell.example", "", "Active", {
      id: "rev",
      roles: ["employee", "company", "coach", "super"],
      all: 1,
      demo: 1,
    }),
    person("Lin", "Zhao", "lin.zhao@workwell.example", "", "Active", {
      id: "lin",
      roles: ["super"],
      demo: 1,
    }),
  ];
  s.challs ||= [
    {
      id: "c1",
      title: "December movement",
      desc: "Move a little on as many days as you can.",
      scope: "all",
      type: "points",
      count: "both",
      start: dn(12, 1),
      end: dn(12, 31),
      live: 1,
    },
    {
      id: "c2",
      title: "Team tally",
      desc: "Add your points to your department’s total.",
      scope: "all",
      type: "team",
      count: "both",
      start: dn(12, 1),
      end: dn(12, 31),
      live: 1,
    },
    {
      id: "c4",
      title: "Company cup",
      desc: "Average points per person who joins, company against company.",
      scope: "all",
      type: "company",
      count: "both",
      start: dn(12, 1),
      end: dn(12, 31),
      live: 1,
    },
    {
      id: "c3",
      title: "Five days of logging",
      desc: "Log food on five days.",
      scope: "all",
      type: "goal",
      count: "food",
      goal: 5,
      start: dn(12, 1),
      end: dn(12, 31),
      live: 1,
    },
  ];
  s.badges ||= [
    ["First workout", "Log any workout", "workout", 1, 0],
    ["Seven-day streak", "Log a workout on seven wellness days in a row", "streak", 7, 1],
    ["Consistent food logging", "Log food on five different wellness days", "food", 5, 2],
    ["Challenge finisher", "Complete a personal challenge", "goal", 1, 3],
    ["Community contributor", "Publish a post", "post", 1, 4],
  ].map(([name, desc, kind, n, ic], i) => ({ id: "b" + i, name, desc, kind, n, ic, live: 1 }));
  s.mplans ||= clone(PLANS).map((p) => ({ ...p, live: 1 }));
  s.ex ||= {};
  s.mail ||= [];
  s.inbox ||= {};
  s.acct = undefined;
  s.auth = auth || s.auth || null;
  Object.entries(s.emp).forEach(([k, e]) => {
    e.favs ||= [];
    e.pref = { news: true, email: false, ...e.pref };
    if ("abcd".includes(k) && !e.joined.includes("c4")) e.joined.push("c4");
    e.seen ||= {};
  });
  s.posts.forEach((p) => {
    p.com = (p.com || []).map((c) => (c.id ? c : { id: uid(), by: "", ...c }));
    if (p.by === undefined) p.by = "";
  });
  s.docs.forEach((d) => {
    d.role ||= "";
    d.dept ||= "";
    d.views ||= 0;
    d.dl ??= true;
  });
  s.companies.forEach((c) => {
    c.teams ||= [];
    c.xd ||= [];
    c.color2 ||= "#C4DD8B";
    c.since ??= 23;
  });
  return s;
}
const useEx = () => {
  EX = { ...clone(EXB), ...S.ex };
};
S = norm(S);
useEx();
Object.assign(U, {
  ttab: "prog",
  am: "in",
  msg: "",
  edit: null,
  pgs: {},
  hn: 10,
  hx: "",
  pv: "list",
  so: "",
  dy: "",
  pq: "",
  ps: "",
  day: 0,
  lv: "",
  ge: "",
  mu: "",
  pdraft: {},
});
/* ---------- departments and live report additions ---------- */
const depts = (c) => {
  const n = new Set(c.depts.map((d) => d[0]));
  return c.depts.concat(
    [
      ...new Set([
        ...(c.xd || []),
        ...(S.people[c.id] || []).filter((p) => p.src == "new").map((p) => p.dept || "No department"),
      ]),
    ]
      .filter((d) => !n.has(d))
      .map((d) => [d, 0, 0, 0, 0, 0, 0, 0]),
  );
};
function liveCount(c, dep) {
  const m = endMonth(),
    a = Date.UTC(2025, m, 1) / DAY,
    b = Date.UTC(2025, m + 1, 1) / DAY - 1,
    l = (S.people[c.id] || []).filter(
      (p) => p.src == "new" && p.status != "Deactivated" && (p.dept || "No department") == dep,
    ),
    r = { people: l.length, activated: 0, active: 0, workout: 0, challenge: 0, community: 0, docs: 0 };
  l.forEach((p) => {
    if (p.status != "Active") return;
    r.activated++;
    const k = p.key || p.id,
      e = S.emp[k];
    if (!e) return;
    const w = e.work.some((x) => x.d >= a && x.d <= b),
      post = S.posts.some((x) => x.by == k),
      d = Object.keys(e.seen || {}).length > 0;
    if (w || e.food.some((x) => x.d >= a && x.d <= b) || post || d) r.active++;
    if (w) r.workout++;
    if (e.joined.length) r.challenge++;
    if (post) r.community++;
    if (d) r.docs++;
  });
  return r;
}
const liveKey = (c) =>
  depts(c)
    .map((d) => Object.values(liveCount(c, d[0])).join("."))
    .join("_");
/* ---------- notifications ---------- */
const ikey = () => (S.role == "employee" ? UK() : me()?.p.id),
  inbox = () => (S.inbox[ikey()] || []).filter((n) => !n.hold || NOW() >= n.hold);
const inQuiet = (e) => {
  const m = new Date(NOW()),
    x = m.getUTCHours() * 60 + m.getUTCMinutes(),
    a = toMin(e.quiet[0]),
    b = toMin(e.quiet[1]);
  if (a == b || !(a < b ? x >= a && x < b : x >= a || x < b)) return 0;
  let u = Math.floor(NOW() / DAY) * DAY + b * 6e4;
  return u <= NOW() ? u + DAY : u;
};
function notify(k, cat, title, body, go) {
  const e = S.emp[k];
  if (cat != "security" && e && e.pref[cat] === false) return;
  const l = (S.inbox[k] ||= []);
  l.unshift({ id: uid(), cat, title, body, go, t: NOW(), hold: cat != "security" && e ? inQuiet(e) : 0 });
  S.inbox[k] = l.slice(0, 40);
  const p = ownerOf(k).p || allPeople().find((x) => x.p.id == k)?.p;
  if (p && (cat == "security" || e?.pref.email)) mail(p.email, title, body);
}
function reminders() {
  if (S.role != "employee") return;
  const e = E(),
    d = today(),
    k = UK(),
    m = new Date(NOW()),
    x = m.getUTCHours() * 60 + m.getUTCMinutes();
  e.rem ||= {};
  if (e.shiftOn && e.prog && !e.paused && e.pref.workout && e.rem.w != d && !e.work.some((w) => w.d == d)) {
    const g = (toMin(e.s) - x + 1440) % 1440;
    if (g <= 180 && g >= 20) {
      e.rem.w = d;
      notify(
        k,
        "workout",
        "Time for a session before your shift?",
        (S.programs.find((p) => p.id == e.prog) || {}).title +
          " fits before you clock on at " +
          hs(e.s) +
          ".",
        "train",
      );
    }
  }
  S.challs
    .filter(
      (c) =>
        c.live && e.joined.includes(c.id) && chState(c) == "Running" && c.end - today() <= 1 && !e.rem[c.id],
    )
    .forEach((c) => {
      e.rem[c.id] = 1;
      notify(k, "challenge", c.title + " ends soon", "It finishes on " + dt(c.end * DAY) + ".", "challenges");
    });
}
/* ---------- challenges and badges ---------- */
const chState = (c) => {
  const d = S.auth && S.role == "employee" ? today() : Math.floor(NOW() / DAY);
  return d < c.start ? "Starts " + dt(c.start * DAY) : d > c.end ? "Ended" : "Running";
};
const myChs = () => S.challs.filter((c) => c.live && (c.scope == "all" || c.scope == S.cid));
const daysOf = (e, k, a, b) =>
  new Set(
    (k == "food" ? e.food : k == "workout" ? e.work : e.work.concat(e.food))
      .filter((x) => x.d >= a && x.d <= b)
      .map((x) => x.d),
  );
const score = (e, c) =>
  (c.count != "food" ? daysOf(e, "workout", c.start, c.end).size * 10 : 0) +
  (c.count != "workout" ? daysOf(e, "food", c.start, c.end).size * 2 : 0);
const mainCh = () => {
  const l = myChs().filter((c) => c.type == "points" && chState(c) == "Running");
  return l.find((c) => E().joined.includes(c.id)) || l[0];
};
const points = () => (mainCh() ? score(E(), mainCh()) : 0);
const joiners = (c) =>
  Object.entries(S.emp)
    .filter(([k, e]) => e.joined.includes(c.id))
    .map(([k, e]) => ({ k, e, ...ownerOf(k) }))
    .filter((x) => x.c && (!x.p || x.p.status == "Active"));
function table(c) {
  const u = UK(),
    J = joiners(c);
  let r;
  if (c.type == "team") {
    const comp = C(),
      b = depts(comp)
        .filter((d) => d[0] != "No department" && hist(comp, d, endMonth()).people >= comp.min)
        .map((d, i) => [d[0], c.id == "c2" && d[1] ? [620, 565, 390][i] || 100 : 0, 0]);
    J.filter((x) => x.c == S.cid).forEach((x) => {
      const t = b.find((y) => y[0] == x.p?.dept);
      if (t) {
        t[1] += score(x.e, c);
        if (x.k == u) t[2] = 1;
      }
    });
    r = b;
  } else if (c.type == "company") {
    const g = {};
    J.forEach((x) => (g[x.c] ||= []).push(score(x.e, c)));
    r = Object.entries(g).map(([k, v]) => [
      S.companies.find((q) => q.id == k)?.name,
      Math.round(v.reduce((a, b) => a + b, 0) / v.length),
      k == S.cid ? 1 : 0,
    ]);
  } else {
    r = J.filter((x) => x.e.board).map((x) => [
      (x.e.alias || "New member") + (x.k == u ? " (you)" : ""),
      score(x.e, c),
      x.k == u ? 1 : 0,
    ]);
    if (c.id == "c1")
      r = r.concat([
        ["Kelpie", 128, 0],
        ["Tidewater", 104, 0],
        ["Wattle", 76, 0],
        ["Bluegum22", 24, 0],
      ]);
  }
  return r.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
const board = () => (mainCh() ? table(mainCh()) : []),
  place = () => (mainCh() && E().joined.includes(mainCh().id) ? board().findIndex((x) => x[2]) + 1 : 0);
function award() {
  if (!S.auth || S.role != "employee") return [];
  const e = E(),
    k = UK(),
    wd0 = [...new Set(e.work.map((w) => w.d))].sort((a, b) => a - b),
    fd = new Set(e.food.map((f) => f.d)).size;
  let run0 = 0,
    best = 0,
    p = null;
  wd0.forEach((d) => {
    run0 = d - 1 === p ? run0 + 1 : 1;
    best = Math.max(best, run0);
    p = d;
  });
  const v = {
      workout: wd0.length,
      streak: best,
      food: fd,
      post: S.posts.filter((x) => x.by == k).length,
      goal: S.challs.filter(
        (c) =>
          c.type == "goal" && e.joined.includes(c.id) && daysOf(e, c.count, c.start, c.end).size >= c.goal,
      ).length,
    },
    quiet = !e.bInit;
  e.bInit = 1;
  const won = S.badges.filter((b) => b.live && v[b.kind] >= b.n && !e.badges[b.name]);
  won.forEach((b) => {
    e.badges[b.name] = NOW();
    if (!quiet) notify(k, "badge", "Badge earned: " + b.name, b.desc + ".", "challenges");
  });
  return quiet ? [] : won.map((b) => b.name);
}
/* ---------- files kept in this browser ---------- */
const idb = () =>
  new Promise((y, n) => {
    const r = indexedDB.open("workwell-files", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("f");
    r.onsuccess = () => y(r.result);
    r.onerror = () => n(r.error);
  });
const fput = async (k, b) => {
    const d = await idb();
    return new Promise((y, n) => {
      const t = d.transaction("f", "readwrite");
      t.objectStore("f").put(b, k);
      t.oncomplete = y;
      t.onerror = () => n(t.error);
    });
  },
  fget = async (k) => {
    const d = await idb();
    return new Promise((y) => {
      const r = d.transaction("f").objectStore("f").get(k);
      r.onsuccess = () => y(r.result);
      r.onerror = () => y(null);
    });
  };
const toURL = (b) =>
  new Promise((y) => {
    const r = new FileReader();
    r.onload = () => y(r.result);
    r.readAsDataURL(b);
  });
function hydrate() {
  document.querySelectorAll(".over").forEach((o) => {
    if (o.scrollWidth > o.clientWidth + 1) {
      o.tabIndex = 0;
      o.setAttribute("role", "region");
      o.setAttribute("aria-label", "Scrollable table");
    }
  });
  document.querySelectorAll("img[data-file]:not([src])").forEach(async (i) => {
    const b = await fget(i.dataset.file).catch(() => null);
    if (b) i.src = await toURL(b);
    else i.closest(".ph")?.classList.add("none");
  });
}
let dls;
const saveFile = async (name, data) => {
  try {
    if (window.claude?.use) {
      dls ??= await claude.use("downloads");
      if (!dls)
        return fail(
          "Downloads aren’t available in this view. Open the page in a browser.",
          "Nothing was downloaded",
        );
      await dls.save({ filename: name, data });
      toast("Saved " + name);
    } else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
      a.download = name;
      a.click();
      toast("Saved " + name);
    }
  } catch (e) {
    e?.code == "declined"
      ? toast("Download cancelled")
      : fail(
          "That file couldn’t be saved here. Try again, or open the page in another browser.",
          "Nothing was downloaded",
        );
  }
};
const csv = (r) =>
  "\uFEFF" +
  r
    .map((l) =>
      l
        .map((v) => {
          v = String(v ?? "");
          if (/^[=+\-@\t\r]/.test(v)) v = "'" + v;
          return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
        })
        .join(","),
    )
    .join("\r\n");
/* ---------- exercise figures ---------- */
const FIG = {
  squat: [
    [50, 14, 50, 26, 50, 54, 52, 74, 50, 94, 58, 38, 62, 32],
    [58, 34, 54, 45, 38, 68, 62, 72, 50, 94, 64, 54, 68, 46],
  ],
  push: [
    [16, 46, 26, 50, 56, 62, 76, 74, 94, 84, 26, 68, 26, 86],
    [14, 66, 24, 71, 56, 75, 76, 80, 94, 86, 38, 72, 26, 86],
  ],
  row: [
    [18, 36, 30, 42, 62, 46, 64, 70, 60, 94, 33, 60, 36, 80],
    [18, 36, 30, 42, 62, 46, 64, 70, 60, 94, 50, 36, 45, 56],
  ],
  hinge: [
    [50, 14, 50, 26, 50, 54, 51, 74, 50, 94, 50, 41, 52, 58],
    [22, 38, 32, 43, 60, 52, 55, 74, 52, 94, 34, 58, 38, 76],
  ],
  plank: [
    [14, 60, 25, 64, 56, 68, 76, 75, 94, 84, 26, 84, 12, 84],
    [14, 59, 25, 63, 56, 65, 76, 74, 94, 84, 26, 84, 12, 84],
  ],
  walk: [
    [50, 14, 50, 26, 50, 54, 60, 72, 66, 92, 42, 40, 40, 54],
    [50, 14, 50, 26, 50, 54, 46, 74, 34, 91, 57, 40, 64, 51],
  ],
  hip: [
    [46, 20, 46, 32, 46, 60, 40, 88, 14, 90, 53, 46, 60, 58],
    [56, 22, 56, 34, 58, 63, 40, 88, 14, 90, 63, 48, 68, 60],
  ],
  cat: [
    [14, 56, 26, 52, 66, 52, 66, 84, 86, 86, 27, 68, 28, 86, 30],
    [14, 46, 26, 54, 66, 54, 66, 84, 86, 86, 27, 68, 28, 86, 72],
  ],
};
const pose = (a, b, t) => {
  const p = a.map((v, i) => lerp(v, b[i], t)),
    q = p[14] ?? null;
  return `<path d="M4 95H96" stroke="var(--color-border-strong)" stroke-width="1.500"/><g fill="none" stroke="var(--chart-1)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M${p[2]} ${p[3]}${q != null ? `Q46 ${q} ${p[4]} ${p[5]}` : `L${p[4]} ${p[5]}`}L${p[6]} ${p[7]}L${p[8]} ${p[9]}"/><path stroke="var(--chart-2)" stroke-width="5" d="M${p[2]} ${p[3]}L${p[10]} ${p[11]}L${p[12]} ${p[13]}"/></g><circle cx="${p[0]}" cy="${p[1]}" r="7" fill="var(--chart-1)"/>`;
};
const fig = (k, big) =>
  FIG[k]
    ? `<div class="fig2 ${big ? "big" : ""}" data-fig="${k}"><svg viewBox="0 0 100 100" role="img" aria-label="${esc(EX[k][0])} movement">${pose(FIG[k][0], FIG[k][1], 0)}</svg><button data-a="fig" data-i="${k}" class="txt" aria-label="Play ${esc(EX[k][0])} demonstration">Play</button></div>`
    : "";
function playFig(k) {
  document.querySelectorAll(`[data-fig="${k}"] svg`).forEach((s) => {
    const [a, b] = FIG[k];
    if (!live()) {
      s.innerHTML = pose(a, b, 1);
      return;
    }
    MO.animate(0, 1, {
      duration: 1.05,
      repeat: 3,
      repeatType: "reverse",
      ease: "easeInOut",
      onUpdate: (t) => (s.innerHTML = pose(a, b, t)),
    });
  });
}
const vlink = (u) =>
  u && /^https:\/\//.test(u)
    ? `<p><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">Watch the video</a></p>`
    : "";
const dish = (r) => {
  let h = 0;
  for (const c of r.id + r.title) h = (h * 33 + c.charCodeAt(0)) % 9973;
  const G = ["#2C7965", "#6E9A3C", "#C4DD8B", "#D9A24A", "#C4674B", "#EBD9A8", "#8C5A3C"],
    R = () => (h = (h * 16807 + 7) % 2147483647) / 2147483647;
  let s = "";
  for (let i = 0; i < 16; i++) {
    const a = R() * 6.283,
      d = R() * 24,
      z = 4 + R() * 7;
    s +=
      i % 3
        ? `<circle cx="${80 + Math.cos(a) * d}" cy="${48 + Math.sin(a) * d}" r="${z}" fill="${G[Math.floor(R() * 7)]}"/>`
        : `<rect x="${74 + Math.cos(a) * d}" y="${45 + Math.sin(a) * d}" width="${z * 1.9}" height="${z * 0.8}" rx="3" transform="rotate(${R() * 180} ${80 + Math.cos(a) * d} ${48 + Math.sin(a) * d})" fill="${G[Math.floor(R() * 7)]}"/>`;
  }
  return `<svg viewBox="0 0 160 96" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="160" height="96" fill="var(--color-surface-alt)"/><circle cx="80" cy="48" r="42" fill="var(--color-surface)" stroke="var(--color-border)" stroke-width="1.500"/><circle cx="80" cy="48" r="34" fill="var(--color-track)"/>${s}</svg>`;
};
/* ---------- barcode scanning ---------- */
let scan = null,
  zx;
const loadZX = () =>
  (zx ||= new Promise((y, n) => {
    if (window.ZXing) return y();
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js";
    s.onload = y;
    s.onerror = () => {
      zx = null;
      n();
    };
    document.head.append(s);
  }));
async function decode(cv) {
  if ("BarcodeDetector" in window)
    try {
      const r = await new BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a"] }).detect(cv);
      if (r[0]) return r[0].rawValue.padStart(13, "0");
    } catch (e) {}
  await loadZX();
  try {
    const h = new Map([
        [
          ZXing.DecodeHintType.POSSIBLE_FORMATS,
          [ZXing.BarcodeFormat.EAN_13, ZXing.BarcodeFormat.UPC_A, ZXing.BarcodeFormat.EAN_8],
        ],
        [ZXing.DecodeHintType.TRY_HARDER, true],
      ]),
      r = new ZXing.MultiFormatReader();
    r.setHints(h);
    return r
      .decode(
        new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(new ZXing.HTMLCanvasElementLuminanceSource(cv))),
      )
      .getText()
      .padStart(13, "0");
  } catch (e) {
    return null;
  }
}
function stopScan() {
  if (!scan) return;
  clearTimeout(scan.t);
  scan.s?.getTracks().forEach((t) => t.stop());
  scan = null;
}
function found(c) {
  stopScan();
  const f = E()
    .custom.concat(FOODS)
    .find((x) => x.code && x.code == c);
  U.scanMsg = "";
  if (f) {
    U.fq = f.name;
    U.open = f.id;
    toast("Found " + f.name);
  } else {
    U.newCode = c;
    U.scanMsg = `Barcode ${c} isn’t in the prototype’s list. Add it under “Your own food” and it will be found next time.`;
    toast("New product. Add its details below.");
  }
  render();
  $(f ? "#fqty" : "#cfn")?.focus();
}
async function startScan() {
  stopScan();
  U.scanMsg = "";
  const v = $("#cam");
  if (!navigator.mediaDevices?.getUserMedia) {
    U.scanMsg = "The camera isn’t available in this view. Scan a photo or type the number instead.";
    return render();
  }
  try {
    const s = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment", width: { ideal: 1280 } },
    });
    scan = { s };
    render();
    const w = $("#cam");
    w.srcObject = s;
    await w.play();
    const cv = document.createElement("canvas"),
      go = async () => {
        if (!scan) return;
        const e = $("#cam");
        if (!e) return stopScan();
        if (e.videoWidth) {
          cv.width = e.videoWidth;
          cv.height = e.videoHeight;
          cv.getContext("2d").drawImage(e, 0, 0);
          const c = await decode(cv).catch(() => null);
          if (c && ean(c.slice(0, 12)) == c) return found(c);
        }
        if (scan) scan.t = setTimeout(go, 220);
      };
    go();
  } catch (e) {
    scan = null;
    U.scanMsg =
      e.name == "NotFoundError"
        ? "No camera was found. Scan a photo or type the number instead."
        : "The camera is blocked here. Allow it and try again, or scan a photo or type the number.";
    render();
  }
}
const eanSVG = (c) => {
  const L = [
      "0001101",
      "0011001",
      "0010011",
      "0111101",
      "0100011",
      "0110001",
      "0101111",
      "0111011",
      "0110111",
      "0001011",
    ],
    P = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"][
      c[0]
    ];
  let b = "101";
  for (let i = 1; i < 7; i++) {
    const x = L[c[i]];
    b +=
      P[i - 1] == "L"
        ? x
        : [...x]
            .map((q) => 1 - q)
            .reverse()
            .join("");
  }
  b += "01010";
  for (let i = 7; i < 13; i++) b += [...L[c[i]]].map((q) => 1 - q).join("");
  b += "101";
  return `<svg viewBox="0 0 125 60" width="250" height="120" role="img" aria-label="Sample barcode ${c}"><rect width="125" height="60" fill="#fff"/>${[...b].map((q, i) => (q == "1" ? `<rect x="${15 + i}" y="6" width="1.02" height="42" fill="#000"/>` : "")).join("")}<text x="62" y="57" text-anchor="middle" font-size="7.500" fill="#000" style="fill:#000;font-size:7.500px">${c}</text></svg>`;
};
/* ---------- sharing between people who can open this page ---------- */
const sync = { on: false, err: "", base: {}, busy: {} };
const SL = [
  "companies",
  "people",
  "staff",
  "programs",
  "recipes",
  "mplans",
  "docs",
  "challs",
  "badges",
  "ex",
  "audit",
  "mail",
  "inbox",
  "banned",
  "liked",
];
const parts = () => {
  const o = {};
  SL.forEach((k) => (o["shared/" + k] = S[k]));
  S.posts.forEach((p) => (o["posts/" + p.id] = p));
  Object.keys(S.emp).forEach((k) => (o["emps/" + k] = S.emp[k]));
  return o;
};
const syncText = () =>
  sync.err
    ? sync.err
    : sync.on
      ? "Changes are shared with people who can open this page."
      : "Changes are saved in this browser.";
const rebase = () => {
  const p = parts();
  sync.base = {};
  Object.keys(p).forEach((k) => (sync.base[k] = JSON.stringify(p[k])));
};
let pt = 0;
function push() {
  if (!sync.on) return;
  clearTimeout(pt);
  pt = setTimeout(async () => {
    const p = parts();
    for (const k of Object.keys(p)) {
      const j = JSON.stringify(p[k]);
      if (sync.base[k] === j || sync.busy[k]) continue;
      sync.busy[k] = 1;
      try {
        await sync.db.doc(k).set({ json: j, at: Date.now() });
        sync.base[k] = j;
      } catch (e) {
        sync.err =
          "Changes are saved in this browser only, because you can view this page but not contribute to it.";
        sync.on = false;
        return;
      } finally {
        sync.busy[k] = 0;
      }
    }
  }, 700);
}
let late = 0;
const redraw = () => {
  if (dd || nt || scan || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "")) {
    late = 1;
    return;
  }
  late = 0;
  render();
};
document.addEventListener("focusout", () => late && setTimeout(() => late && redraw(), 400));
function pull(snap) {
  let ch = 0;
  snap.docs.forEach((d) => {
    const id = d.id,
      path = d._c + "/" + id,
      j = d.data()?.json;
    if (typeof j != "string" || sync.base[path] === j || sync.busy[path]) return;
    let v;
    try {
      v = JSON.parse(j);
    } catch (e) {
      return;
    }
    sync.base[path] = j;
    ch = 1;
    if (d._c == "shared") {
      if (SL.includes(id)) S[id] = v;
    } else if (d._c == "emps") S.emp[id] = v;
    else {
      const i = S.posts.findIndex((p) => p.id == id);
      i < 0 ? S.posts.push(v) : (S.posts[i] = v);
    }
  });
  if (ch) {
    useEx();
    redraw();
  }
}
async function connect() {
  if (!window.claude?.use) return;
  let db;
  try {
    db = await claude.use("db");
  } catch (e) {}
  if (!db) return;
  sync.db = db;
  const got = new Set();
  ["shared", "emps", "posts"].forEach((c) =>
    db.collection(c).onSnapshot(
      (s) => {
        pull({ docs: s.docs.map((d) => ({ id: d.id, _c: c, data: () => d.data() })) });
        if (!s.metadata?.fromCache) {
          got.add(c);
          if (got.size == 3 && !sync.on && !sync.err) {
            sync.on = true;
            dp();
          }
        }
      },
      () => {
        sync.err = "Sharing isn’t available right now. Changes are saved in this browser.";
      },
    ),
  );
}
