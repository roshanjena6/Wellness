const H = 36e5,
  DAY = 24 * H,
  KEY = "workwell-proto-3",
  $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const pad = (n) => String(n).padStart(2, "0"),
  clone = (o) => JSON.parse(JSON.stringify(o));
let seq = Date.now();
const uid = () => "i" + (seq++).toString(36);
const T0 = Date.UTC(2026, 11, 29, 1, 20);
const D = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const hm = (t) => {
  const d = new Date(t),
    h = d.getUTCHours();
  return (h % 12 || 12) + ":" + pad(d.getUTCMinutes()) + (h < 12 ? " am" : " pm");
};
const dt = (t) => {
  const d = new Date(t);
  return D[d.getUTCDay()] + " " + d.getUTCDate() + " " + M[d.getUTCMonth()];
};
const toMin = (s) => {
    const [a, b] = s.split(":").map(Number);
    return a * 60 + b;
  },
  hs = (s) => hm(toMin(s) * 6e4);
const ean = (s) => s + ((10 - ([...s].reduce((a, c, i) => a + c * (i % 2 ? 3 : 1), 0) % 10)) % 10);
let EX = {
  squat: [
    "Goblet squat",
    "Legs",
    "Dumbbell",
    "Hold the weight at your chest. Sit down between your heels, then stand tall.",
    "Stop if you feel sharp knee pain.",
  ],
  push: [
    "Push-up",
    "Chest and arms",
    "None",
    "Hands under shoulders, body in one line. Lower until your chest nears the floor.",
    "Use a bench or wall to make it easier.",
  ],
  row: [
    "One-arm row",
    "Back",
    "Dumbbell",
    "Brace on a bench. Pull the weight to your hip and lower slowly.",
    "Keep your back flat.",
  ],
  hinge: [
    "Romanian deadlift",
    "Hamstrings",
    "Dumbbells",
    "Push your hips back with soft knees, then stand.",
    "Start light and keep the weight close.",
  ],
  plank: [
    "Plank",
    "Core",
    "None",
    "Elbows under shoulders. Hold a straight line and breathe.",
    "Drop to your knees if your back sags.",
  ],
  walk: [
    "Brisk walk",
    "Whole body",
    "None",
    "Walk fast enough that talking takes some effort.",
    "Choose a well-lit route after night shift.",
  ],
  hip: [
    "Hip flexor stretch",
    "Hips",
    "None",
    "Half-kneel, tuck your pelvis and lean forward gently.",
    "Ease off if it pinches.",
  ],
  cat: [
    "Cat-cow",
    "Back",
    "None",
    "On hands and knees, slowly round then arch your back.",
    "Move within a comfortable range.",
  ],
};
const PROG = [
  [
    "p1",
    "Strong before shift",
    "Three short strength sessions that fit before you clock on.",
    "Beginner",
    6,
    3,
    "Dumbbells",
    ["squat", "push", "row", "plank"],
  ],
  [
    "p2",
    "Unwind after nights",
    "Gentle mobility to help you switch off before you sleep.",
    "Beginner",
    4,
    5,
    "None",
    ["cat", "hip"],
  ],
  [
    "p3",
    "Break-room movement",
    "Ten minutes, no gear, steel caps on.",
    "Beginner",
    4,
    4,
    "None",
    ["push", "plank", "hip"],
  ],
  [
    "p4",
    "Back and hips for drivers",
    "Counter long hours in the seat.",
    "Intermediate",
    8,
    3,
    "Dumbbells",
    ["hinge", "row", "hip", "cat"],
  ],
  ["p5", "Walk it back", "Build from 15 to 40 minutes of brisk walking.", "Beginner", 6, 4, "None", ["walk"]],
].map(([id, title, desc, level, weeks, days, gear, ex]) => ({
  id,
  title,
  desc,
  level,
  weeks,
  days,
  gear,
  ex,
  live: true,
}));
const RP = (id, title, min, serves, cal, p, c, f, tags, ing, how) => ({
  id,
  title,
  min,
  serves,
  cal,
  p,
  c,
  f,
  tags,
  ing,
  how,
  src: "WorkWell estimate",
  live: true,
});
const REC = [
  RP(
    "r1",
    "Overnight oats with banana",
    5,
    1,
    420,
    18,
    62,
    11,
    "Vegetarian",
    "½ cup rolled oats; ¾ cup milk; ¼ cup yoghurt; 1 banana; 1 tbsp chia",
    "Mix everything except the banana. Chill for at least 4 hours. Slice the banana on top.",
  ),
  RP(
    "r2",
    "Chicken and brown rice box",
    30,
    4,
    480,
    38,
    55,
    12,
    "Dairy free",
    "500 g chicken thigh; 1½ cups brown rice; 2 heads broccoli; 1 tbsp soy sauce",
    "Cook the rice. Brown the chicken, add soy and broccoli, cover for 4 minutes. Divide into 4 boxes.",
  ),
  RP(
    "r3",
    "Lentil and pumpkin soup",
    40,
    6,
    330,
    19,
    48,
    7,
    "Vegan",
    "2 cups red lentils; 800 g pumpkin; 1 onion; 1.5 L stock; 2 tsp cumin",
    "Soften the onion with cumin. Add the rest and simmer for 25 minutes. Blend.",
  ),
  RP(
    "r4",
    "Tuna and white bean salad",
    10,
    2,
    365,
    32,
    28,
    14,
    "Dairy free",
    "2 tins tuna; 1 tin white beans; tomatoes; parsley; olive oil; lemon",
    "Drain the tuna and beans. Toss with everything else.",
  ),
  RP(
    "r5",
    "Egg and spinach wrap",
    10,
    1,
    385,
    24,
    34,
    17,
    "Vegetarian",
    "2 eggs; 1 wrap; 1 handful spinach; 20 g cheese",
    "Scramble the eggs with spinach. Fill the wrap and toast it.",
  ),
  RP(
    "r6",
    "Beef and vegetable noodles",
    25,
    4,
    510,
    36,
    58,
    15,
    "Dairy free",
    "500 g lean beef strips; 400 g noodles; 4 cups mixed vegetables; oyster sauce",
    "Sear the beef and set aside. Stir-fry the vegetables, then toss with noodles, beef and sauce.",
  ),
  RP(
    "r7",
    "Yoghurt, berries and muesli",
    3,
    1,
    290,
    17,
    38,
    8,
    "Vegetarian",
    "¾ cup yoghurt; ½ cup berries; ¼ cup muesli",
    "Layer and eat, or pack the muesli separately.",
  ),
  RP(
    "r8",
    "Tofu rice bowl",
    20,
    2,
    480,
    24,
    60,
    16,
    "Vegan",
    "300 g firm tofu; 1 cup rice; edamame; cucumber; sesame dressing",
    "Cook the rice. Pan-fry the tofu until golden. Assemble and dress.",
  ),
];
const FOODS = [
  ["Banana", "1 medium, 118 g", 105, 1, 27, 0],
  ["Rolled oats", "40 g dry", 150, 5, 27, 3],
  ["Wholegrain bread", "2 slices, 80 g", 190, 8, 33, 3],
  ["Boiled eggs", "2 large", 140, 12, 1, 10],
  ["Tuna in springwater", "95 g tin", 105, 24, 0, 1, 1],
  ["Greek yoghurt", "170 g tub", 165, 15, 8, 8, 2],
  ["Meat pie", "1 pie, 175 g", 450, 14, 40, 26],
  ["Flat white, full cream", "Regular", 130, 7, 10, 7],
  ["Almonds", "30 g", 170, 6, 2, 15],
  ["Apple", "1 medium", 80, 0, 20, 0],
  ["Brown rice, cooked", "1 cup", 220, 5, 46, 2],
  ["Grilled chicken breast", "120 g", 195, 37, 0, 5],
  ["Muesli bar", "35 g bar", 155, 3, 22, 6, 3],
  ["Baked beans", "220 g tin", 190, 11, 34, 1, 4],
].map((a, i) => ({
  id: "f" + i,
  name: a[0],
  serve: a[1],
  cal: a[2],
  p: a[3],
  c: a[4],
  f: a[5],
  src: "Sample data, estimated",
  code: a[6] ? ean("20000000000" + a[6]) : "",
}));
const PLANS = [
  {
    id: "m1",
    name: "Night shift steady",
    meals: [
      ["When you wake", "r1"],
      ["Before shift", "r2"],
      ["Mid-shift", "r3"],
      ["After shift", "r7"],
    ],
  },
  {
    id: "m2",
    name: "Early start",
    meals: [
      ["Before shift", "r7"],
      ["Mid-shift", "r5"],
      ["After shift", "r4"],
      ["Evening", "r8"],
    ],
  },
].map((p) => ({ ...p, meals: p.meals.map(([when, r], i) => ({ id: p.id + i, when, r, n: 1 })) }));
const SHIFTS = {
  Night: ["19:00", "07:00", "08:30", "15:00", "15:00"],
  Morning: ["06:00", "14:00", "21:00", "05:00", "04:00"],
  Afternoon: ["14:00", "22:30", "00:30", "08:30", "08:00"],
};
const wd = (t, s) => Math.floor((t - toMin(s) * 6e4) / DAY);
function newEmp(name, full, v = 0) {
  const e = {
    name,
    alias: full ? ["Night Heron", "Wandoo", "Red Dust", "Pelican"][v] : "",
    unit: "Cal",
    tz: full && name == "Tess" ? "Perth" : "Brisbane",
    shiftOn: !!full,
    shift: "Night",
    s: SHIFTS.Night[0],
    e: SHIFTS.Night[1],
    sl: SHIFTS.Night[2],
    sle: SHIFTS.Night[3],
    start: "15:00",
    food: [],
    work: [],
    custom: [],
    prog: full ? "p1" : "",
    paused: false,
    plans: [],
    joined: full ? ["c1"] : [],
    badges: {},
    comm: false,
    board: true,
    calc: { age: 38, ht: 172, wt: 78, k: "-78", act: "1.375", goal: "1" },
    target: full ? { cal: 2200, p: 25, f: 30 } : null,
    pref: { workout: true, challenge: true, badge: true, community: true },
    quiet: ["08:00", "15:30"],
    widgets: { progress: true, challenge: true, badges: true, recommend: true },
  };
  if (full) {
    const t = (d, h, m) => Date.UTC(2026, 11, d, h, m),
      r = (i) => ({ ...REC[i], name: REC[i].title }),
      menus = [
        [
          [FOODS[1], 1],
          [r(1), 1],
          [r(2), 1.5],
          [r(6), 1],
        ],
        [
          [FOODS[3], 1],
          [r(5), 1],
          [FOODS[6], 1],
          [r(3), 1],
        ],
        [
          [r(0), 1],
          [r(7), 1],
          [r(4), 1.5],
          [r(6), 1],
        ],
        [
          [FOODS[13], 1],
          [r(1), 1],
          [r(5), 1],
          [r(6), 1.5],
        ],
      ],
      at = [
        [15, 40],
        [18, 10],
        [23, 30],
        [31, 20],
      ],
      ms = ["When you wake", "Before shift", "Mid-shift", "After shift"];
    for (let d = 15; d < 28; d++) {
      if (v ? (d * 5 + v * 3) % (5 - (v % 2)) == 0 : d == 19 || d == 23) continue;
      menus[d % 4]
        .concat([[FOODS[7], 1]])
        .forEach(([f, q], i) => e.food.push(mkFood(e, f, q, ms[i] || ms[1], t(d, ...(at[i] || [18, 20])))));
    }
    [
      [FOODS[1], 15, 40],
      [FOODS[0], 15, 40],
      [FOODS[7], 18, 20],
    ].forEach(([f, h, m]) => e.food.push(mkFood(e, f, 1, h < 17 ? ms[0] : ms[1], t(28, h, m))));
    [
      [15, 2],
      [17, 3],
      [20, 2],
      [21, 4],
      [24, 2],
      [26, 3],
      [27, 4],
    ]
      .filter(([d]) => !v || (d + v) % (4 - (v % 2)))
      .forEach(([d, n], k) =>
        ["squat", "push", "row", "plank"].slice(0, n).forEach((x) =>
          e.work.push({
            id: uid(),
            ex: x,
            sets: 3,
            reps: x == "plank" ? 0 : 10,
            kg: x == "squat" ? 10 + k : x == "row" ? 8 + k : 0,
            min: x == "plank" ? 3 : 0,
            km: 0,
            note: "",
            t: t(d, 16, 30),
            d: wd(t(d, 16, 30), e.start),
          }),
        ),
      );
  }
  return e;
}
function mkFood(e, f, q, meal, t) {
  return {
    id: uid(),
    name: f.name,
    serve: f.serve || "1 serve",
    cal: f.cal,
    p: f.p,
    c: f.c,
    f: f.f,
    q,
    meal,
    t,
    d: wd(t, e.start),
    src: f.src,
  };
}
function seed() {
  return {
    role: "employee",
    cid: "a",
    now: T0,
    programs: clone(PROG),
    recipes: clone(REC),
    companies: [
      {
        id: "a",
        name: "Red Gum Logistics",
        color: "#173F35",
        color2: "#C4DD8B",
        since: 2,
        tz: "Brisbane",
        on: true,
        min: 10,
        depts: [
          ["Warehouse", 86, 71, 58, 41, 33, 24, 37],
          ["Linehaul", 64, 49, 37, 22, 19, 15, 28],
          ["Maintenance", 22, 17, 13, 9, 8, 5, 10],
          ["Safety", 4, 4, 3, 2, 2, 1, 3],
        ],
      },
      {
        id: "b",
        name: "Harbourline Health",
        color: "#1F5F7A",
        color2: "#9AD0DE",
        since: 8,
        tz: "Perth",
        on: true,
        min: 10,
        depts: [
          ["Nursing", 112, 96, 81, 52, 47, 39, 61],
          ["Support services", 48, 33, 25, 14, 12, 9, 20],
          ["Pathology", 17, 14, 11, 6, 5, 4, 9],
          ["Pharmacy", 6, 5, 4, 3, 2, 2, 4],
        ],
      },
      {
        id: "c",
        name: "Ironbark Mining Services",
        color: "#6B4A1F",
        color2: "#E8C777",
        since: 14,
        tz: "Perth",
        on: true,
        min: 10,
        depts: [
          ["Pit crew", 58, 41, 33, 25, 19, 12, 21],
          ["Processing plant", 31, 21, 16, 11, 9, 6, 12],
        ],
      },
      {
        id: "d",
        name: "Pelican Bay Foods",
        color: "#394A8F",
        color2: "#B9C4F0",
        since: 19,
        tz: "Adelaide",
        on: true,
        min: 10,
        depts: [
          ["Production line", 38, 24, 19, 12, 10, 6, 14],
          ["Cold store", 13, 8, 6, 4, 3, 2, 5],
        ],
      },
    ],
    emp: {
      a: newEmp("Jordan", true),
      b: newEmp("Tess", true, 1),
      c: newEmp("Sam", true, 2),
      d: newEmp("Noor", true, 3),
    },
    acct: "all",
    people: {
      a: [
        ["Jordan", "Pike", "jordan.pike@redgum.example", "Warehouse", "Active"],
        ["Amara", "Osei", "amara.osei@redgum.example", "Linehaul", "Active"],
        ["Luca", "Ferraro", "luca.ferraro@redgum.example", "Maintenance", "Invited"],
      ],
      b: [
        ["Tess", "Nguyen", "tess.nguyen@harbourline.example", "Nursing", "Active"],
        ["Callum", "Reid", "callum.reid@harbourline.example", "Pathology", "Active"],
      ],
      c: [["Sam", "Whitlock", "sam.whitlock@ironbark.example", "Pit crew", "Active"]],
      d: [["Noor", "Haddad", "noor.haddad@pelicanbay.example", "Cold store", "Active"]],
    },
    docs: [
      {
        id: "d1",
        title: "Sleeping well after night shift",
        kind: "Guide",
        scope: "all",
        body: "Keep your room dark and cool. Aim for the same wind-down routine after every night shift, and let your household know your sleep hours.",
      },
      {
        id: "d2",
        title: "Stretch card for drivers",
        kind: "Training",
        scope: "all",
        body: "Three stretches to do at each rest stop: hip flexor, chest opener and calf.",
      },
      {
        id: "d3",
        title: "Depot gym access",
        kind: "Company resource",
        scope: "a",
        body: "The depot gym is open 24 hours. Swipe in with your staff card.",
      },
      {
        id: "d4",
        title: "Staff kitchen hours",
        kind: "Company resource",
        scope: "b",
        body: "The level 2 kitchen serves hot meals from 6 pm to 2 am.",
      },
    ],
    posts: [
      {
        id: "x1",
        who: "Kelpie",
        t: T0 - 3 * H,
        text: "Prepped four rice boxes before my run of nights. Future me is grateful.",
        likes: 12,
        by: "",
        com: [{ who: "Wattle", text: "What do you put in yours?" }],
      },
      {
        id: "x2",
        who: "Tidewater",
        t: T0 - 9 * H,
        text: "First workout in a month, done in the break room. Ten minutes counts.",
        likes: 21,
        by: "",
        com: [],
      },
      {
        id: "x3",
        who: "Bluegum22",
        t: T0 - 20 * H,
        text: "Selling supplements cheap, message me for prices.",
        likes: 0,
        by: "",
        com: [],
        rep: "Advertising",
      },
    ],
    liked: {},
    banned: {},
    audit: [{ t: T0 - 30 * H, cid: "a", who: "Company admin", what: "Imported 3 employees" }],
  };
}
let S;
try {
  S = JSON.parse(localStorage.getItem(KEY));
} catch (e) {}
if (!S || !S.companies) {
  try {
    S = JSON.parse(localStorage.getItem("workwell-proto-2"));
  } catch (e) {}
  if (!S || !S.companies) S = seed();
}
let U = {
  page: "today",
  tab: "log",
  open: "",
  q: "",
  csv: "",
  rows: null,
  demo: 0,
  er: 7,
  mr: 6,
  data: "ok",
};
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch (e) {
    if (!U.full) {
      U.full = 1;
      fail(
        "This browser’s storage is full, so new changes may be lost when you close the page. Remove a logo or reset the demo.",
        "Changes can’t be saved",
        1,
      );
    }
  }
  push();
};
const C = () => S.companies.find((c) => c.id == S.cid),
  today = () => wd(NOW(), E().start);
const log = (w) => S.audit.unshift({ t: S.now, cid: S.cid, who: ROLES[S.role][0], what: w });
const en = (c) =>
  E().unit == "kJ"
    ? Math.round(c * 4.184).toLocaleString("en-AU") + " kJ"
    : Math.round(c).toLocaleString("en-AU") + " Cal";
const sum = (a, k) => a.reduce((n, x) => n + x[k] * x.q, 0);
const exn = (k) => (EX[k] ? EX[k][0] : k);
/* errors: red, top right, closable. Anything that goes right clears them. */
function fail(m, t = "Something needs fixing", keep) {
  const w = $("#errs"),
    same = [...w.children].find((e) => e.dataset.m == m);
  if (same) {
    an(same, { x: [0, -7, 7, -4, 0] }, { duration: 0.35 });
    same._go?.();
    return 2;
  }
  const e = document.createElement("div");
  e.className = "err";
  e.dataset.m = m;
  e.innerHTML = `${ico("alert")}<div><strong>${esc(t)}</strong><p>${esc(m)}</p></div><button data-x aria-label="Close this message">${ico("x")}</button>${keep ? "" : "<i></i>"}`;
  w.append(e);
  while (w.children.length > 3) w.firstChild.remove();
  an(e, { opacity: [0, 1], x: [60, 0] }, spr(0.2, 0.4));
  let k;
  e._go = () => {
    clearTimeout(k);
    if (!keep) {
      k = setTimeout(() => unfail(e), 9000);
      const b = e.querySelector("i");
      b.style.animation = "none";
      b.offsetWidth;
      b.style.animation = "";
    }
  };
  e._stop = () => {
    clearTimeout(k);
    e.classList.add("hold");
  };
  e.onmouseenter = e.onfocusin = e._stop;
  e.onmouseleave = () => {
    e.classList.remove("hold");
    e._go();
  };
  e.addEventListener("focusin", e._stop);
  e.addEventListener("focusout", () => {
    e.classList.remove("hold");
    e._go();
  });
  e._go();
  return 2;
}
function unfail(e) {
  if (!e.isConnected) return;
  const a = an(e, { opacity: [1, 0], x: [0, 40] }, { duration: 0.2 });
  a ? a.then(() => e.remove()) : e.remove();
}
const okay = () => [...$("#errs").children].forEach(unfail);
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-x]");
  if (b) unfail(b.closest(".err"));
});
let tt;
function toast(m) {
  okay();
  $("#toast").textContent = m;
  clearTimeout(tt);
  tt = setTimeout(() => ($("#toast").textContent = ""), 4200);
}
const opt = (l, v) =>
  l
    .map((o) => {
      const [a, b] = Array.isArray(o) ? o : [o, o];
      return `<option value="${esc(a)}"${a == v ? " selected" : ""}>${esc(b)}</option>`;
    })
    .join("");
const fld = (l, id, v = "", a = "") => `<label>${l}<input id="${id}" value="${esc(v)}" ${a}></label>`;
const btn = (t, act, id = "", c = "", a = "") =>
  `<button data-a="${act}" data-i="${esc(id)}" class="${c}" ${a}>${t}</button>`;

const val = (id) => ($("#" + id)?.value ?? "").trim(),
  num = (id) => parseFloat(val(id));

function strip() {
  const e = E(),
    s = toMin(e.start),
    pc = (m) => ((m - s + 1440) % 1440) / 14.4;
  const blk = (a, b, cl, t) => {
    let x = pc(toMin(a)),
      y = pc(toMin(b)),
      o = "";
    const one = (l, r) =>
      r > l ? `<div class="blk ${cl}" style="left:${l}%;width:${r - l}%">${r - l > 9 ? t : ""}</div>` : "";
    if (y <= x) o = one(x, 100) + one(0, y);
    else o = one(x, y);
    return o;
  };
  const tm = (t) => {
    const d = new Date(t);
    return d.getUTCHours() * 60 + d.getUTCMinutes();
  };
  const d = today(),
    fs = e.food.filter((f) => f.d == d),
    ws = e.work.filter((w) => w.d == d);
  return `<div class="strip"><div class="track" role="img" aria-label="Your wellness day from ${hs(e.start)}. ${e.shiftOn ? `Shift ${hs(e.s)} to ${hs(e.e)}. ` : ""}Sleep ${hs(e.sl)} to ${hs(e.sle)}. ${fs.length} foods and ${ws.length} exercises logged. It is now ${hm(S.now)}.">${blk(e.sl, e.sle, "sleep", "Sleep")}${e.shiftOn ? blk(e.s, e.e, "shift", "Shift") : ""}${fs.map((f) => `<span class="pin food" style="left:${pc(tm(f.t))}%"></span>`).join("")}${ws.map((f) => `<span class="pin" style="left:${pc(tm(f.t))}%"></span>`).join("")}<span class="nowl" style="left:${pc(tm(S.now))}%"></span></div><div class="hours" aria-hidden="true">${[0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) => `<span style="left:${(h / 24) * 100}%">${hm((s + h * 60) * 6e4).replace(":00", "")}</span>`).join("")}</div></div>`;
}

function totals() {
  const e = E(),
    l = e.food.filter((f) => f.d == today()),
    t = { cal: sum(l, "cal"), p: sum(l, "p"), c: sum(l, "c"), f: sum(l, "f"), l },
    g = e.target;
  if (g) {
    t.g = { cal: g.cal, p: Math.round((g.cal * g.p) / 400), f: Math.round((g.cal * g.f) / 900) };
    t.g.c = Math.round((g.cal * (100 - g.p - g.f)) / 400);
  }
  return t;
}

/* ---------- Motion ---------- */
const MO = window.Motion,
  RM = matchMedia("(prefers-reduced-motion:reduce)"),
  live = () => MO && !RM.matches && !document.hidden;
const spr = (b = 0.18, d = 0.6) => ({ type: "spring", bounce: b, visualDuration: d });
const an = (el, k, o) => (el && live() ? MO.animate(el, k, o) : null);
const tween = (a, b, o, f) => {
  if (!live()) {
    f(b);
    return null;
  }
  return MO.animate(a, b, { ...o, onUpdate: f });
};
const lerp = (a, b, t) => a + (b - a) * t,
  cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seen = {};
/* the sky */
const SKY = [
  [0, "#081C17", "#113229", "#1F5143"],
  [4.4, "#0B241D", "#1A4539", "#3B6B57"],
  [6, "#173F35", "#3E6E57", "#73874F"],
  [7.6, "#1B5547", "#2C7965", "#478A72"],
  [12, "#1A5647", "#2A7763", "#3C846D"],
  [16.6, "#19503F", "#2F7560", "#4F8264"],
  [18.7, "#143A30", "#386450", "#74803F"],
  [20.2, "#0B241D", "#1A4539", "#2F5C4C"],
  [24, "#081C17", "#113229", "#1F5143"],
];
const hx = (s) => [1, 3, 5].map((i) => parseInt(s.substr(i, 2), 16));
function skyAt(h) {
  h = ((h % 24) + 24) % 24;
  let i = 1;
  while (SKY[i][0] < h) i++;
  const a = SKY[i - 1],
    b = SKY[i],
    t = (h - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((k) => {
    const x = hx(a[k]),
      y = hx(b[k]);
    return `rgb(${x.map((v, j) => Math.round(lerp(v, y[j], t))).join()})`;
  });
}
const dayAt = (h) => {
  h = ((h % 24) + 24) % 24;
  return cl((h - 5.4) / 1) * cl((19.1 - h) / 1);
};
const sk = { h: 0, m: 0, d: 0 },
  frac = (m) => ((m - toMin(E().start) + 1440) % 1440) / 1440;
function starsInit() {
  let s = "",
    r = 7;
  const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) {
    const z = 1 + R() * 1.7;
    s += `<i style="left:${R() * 100}%;top:${R() * 76}%;width:${z}px;height:${z}px;opacity:${0.35 + R() * 0.65}"></i>`;
  }
  $("#stars").innerHTML = s;
  const p = (y, a, q) => {
    let d = `M0 150V${y}`;
    for (let x = 0; x <= 1200; x += 20)
      d += `L${x} ${(y + Math.sin(x / q) * a + Math.sin((x / q) * 2.7 + 1) * a * 0.4).toFixed(1)}`;
    return d + "V150Z";
  };
  $("#ridge").innerHTML =
    `<path d="${p(62, 13, 150)}" fill="rgba(6,24,19,.34)"/><path d="${p(88, 9, 95)}" fill="rgba(6,24,19,.62)"/>`;
}
function drawSky() {
  const el = $("#sky"),
    W = el.clientWidth,
    mob = W < 620,
    { h, m, d } = sk,
    H1 = lerp(mob ? 224 : 226, mob ? 560 : 570, m);
  el.style.height = H1 + "px";
  const [a, b, c] = skyAt(h),
    day = dayAt(h),
    emp = S.role == "employee" && C().on,
    x0 = mob ? 26 : lerp(W * 0.58, 58, m),
    x1 = W - (mob ? 26 : lerp(48, 58, m)),
    yb = H1 - lerp(54, 88, m),
    ah = mob ? lerp(20, 130, m) : lerp(74, 206, m),
    al = mob ? cl(m * 2 - 1) : 1;
  const X = (f) => lerp(x0, x1, f),
    Y = (f) => yb - Math.sin(Math.PI * f) * ah,
    s = toMin(E().start) / 60,
    f = emp ? ((((h - s) % 24) + 24) % 24) / 24 : ((((h - 4) % 24) + 24) % 24) / 24;
  el.style.background = `linear-gradient(180deg,${a},${b} 58%,${c})`;
  const bx = X(f),
    by = Y(f);
  $("#glow").style.background =
    `radial-gradient(${lerp(200, 420, m)}px circle at ${bx}px ${by}px,rgba(${day > 0.5 ? "236,245,178" : "205,236,220"},${(day * 0.5 + 0.24) * (al * 0.7 + 0.3)}),transparent)`;
  $("#stars").style.opacity = 1 - day;
  $("#ridge").style.height = lerp(84, 150, m) + "px";
  const seg = (p, q) => {
      let o = "";
      for (let i = 0; i <= 44; i++) {
        const t = lerp(p, q, i / 44);
        o += (i ? "L" : "M") + X(t).toFixed(1) + " " + Y(t).toFixed(1);
      }
      return o;
    },
    band = (p, q, fn) => {
      const e =
        q > p
          ? [[p, q]]
          : [
              [p, 1],
              [0, q],
            ];
      return e
        .filter((z) => z[1] - z[0] > 0.003)
        .map((z) => fn(z[0], lerp(z[0], z[1], d)))
        .join("");
    };
  let g = `<path d="${seg(0, 1)}" fill="none" stroke="#fff" stroke-opacity=".34" stroke-width="2"/>`;
  const tw = lerp(9, 20, m);
  if (emp) {
    const e = E(),
      M = (x) => frac(toMin(x)),
      tx = (p, q, t) => {
        const l = q > p ? q - p : 1 - p > q ? 1 - p : q,
          c0 = q > p ? (p + q) / 2 : 1 - p > q ? (1 + p) / 2 : q / 2;
        return l * W < 90
          ? ""
          : `<text x="${X(c0) - (c0 - 0.5) * (c0 > 0.6 ? 150 : 0) + (c0 < 0.4 ? (0.5 - c0) * 150 : 0)}" y="${Y(c0) + tw + (t.length > 8 ? 38 : 26)}" text-anchor="middle" fill="#fff" font-size="15" font-weight="620" opacity="${cl(m * 2 - 1) * d}">${t}</text>`;
      };
    g +=
      band(
        M(e.sl),
        M(e.sle),
        (p, q) =>
          `<path d="${seg(p, q)}" fill="none" stroke="#D3E3DA" stroke-opacity=".62" stroke-width="${tw}" stroke-linecap="round"/>`,
      ) + tx(M(e.sl), M(e.sle), "Sleep");
    if (e.shiftOn)
      g +=
        band(
          M(e.s),
          M(e.e),
          (p, q) =>
            `<path d="${seg(p, q)}" fill="none" stroke="#C4DD8B" stroke-width="${tw}" stroke-linecap="round"/><path d="${seg(p, q)}" fill="none" stroke="#fff" stroke-width="${tw * 0.36}"/><path d="${seg(p, q)}" fill="none" stroke="#8FA69A" stroke-width="${tw * 0.2}"/>`,
        ) + tx(M(e.s), M(e.e), mob ? "Shift" : `Shift, ${hs(e.s)} to ${hs(e.e)}`);
    const t = (x) => {
        const z = new Date(x);
        return frac(z.getUTCHours() * 60 + z.getUTCMinutes());
      },
      td = today();
    if (m > 0.5)
      g +=
        `<g opacity="${(m * 2 - 1) * d}">` +
        e.food
          .filter((x) => x.d == td)
          .map((x) => `<circle cx="${X(t(x.t))}" cy="${Y(t(x.t)) - tw - 9}" r="6" fill="#fff"/>`)
          .join("") +
        e.work
          .filter((x) => x.d == td)
          .map(
            (x) =>
              `<rect x="${X(t(x.t)) - 6}" y="${Y(t(x.t)) - tw - 33}" width="12" height="12" rx="3" fill="#C4DD8B"/>`,
          )
          .join("") +
        `</g><g fill="#fff" font-size="14" font-weight="540" opacity="${m * 2 - 1}">` +
        [0, 0.25, 0.5, 0.75, 1]
          .map(
            (q) =>
              `<text x="${X(q) + (q ? (q == 1 ? 14 : 0) : -14)}" y="${H1 - 26}" text-anchor="${q ? (q == 1 ? "end" : "middle") : "start"}">${hm((s + q * 24) * H).replace(":00", "")}</text>`,
          )
          .join("") +
        "</g>";
  }
  const r = lerp(13, 23, m);
  g += `<g transform="translate(${bx} ${by})"><circle r="${r + 7}" fill="#fff" fill-opacity=".2"/><circle r="${r}" fill="#F4F9D6" opacity="${day}"/><g opacity="${1 - day}"><circle r="${r}" fill="#F3F8F3"/><circle cx="${-r * 0.3}" cy="${-r * 0.2}" r="${r * 0.24}" fill="#C6D6CC"/><circle cx="${r * 0.32}" cy="${r * 0.3}" r="${r * 0.32}" fill="#D3E0D8"/></g><text y="${-r - 17}" text-anchor="middle" fill="#fff" font-size="15" font-weight="660" opacity="${cl(m * 2 - 1)}">Now</text></g>`;
  const v = $("#arc");
  v.setAttribute("viewBox", `0 0 ${W} ${H1}`);
  v.style.height = H1 + "px";
  v.style.opacity = al;
  v.innerHTML = g;
  el.classList.toggle("compact", m < 0.5);
}
let skA = [];
function skyTo(first) {
  skA.forEach((a) => a && a.stop());
  const h = NOW() / H,
    m = U.page == "today" && C().on ? 1 : 0,
    h0 = first ? h - 9 : Math.abs(h - sk.h) > 26 ? h - 6 : sk.h,
    m0 = first ? m : sk.m;
  if (!live()) {
    Object.assign(sk, { h, m, d: 1 });
    return drawSky();
  }
  if (first || h0 != h || m0 != m || sk.d < 1) {
    const d0 = first ? 0 : sk.d;
    skA = [
      MO.animate(0, 1, {
        duration: first ? 2.1 : m0 != m ? 0.75 : 1.25,
        ease: [0.22, 0.8, 0.2, 1],
        onUpdate: (t) => {
          sk.h = lerp(h0, h, t);
          sk.m = lerp(m0, m, t);
          sk.d = lerp(d0, 1, t);
          drawSky();
        },
      }),
    ];
  } else drawSky();
}
/* title, words rise out of a mask */
function title(anim) {
  const h = $("#h1");
  if (h.dataset.t == U.title && $("#sub").textContent == U.sub) return;
  const same = h.dataset.t == U.title;
  h.dataset.t = U.title;
  $("#sub").textContent = U.sub;
  if (same) return;
  h.setAttribute("aria-label", U.title);
  h.innerHTML = U.title
    .split(" ")
    .map((w) => `<span class="w" aria-hidden="true"><span>${esc(w)}</span></span>`)
    .join(" ");
  if (anim && live()) {
    MO.animate(
      h.querySelectorAll(".w>span"),
      { y: ["105%", "0%"] },
      { ...spr(0.12, 0.7), delay: MO.stagger(0.055) },
    );
    an($("#sub"), { opacity: [0, 1], y: [12, 0] }, { duration: 0.6, delay: 0.22 });
  }
}
/* numbers, bars and rings continue from their last value */
function gauges() {
  document.querySelectorAll("[data-g]").forEach((el) => {
    const k = el.dataset.g,
      to = +el.dataset.v,
      was = seen[k] ?? 0;
    seen[k] = to;
    if (was === to) return;
    const kind = el.dataset.t,
      f =
        kind == "bar"
          ? (v) => (el.style.width = v + "%")
          : kind == "ring"
            ? (v) => (el.style.strokeDashoffset = 100 - v)
            : kind == "en"
              ? (v) => (el.textContent = en(v))
              : (v) => (el.textContent = Math.round(v));
    if (!live()) return f(to);
    f(was);
    const go = () =>
      tween(
        was,
        to,
        kind == "bar" || kind == "ring" ? spr(0.14, 0.9) : { duration: 0.9, ease: [0.2, 0.8, 0.2, 1] },
        f,
      );
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight) go();
    else {
      const stop = MO.inView(el, () => {
        go();
        stop();
      });
    }
  });
}
/* sliding indicators */
const pills = {};
let pillA = [];
function pill(box, key, still) {
  const on = box?.querySelector("[aria-current],[aria-pressed=true]"),
    p = box?.querySelector(".pill");
  if (!p) return;
  if (!on || !on.offsetWidth) {
    p.style.opacity = 0;
    return;
  }
  if (key != "nav" && box.scrollWidth > box.clientWidth)
    box.scrollLeft = on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2;
  const to = {
      x: on.offsetLeft,
      y: key == "nav" && innerWidth > 760 ? on.offsetTop : 0,
      width: on.offsetWidth,
    },
    w = pills[key];
  pills[key] = to;
  if (pillA[key]) {
    pillA[key].stop();
    pillA[key] = null;
  }
  p.style.width = to.width + "px";
  p.style.transform = `translate(${to.x}px,${to.y}px)`;
  if (!still && w && live() && (w.x != to.x || w.y != to.y))
    pillA[key] = MO.animate(
      p,
      { x: [w.x, to.x], y: [w.y, to.y], width: [w.width, to.width] },
      spr(0.22, 0.42),
    );
}
/* layout animation: anything with data-k glides to its new place */
const rects = () => {
  const m = new Map();
  document.querySelectorAll("#main [data-k]").forEach((e) => {
    const r = e.getBoundingClientRect();
    m.set(e.dataset.k, [r.left, r.top + scrollY]);
  });
  return m;
};
function flip(old) {
  if (!live()) return;
  const moves = [];
  document.querySelectorAll("#main [data-k]").forEach((e) => {
    const r = e.getBoundingClientRect(),
      o = old.get(e.dataset.k);
    if (r.top > innerHeight + 200) return;
    if (!o) moves.push([e, { opacity: [0, 1], scale: [0.96, 1] }, spr(0.2, 0.45)]);
    else {
      const x = o[0] - r.left,
        y = o[1] - r.top - scrollY;
      if (Math.abs(x) + Math.abs(y) > 1.5 && !e.parentElement.closest("[data-k]"))
        moves.push([e, { x: [x, 0], y: [y, 0] }, spr(0.16, 0.5)]);
    }
  });
  moves.forEach((m) => an(...m));
}
function enter() {
  const k = [...$("#main").children].filter((e) => e.getBoundingClientRect().top < innerHeight + 300);
  if (live())
    MO.animate(
      k,
      { opacity: [0, 1], y: [34, 0] },
      { ...spr(0.14, 0.62), delay: MO.stagger(0.06, { startDelay: 0.06 }) },
    );
}
function celebrate(n) {
  const c = $("#cele");
  if (!live()) return toast("Badge earned: " + n);
  c.innerHTML = `<div class="bg"></div><div class="m">${Array(18).fill("<b></b>").join("")}${medal(n, 1)}</div><h2>${n}</h2><p>Badge earned</p>`;
  an(c.querySelector(".bg"), { opacity: [0, 1] }, { duration: 0.25 });
  an(c.querySelector("svg"), { scale: [0, 1], rotate: [-140, 0] }, spr(0.42, 0.7));
  c.querySelectorAll("b").forEach((b, i) => {
    const t = (i / 18) * 6.283,
      r = 170 + (i % 3) * 50;
    an(
      b,
      { x: [0, Math.cos(t) * r], y: [0, Math.sin(t) * r], rotate: [0, t * 57 + 90], opacity: [1, 1, 0] },
      { duration: 1.25, delay: 0.12, ease: [0.1, 0.8, 0.3, 1] },
    );
  });
  an(c.querySelectorAll("h2,p"), { opacity: [0, 1], y: [24, 0] }, { ...spr(0.2, 0.5), delay: 0.3 });
  $("#toast").textContent = "Badge earned: " + n;
  setTimeout(() => {
    const a = an(c, { opacity: [1, 0] }, { duration: 0.35 });
    const z = () => {
      c.innerHTML = "";
      c.style.opacity = "";
    };
    a ? a.then(z) : z();
  }, 2300);
}
addEventListener("resize", () => {
  drawSky();
  pill($("#side nav"), "nav", 1);
  pill($("#main .tabs"), "tabs" + U.page, 1);
});
$("#sky").addEventListener("pointermove", (e) => {
  if (!live() || e.pointerType != "mouse") return;
  const x = e.clientX / innerWidth - 0.5;
  MO.animate("#ridge", { x: -x * 26 }, spr(0, 0.9));
  MO.animate("#stars", { x: x * 14 }, spr(0, 1.1));
});

const head = (t, p = "") => {
  const d = document.createElement("i");
  d.innerHTML = t;
  U.title = d.textContent;
  d.innerHTML = p;
  U.sub = d.textContent;
  return "";
};
const bar = (v, m, k = "", c = "") => {
  const w = cl(m ? (v / m) * 100 : 0, 0, 100);
  return `<div class="bar ${c}"><i style="width:${w}%" ${k ? `data-g="${k}" data-t="bar" data-v="${w}"` : ""}></i></div>`;
};
const cnt = (v, k, t = "n") =>
  `<span data-g="${k}" data-t="${t}" data-v="${v}">${t == "en" ? en(v) : Math.round(v)}</span>`;
const wk = () => UK() + S.cid + S.role;
const medal = (n, on) => {
  const i = (S.badges.find((b) => b.name == n) || { ic: 0 }).ic,
    ic = [
      "M34 50h32M30 40v20M70 40v20M24 45v10M76 45v10",
      "M30 58l12-14 10 8 18-22",
      "M36 30v18a6 6 0 0 0 12 0V30M42 54v18M62 30c-7 8-7 20 0 24v18",
      "M34 72V28h32l-8 11 8 11H34",
      "M30 34h40v26H50L38 70V60h-8z",
    ][i];
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="${on ? "var(--color-accent)" : "none"}" stroke="${on ? "var(--chart-edge)" : "var(--color-text-muted)"}" stroke-width="${on ? 5 : 2}" ${on ? "" : 'stroke-dasharray="4 6"'}/><path d="${ic}" fill="none" stroke="${on ? "var(--color-on-accent)" : "var(--color-text-muted)"}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
};
const avatar = (n) => {
  let h = 0;
  for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 997;
  return `<span class="av av${h % 4}" aria-hidden="true">${esc(n[0])}</span>`;
};
/* shell (2-shell.js) is inserted here in the prototype */
function macros() {
  const t = totals(),
    g = t.g,
    left = g ? g.cal - t.cal : 0,
    pc = g ? cl((t.cal / g.cal) * 100, 0, 100) : 0,
    w = wk();
  return `<div class="energy"><div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--color-track)" stroke-width="10"/><circle cx="60" cy="60" r="52" fill="none" stroke="var(--color-secondary)" stroke-width="10" stroke-linecap="round" pathLength="100" stroke-dasharray="100 200" style="stroke-dashoffset:${100 - pc};${pc < 0.5 ? "opacity:0" : ""}" data-g="ring${w}" data-t="ring" data-v="${pc}"/></svg><div><span class="fig sm">${cnt(E().unit == "kJ" ? t.cal * 4.184 : t.cal, "cal" + w + E().unit)}</span><span class="muted">${E().unit}${g ? ` of ${en(g.cal).replace(/ .*/, "")}` : " logged"}</span></div></div><div class="mac"><p style="margin:0" class="muted">${g ? (left >= 0 ? `${en(left)} left in your estimate for this wellness day.` : `${en(-left)} over your estimate.`) : "Set a target to see what’s left."}</p>${[
    ["Protein", "p"],
    ["Carbohydrates", "c"],
    ["Fat", "f"],
  ]
    .map(
      ([n, k]) =>
        `<div><span><strong><i class="dot ${k}"></i>${n}</strong><span class="num">${cnt(t[k], k + w)}${g ? ` of ${g[k]}` : ""} g</span></span>${g ? bar(t[k], g[k], "b" + k + w, "i-" + k) : ""}</div>`,
    )
    .join("")}</div></div>`;
}
function weekDots() {
  const e = E(),
    t = today(),
    s = new Set(e.work.map((w) => w.d));
  return `<div class="days">${[6, 5, 4, 3, 2, 1, 0].map((i) => `<div><i class="${s.has(t - i) ? "on" : ""}"></i><span>${i ? D[new Date((t - i) * DAY).getUTCDay()].slice(0, 3) : "Now"}</span></div>`).join("")}</div>`;
}
const race = (r, k) =>
  `<ol class="list race">${r.map((x, i) => `<li data-k="${k}${esc(x[0])}" class="${x[2] ? "me" : ""}"><span>${i + 1}</span><span>${esc(x[0])}</span>${bar(x[1], r[0][1], k + x[0] + S.cid)}<span class="n num">${x[1]}</span></li>`).join("")}</ol>`;
const P = {
  eat() {
    const t = [
      ["log", "Food log"],
      ["plans", "Meal plans"],
      ["recipes", "Recipes"],
      ["calc", "Targets"],
    ];
    if (!t.some((x) => x[0] == U.tab)) U.tab = "log";
    head(
      "Eat",
      {
        log: "Search, scan or add your own.",
        plans: "Meals timed to your shift, not the clock.",
        recipes: "Made to travel, reheat and eat at odd hours.",
        calc: "Estimates to guide you, not medical advice.",
      }[U.tab],
    );
    return (
      `<div class="tabs"><span class="pill" aria-hidden="true"></span>${t.map(([k, n]) => `<button data-a="tab" data-i="${k}" aria-pressed="${U.tab == k}">${n}</button>`).join("")}</div>` +
      EAT[U.tab]()
    );
  },
  you() {
    const e = E();
    return (
      head("You", "Your shift details are private and optional. Your employer can’t see them.") +
      `<section><h2>Your shift</h2><label class="chk"><input type="checkbox" id="shon" ${e.shiftOn ? "checked" : ""}>Use my shift times to plan my day</label>${
        e.shiftOn
          ? `<div class="tabs"><span class="pill" aria-hidden="true"></span>${Object.keys(SHIFTS)
              .map((k) => `<button data-a="shift" data-i="${k}" aria-pressed="${e.shift == k}">${k}</button>`)
              .join("")}</div>`
          : ""
      }<div class="fields">${e.shiftOn ? fld("Shift starts", "s_s", e.s, 'type="time"') + fld("Shift ends", "s_e", e.e, 'type="time"') : ""}${fld("Sleep from", "s_sl", e.sl, 'type="time"')}${fld("Sleep until", "s_sle", e.sle, 'type="time"')}${fld("My day starts at", "s_start", e.start, 'type="time"')}<label>Time zone<select id="s_tz">${opt(["Adelaide", "Brisbane", "Darwin", "Hobart", "Melbourne", "Perth", "Sydney"], e.tz)}</select></label></div><p class="muted">A new start time applies to new entries. Past entries stay on the day they were logged.</p>${btn("Save my day", "ssave", "", "pri")}${strip()}</section>
 <section><h2>Notifications ${inf("push")}</h2>${[
   ["workout", "Workout reminders"],
   ["challenge", "Challenge updates"],
   ["badge", "New badges"],
   ["community", "Community replies"],
   ["news", "Announcements"],
   ["email", "Also send by email"],
 ]
   .map(
     ([k, n]) =>
       `<label class="chk"><input type="checkbox" data-c="pref" data-i="${k}" ${e.pref[k] ? "checked" : ""}>${n}</label>`,
   )
   .join(
     "",
   )}<label class="chk"><input type="checkbox" checked disabled>Security alerts (always on)</label><div class="fields" style="max-width:340px">${fld("Quiet from", "q0", e.quiet[0], 'type="time" data-c="quiet" data-i="0"')}${fld("Quiet until", "q1", e.quiet[1], 'type="time" data-c="quiet" data-i="1"')}</div></section>
 <section><h2>Today page</h2>${[
   ["challenge", "Challenge"],
   ["badges", "Recent badges"],
   ["recommend", "Program suggestions"],
 ]
   .map(
     ([k, n]) =>
       `<label class="chk"><input type="checkbox" data-c="widgets" data-i="${k}" ${e.widgets[k] ? "checked" : ""}>Show ${n.toLowerCase()}</label>`,
   )
   .join("")}</section>`
    );
  },

  caudit() {
    return head("Activity", "Admin actions at your company.") + aud(S.audit.filter((a) => a.cid == S.cid));
  },
  audit() {
    return head("Audit log", "Admin actions across the platform.") + aud(S.audit);
  },
};

const MEALS = ["When you wake", "Before shift", "Mid-shift", "After shift", "Evening", "Snack"];
const EAT = {
  calc() {
    const e = E(),
      c = e.calc,
      g = e.target || { p: 25, f: 30 },
      r = est();
    return `<section><h2>Estimate your needs</h2><p>These are estimates, not medical advice. If you’re pregnant, have a health condition or have a history of disordered eating, talk to your GP or a dietitian instead.</p><div class="fields">${fld("Age", "c_age", c.age, 'type="number" min="18" max="90" data-c="calc" data-i="age"')}${fld("Height (cm)", "c_ht", c.ht, 'type="number" min="130" max="220" data-c="calc" data-i="ht"')}${fld("Weight (kg)", "c_wt", c.wt, 'type="number" min="35" max="250" data-c="calc" data-i="wt"')}<label>Formula<select id="c_k" data-c="calc" data-i="k">${opt(
      [
        ["-78", "Midpoint"],
        ["-161", "Female"],
        ["5", "Male"],
      ],
      c.k,
    )}</select></label><label>Activity<select id="c_act" data-c="calc" data-i="act">${opt(
      [
        ["1.2", "Mostly sitting"],
        ["1.375", "Lightly active"],
        ["1.55", "On my feet a lot"],
        ["1.725", "Heavy physical work"],
      ],
      c.act,
    )}</select></label><label>Goal<select id="c_goal" data-c="calc" data-i="goal">${opt(
      [
        ["0.9", "Lose slowly"],
        ["1", "Maintain"],
        ["1.1", "Gain slowly"],
      ],
      c.goal,
    )}</select></label></div>${r ? `<table style="max-width:480px"><tr><td>At rest</td><td class="n">${en(r.b)}</td></tr><tr><td>With your activity</td><td class="n">${en(r.t)}</td></tr><tr><th>Suggested target</th><th class="n">${en(r.g)}</th></tr></table>` : '<p class="bad">Enter an age from 18 to 90, height from 130 to 220 cm and weight from 35 to 250 kg.</p>'}</section><section><h2>Balance</h2><div class="two"><label>Protein: ${g.p}%<input type="range" min="15" max="35" value="${g.p}" id="gp" data-c="split" data-i="p"></label><label>Fat: ${g.f}%<input type="range" min="20" max="35" value="${g.f}" id="gf" data-c="split" data-i="f"></label></div><p>Carbohydrates make up the other ${100 - g.p - g.f}%.</p>${btn("Save as my target", "csave", "", "pri", r ? "" : "disabled")}<p class="muted">Resting energy uses the Mifflin-St Jeor equation: 10 × weight + 6.25 × height − 5 × age, plus 5 (male), minus 161 (female) or minus 78 (midpoint). The target never goes below resting energy.</p></section>`;
  },
};

const aud = (l) => {
  const n = 20,
    p = pageOf("aud", l.length, n);
  return `<section>${
    l.length
      ? `<div class="over"><table><thead><tr><th>When</th><th>Who</th><th>Company</th><th>Action</th></tr></thead><tbody>${l
          .slice(p * n, p * n + n)
          .map(
            (a) =>
              `<tr><td>${dt(LT(a.t))}, ${hm(LT(a.t))}</td><td>${a.who}</td><td>${esc(S.companies.find((c) => c.id == a.cid)?.name)}</td><td>${esc(a.what)}</td></tr>`,
          )
          .join("")}</tbody></table></div>${pager("aud", l.length, n, "actions")}`
      : "<p>No actions recorded yet.</p>"
  }</section>`;
};
const pub = (l, k) =>
  `<ul class="list">${l.map((p) => `<li class="row between"><span><strong>${esc(p.title)}</strong><br><span class="muted">${p.live ? "Published" : "Hidden"}</span></span>${btn(p.live ? "Hide" : "Publish", "live", k + ":" + p.id, "", `aria-label="${p.live ? "Hide" : "Publish"} ${esc(p.title)}"`)}</li>`).join("")}</ul>`;

const wdesc = (w) =>
  [
    w.sets && w.reps ? `${w.sets} × ${w.reps}` : "",
    w.kg ? `${w.kg} kg` : "",
    w.min ? `${w.min} min` : "",
    w.km ? `${w.km} km` : "",
  ]
    .filter(Boolean)
    .join(", ");
const wform = (w) =>
  `<div class="fields">${fld("Sets", "w_sets", w.sets || "", 'type="number" min="0" max="50"')}${fld("Reps", "w_reps", w.reps || "", 'type="number" min="0" max="500"')}${fld("Weight (kg)", "w_kg", w.kg || "", 'type="number" min="0" max="500" step="0.5"')}${fld("Minutes", "w_min", w.min || "", 'type="number" min="0" max="600"')}${fld("Distance (km)", "w_km", w.km || "", 'type="number" min="0" max="200" step="0.1"')}</div>${fld("Notes", "w_note", w.note || "", 'maxlength="140"')}<p>${btn(w.id ? "Save changes" : "Log exercise", w.id ? "wsave" : "wlog", w.id || w.ex, "pri")}</p>`;

function est() {
  const c = E().calc,
    a = +c.age,
    h = +c.ht,
    w = +c.wt;
  if (!(a >= 18 && a <= 90 && h >= 130 && h <= 220 && w >= 35 && w <= 250)) return null;
  const b = 10 * w + 6.25 * h - 5 * a + +c.k,
    t = b * c.act;
  return { b: Math.round(b), t: Math.round(t), g: Math.round(Math.max(b, t * c.goal) / 10) * 10 };
}
function csvParse(s) {
  const R = [];
  let r = [],
    c = "",
    q = false;
  for (let i = 0; i < s.length; i++) {
    const x = s[i];
    if (q) {
      if (x == '"') {
        if (s[i + 1] == '"') {
          c += '"';
          i++;
        } else q = false;
      } else c += x;
    } else if (x == '"') q = true;
    else if (x == ",") {
      r.push(c);
      c = "";
    } else if (x == "\n") {
      r.push(c);
      R.push(r);
      r = [];
      c = "";
    } else if (x != "\r") c += x;
  }
  r.push(c);
  R.push(r);
  return R.map((r) => r.map((x) => x.trim())).filter((r) => r.some((x) => x));
}
const wread = () => ({
  sets: num("w_sets") || 0,
  reps: num("w_reps") || 0,
  kg: num("w_kg") || 0,
  min: num("w_min") || 0,
  km: num("w_km") || 0,
  note: val("w_note"),
});
const wok = (w) =>
  [w.sets, w.reps, w.kg, w.min, w.km].every((n) => n >= 0) && ((w.sets && w.reps) || w.min || w.km);
const addF = (f, q, m) => {
  E().food.push(mkFood(E(), f, q, m, NOW()));
  toast(f.name + " logged");
};
const pl = (i) => {
  const [a, b] = i.split(":"),
    p = E().plans.find((x) => x.id == a);
  return [p, p?.meals.find((m) => m.id == b)];
};
const A = {
  go(i) {
    U = { ...U, page: i, open: "", q: "" };
    return 1;
  },
  tab(i) {
    U.page = "eat";
    U.tab = i;
    U.open = "";
    return 1;
  },
  open(i) {
    U.open = U.open == i ? "" : i;
  },
  fopen(i) {
    U.open = U.open == i ? "" : i;
  },
  clock(i) {
    const a = today();
    S.now += i * H;
    if (S.role == "employee" && today() != a) toast("A new wellness day has started");
  },
  reset() {
    S = norm(seed(), S.auth);
    Object.keys(Q).forEach((k) => delete Q[k]);
    U = {
      page: "today",
      tab: "log",
      open: "",
      q: "",
      csv: "",
      rows: null,
      demo: 0,
      er: 7,
      mr: 6,
      data: "ok",
    };
    toast("Demo reset");
    return 1;
  },
  unit() {
    E().unit = E().unit == "Cal" ? "kJ" : "Cal";
  },
  pause() {
    E().paused = !E().paused;
  },
  pstart(i) {
    E().prog = i;
    E().paused = false;
    toast("Program started");
    return 1;
  },
  wedit(i) {
    U.open = U.open == "w" + i ? "" : "w" + i;
  },
  wsave(i) {
    const w = wread();
    if (!wok(w)) return fail("Enter sets and reps, minutes or distance", "Workout not saved");
    Object.assign(
      E().work.find((x) => x.id == i),
      w,
    );
    U.open = "";
    toast("Changes saved");
  },
  wdel(i) {
    E().work = E().work.filter((x) => x.id != i);
    toast("Exercise deleted");
  },
  mcopy(i) {
    const p = clone(PLANS.find((x) => x.id == i));
    p.id = uid();
    p.name = "My " + p.name.toLowerCase();
    p.meals.forEach((m) => (m.id = uid()));
    E().plans.unshift(p);
    toast("Plan copied. You can edit it now.");
    return 1;
  },
  mdel(i) {
    E().plans = E().plans.filter((p) => p.id != i);
    toast("Plan deleted");
  },
  mrm(i) {
    const [p, m] = pl(i);
    p.meals = p.meals.filter((x) => x != m);
  },
  madd(i) {
    E()
      .plans.find((p) => p.id == i)
      .meals.push({ id: uid(), when: "Snack", r: S.recipes.find((r) => r.live)?.id || "r7", n: 1 });
  },
  mlog(i) {
    const [r, n, w] = i.split(":"),
      x = S.recipes.find((y) => y.id == r);
    addF({ ...x, name: x.title }, +n, w);
  },
  csave() {
    const r = est(),
      g = E().target || { p: 25, f: 30 };
    E().target = { cal: r.g, p: g.p, f: g.f };
    toast("Target saved");
  },
  shift(i) {
    const e = E();
    e.shift = i;
    [e.s, e.e, e.sl, e.sle, e.start] = SHIFTS[i];
    toast(i + " shift times set");
  },
  ssave() {
    const e = E();
    ["s", "e", "sl", "sle", "start"].forEach((k) => {
      const v = val("s_" + k);
      if (/^\d\d:\d\d/.test(v)) e[k] = v.slice(0, 5);
    });
    e.tz = val("s_tz");
    toast("Your day is saved");
  },
  csample() {
    U.csv =
      'first_name,last_name,email,department\nMei,Tran,mei.tran@company.example,Warehouse\nDan,Kelly,dan.kelly@company,Warehouse\nPriya,Shah,priya.shah@company.example,Maintenance\nMei,Tran,MEI.TRAN@company.example,Warehouse\n,Brown,sam.brown@company.example,Linehaul\nTomas,"Silva, Jr",tomas.silva@company.example,Linehaul';
    A.ccheck(null, 1);
  },
  csus(i) {
    const c = S.companies.find((x) => x.id == i);
    c.on = !c.on;
    S.audit.unshift({
      t: S.now,
      cid: i,
      who: "Platform admin",
      what: c.on ? "Reactivated company" : "Suspended company",
    });
    toast(c.name + (c.on ? " reactivated" : " suspended"));
  },
};
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-a]");
  if (!b || b.disabled) return;
  const r = run(b.dataset.a, b.dataset.i);
  if (r === 2) return;
  render(r === 1);
});
document.addEventListener("input", (ev) => {
  const t = ev.target;
  if (t.id == "fq") {
    U.fq = t.value;
    U.open = "";
    ((o) => {
      $("#flist").innerHTML = foodList();
      flip(o);
    })(rects());
  } else if (t.id == "pq") {
    U.q = t.value;
    ((o) => {
      $("#plist").innerHTML = progList(t.value.toLowerCase());
      flip(o);
    })(rects());
  } else if (t.id == "dq")
    document
      .querySelectorAll("[data-s]")
      .forEach((l) => (l.hidden = !l.dataset.s.includes(t.value.toLowerCase())));
});
document.addEventListener("change", (ev) => {
  const t = ev.target,
    e = E(),
    c = t.dataset.c,
    i = t.dataset.i;
  if (t.id == "min") {
    if (!allowed("min")) return;
    C().min = +t.value;
    log("Set smallest report group to " + t.value);
  } else if (t.id == "shon") e.shiftOn = t.checked;
  else if (t.id == "board") e.board = t.checked;
  else if (t.id == "csvf") {
    const f = t.files[0];
    if (!f) return;
    if (f.size > 1e6) return fail("Choose a file under 1 MB", "File is too big");
    f.text().then((x) => {
      U.csv = x;
      A.ccheck(null, 1);
      render();
    });
    return;
  } else if (c == "pref") e.pref[i] = t.checked;
  else if (c == "widgets") e.widgets[i] = t.checked;
  else if (c == "quiet") e.quiet[i] = t.value;
  else if (c == "calc") e.calc[i] = t.value;
  else if (c == "split") {
    e.target ||= { cal: est()?.g || 2000, p: 25, f: 30 };
    e.target[i] = +t.value;
  } else if (c == "fq") {
    const q = +t.value;
    if (q > 0 && q <= 20) e.food.find((f) => f.id == i).q = q;
    else fail("Enter between 0.25 and 20 serves", "Check the serves");
  } else if (c == "mw" || c == "mr" || c == "mn") {
    const m = pl(i)[1];
    if (c == "mw") m.when = t.value;
    if (c == "mr") m.r = t.value;
    if (c == "mn" && +t.value > 0 && +t.value <= 6) m.n = +t.value;
  } else return;
  render();
});
