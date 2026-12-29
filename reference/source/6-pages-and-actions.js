/* ---------- shared bits ---------- */
const H2 = (t, k) => `<h2>${t}${k ? " " + inf(k) : ""}</h2>`,
  sel = (l, id, o, v, a = "") => `<label>${l}<select id="${id}" ${a}>${opt(o, v)}</select></label>`,
  area = (l, id, v = "", r = 3) =>
    `<label style="display:block;margin:.7rem 0">${l}<textarea id="${id}" rows="${r}">${esc(v)}</textarea></label>`,
  chk = (l, id, on, a = "") =>
    `<label class="chk"><input type="checkbox" id="${id}" ${on ? "checked" : ""} ${a}>${l}</label>`;
const dY = (d) => {
  const x = new Date(d * DAY);
  return x.getUTCDate() + " " + M[x.getUTCMonth()] + " " + x.getUTCFullYear();
};
const isoD = (d) => new Date(d * DAY).toISOString().slice(0, 10),
  dOf = (v) => (v ? Math.round(Date.parse(v + "T00:00:00Z") / DAY) : NaN);
const tabs = (l, v, a) =>
  `<div class="tabs"><span class="pill" aria-hidden="true"></span>${l.map(([k, n]) => `<button data-a="${a}" data-i="${k}" aria-pressed="${v == k}">${n}</button>`).join("")}</div>`;
const pageOf = (k, n, size) => cl(U.pgs[k] || 0, 0, Math.max(0, Math.ceil(n / size) - 1));
function pager(k, n, size, what) {
  const last = Math.ceil(n / size) - 1,
    p = pageOf(k, n, size);
  if (n <= size) return n ? `<p class="muted small pgn1">Showing all ${n} ${what}</p>` : "";
  const s = [...new Set([0, p - 1, p, p + 1, last].filter((x) => x >= 0 && x <= last))].sort((a, b) => a - b);
  let o = "",
    was = -1;
  s.forEach((x) => {
    if (x - was == 2) o += pb(k, was + 1, p);
    else if (x - was > 2) o += '<span class="gap" aria-hidden="true">…</span>';
    o += pb(k, x, p);
    was = x;
  });
  return `<div class="pgn" role="navigation" aria-label="Pages of ${what}"><span class="muted">Showing ${(p * size + 1).toLocaleString("en-AU")} to ${Math.min(n, p * size + size).toLocaleString("en-AU")} of ${n.toLocaleString("en-AU")} ${what}</span><div class="row"><button data-a="pg" data-i="${k}:${p - 1}:prev" ${p ? "" : "disabled"}>Previous</button>${o}<button data-a="pg" data-i="${k}:${p + 1}:next" ${p < last ? "" : "disabled"}>Next</button></div></div>`;
}
const pb = (k, x, p) =>
  `<button class="pno" data-a="pg" data-i="${k}:${x}" aria-label="Page ${x + 1}" ${x == p ? 'aria-current="page"' : ""}>${x + 1}</button>`;
const editing = (l) => l.find((x) => x.id == U.edit) || {};
const bad = (m, id, t) => {
  fail(m, t);
  const f = id && $("#" + id);
  if (f) {
    f.setAttribute("aria-invalid", "true");
    f.focus();
    f.addEventListener("input", () => f.removeAttribute("aria-invalid"), { once: true });
  }
  return 2;
};
Object.assign(P, {
  /* ---------- signed out ---------- */
  login() {
    const m = U.am == "in" ? "login" : U.am,
      msg = U.msg
        ? `<div class="note" style="margin-bottom:1rem">${ico("info")}<p>${esc(U.msg)}</p></div>`
        : "",
      t = U.target ? allPeople().find((x) => x.p.id == U.target)?.p : null;
    head("WorkWell", "Wellness that fits around your shift.");
    const f = {
      login: `${H2("Sign in", "login")}${msg}<div class="stackf">${fld("Work email", "li_e", U.le || "", 'type="email" autocomplete="off"')}${fld("Password", "li_p", "", 'type="password" autocomplete="off"')}</div><div class="row">${btn("Sign in", "login", "", "pri")}${btn("Forgot password", "am", "forgot", "txt")}</div>`,
      forgot: `${H2("Reset your password", "email")}${msg}<p>Enter your work email. If it has an account, a reset link goes to the demo inbox.</p><div class="stackf">${fld("Work email", "fo_e", U.le || "", 'type="email" autocomplete="off"')}</div><div class="row">${btn("Send reset link", "forgot", "", "pri")}${btn("Back to sign in", "am", "in", "txt")}</div>`,
      set: `<h2>${t?.pw || t?.demo ? "Choose a new password" : `Welcome, ${esc(t?.first)}`}</h2>${msg}<p>Use at least 10 characters, with a letter and a number. This is a prototype, so don’t use a password you use anywhere else.</p><div class="stackf">${fld("New password", "np1", "", 'type="password" autocomplete="off"')}${fld("Type it again", "np2", "", 'type="password" autocomplete="off"')}</div>${btn("Save password", "setpw", "", "pri")}`,
      code: `<h2>Enter your code</h2>${msg}<p>We sent a 6-digit code to ${esc(t?.email)}. Open the demo inbox to read it.</p><div class="stackf">${fld("Code", "mfc", "", 'inputmode="numeric" maxlength="6" autocomplete="off"')}</div><div class="row">${btn("Continue", "code2", "", "pri")}${btn("Open demo inbox", "box")}${btn("Back", "am", "in", "txt")}</div>`,
    }[m];
    return `<section class="s5">${f}</section><section class="s7"><div class="row between"><h2>Demo accounts</h2>${btn("Open demo inbox", "box", "", "txt")}</div><p class="muted">Password for each: <strong>${DEMOPW}</strong>. Choose one to sign in straight away.</p><ul class="list acl">${demoAccounts()
      .map(
        ({ p, c }) =>
          `<li><button data-a="quick" data-i="${p.id}">${avatar(p.first)}<span><strong>${esc(p.first + " " + p.last)}</strong><small>${p.all ? "All four roles" : p.roles.map((r) => ROLES[r][0]).join(" and ")}${c ? ", " + esc(S.companies.find((x) => x.id == c)?.name) : ""}</small></span></button></li>`,
      )
      .join("")}</ul></section>${boxView()}`;
  },
  /* ---------- account, inbox, prototype notes ---------- */
  acct() {
    const p = me().p,
      e = S.role == "employee";
    head("Your account", p.email);
    return `<section class="mobonly"><h2>More pages</h2><div class="row">${
      ROLES[S.role][1]
        .filter((n) => n[2])
        .map((n) => btn(n[1] == "You" ? "Shift and preferences" : n[1], "go", n[0]))
        .join("") || "<p>Every page is in the menu below.</p>"
    }</div></section><section class="s6">${H2("Password", "login")}<div class="stackf">${fld("Current password", "op", "", 'type="password" autocomplete="off"')}${fld("New password", "np1", "", 'type="password" autocomplete="off"')}${fld("Type it again", "np2", "", 'type="password" autocomplete="off"')}</div>${btn("Change password", "pwsave", "", "pri")}</section><section class="s6"><h2>Sign-in security</h2>${chk("Ask for an email code each time I sign in", "mfa", p.mfa)}<p class="muted">You’re signed out after 30 minutes without activity.</p><div class="row" style="margin-top:1rem">${btn("Sign out", "logout", "", "pri")}${btn("Sign out on every device", "outall")}</div></section>${e ? `<section>${H2("Your data", "privacy")}<p>Your employer can’t see your food, workouts, body details or shifts.</p><div class="row">${btn("Export my data", "exportme")}${U.del ? `<span>Clear all your logs and targets?</span>${btn("Clear my data", "wipe", "", "pri")}${btn("Keep it", "delno", "", "txt")}` : btn("Clear my data", "delask", "", "txt")}</div></section>` : ""}`;
  },
  inbox() {
    const l = inbox(),
      held = (S.inbox[ikey()] || []).length - l.length;
    head("Notifications", held ? `${held} held until your quiet hours end.` : "Reminders, replies and news.");
    return `<section><div class="row between">${H2("Inbox", "push")}${l.some((n) => !n.read) ? btn("Mark all as read", "readall") : ""}</div>${l.length ? `<ul class="list">${l.map((n) => `<li data-k="n${n.id}" class="row between ${n.read ? "" : "unr"}"><span><strong>${esc(n.title)}</strong><br>${esc(n.body)}<br><span class="muted small">${dt(n.t)}, ${hm(n.t)}</span></span>${btn(n.go ? "Open" : n.read ? "Read" : "Mark as read", "read", n.id, "", `aria-label="Open ${esc(n.title)}"`)}</li>`).join("")}</ul>` : "<p>Nothing yet. Reminders, badges, replies and announcements arrive here.</p>"}</section>`;
  },
  about() {
    head("What’s real in this prototype", "What works now, and what comes at launch.");
    return `<section><div class="over"><table><thead><tr><th>Area</th><th>Works here</th><th>At launch</th></tr></thead><tbody>${Object.values(
      INFO,
    )
      .map((i) => `<tr><td><strong>${i[0]}</strong></td><td>${i[1]}</td><td>${i[2]}</td></tr>`)
      .join("")}</tbody></table></div></section>`;
  },
  /* ---------- training ---------- */
  train() {
    const e = E(),
      p = S.programs.find((x) => x.id == e.prog),
      sess = new Set(e.work.filter((w) => w.d > today() - 7).map((w) => w.d)).size,
      t = U.ttab;
    head(
      "Train",
      {
        prog: "Do a session whenever it fits around your shift.",
        find: "Filter by what you have and how you feel.",
        lib: "See how each movement works before you try it.",
        hist: "Everything you’ve logged.",
      }[t],
    );
    const V = {
      prog: () =>
        p
          ? `<section class="s5 deep stack"><h2>${esc(p.title)}</h2><p class="muted">${esc(p.desc)}</p><p style="margin-top:1.2rem"><span class="fig">${cnt(sess, "ss" + wk())}</span></p><p class="muted">sessions in the last seven days. Goal: ${p.days}.</p>${bar(sess, p.days, "sb" + wk())}${weekDots()}<div class="push">${btn(e.paused ? "Resume program" : "Pause program", "pause")}</div></section><section class="s7"><h2>${e.paused ? "Paused" : "This session"}</h2>${
              e.paused
                ? "<p>Your history is saved. Resume when you’re ready.</p>"
                : `<ul class="list">${p.ex
                    .filter((x) => EX[x])
                    .map(exRow)
                    .join("")}</ul>`
            }</section>`
          : `<section><h2>No program yet</h2><p>Pick one that fits around your roster.</p>${btn("Browse programs", "ttab", "find", "pri")}</section>`,
      find: () => {
        const ch = (k, l) =>
          `<div class="chips" role="group" aria-label="${{ lv: "Level", ge: "Gear", dy: "Sessions a week" }[k]}">${l.map(([v, n]) => `<button data-a="pf" data-i="${k}:${v}" aria-pressed="${(U[k] || "") == v}">${n}</button>`).join("")}</div>`;
        return `<section class="finder"><div class="srow"><label class="srch"><span class="vh">Search programs</span>${ico("find")}<input id="pq" type="text" value="${esc(U.q)}" placeholder="Search by name, goal or gear" autocomplete="off"></label><label class="sort"><span class="vh">Sort by</span><select id="p_so">${opt(
          [
            ["", "Recommended"],
            ["short", "Shortest first"],
            ["light", "Fewest sessions"],
            ["az", "A to Z"],
          ],
          U.so,
        )}</select></label><div class="seg" role="group" aria-label="View">${[
          ["list", "List"],
          ["grid", "Cards"],
        ]
          .map(
            ([k, n]) =>
              `<button data-a="pv" data-i="${k}" aria-pressed="${(U.pv || "list") == k}" aria-label="${n} view">${ico(k)}</button>`,
          )
          .join("")}</div></div><div class="frows">${ch("lv", [
          ["", "Any level"],
          ["Beginner", "Beginner"],
          ["Intermediate", "Intermediate"],
          ["Advanced", "Advanced"],
        ])}${ch("ge", [
          ["", "Any gear"],
          ["none", "No gear"],
          ["some", "Dumbbells"],
        ])}${ch("dy", [
          ["", "Any week"],
          ["3", "Up to 3 sessions"],
          ["4", "4 or more"],
        ])}</div></section><div id="plist">${progList(U.q.toLowerCase())}</div>`;
      },
      lib: () => {
        const mu = [...new Set(Object.values(EX).map((x) => x[1]))];
        return `<section><div class="row between"><label style="flex:0 1 280px">Muscle group<select id="x_mu">${opt([["", "All"]].concat(mu.map((m) => [m, m])), U.mu)}</select></label>${inf("video")}</div></section><div class="tiles">${Object.entries(
          EX,
        )
          .filter(([, x]) => !U.mu || x[1] == U.mu)
          .map(
            ([k, x]) =>
              `<div class="tile" data-k="xl${k}">${fig(k)}<h3 style="font-size:1.2rem">${esc(x[0])}</h3><p class="muted small">${esc(x[1])}. ${x[2] == "None" ? "No gear" : esc(x[2])}. ${esc(x[6] || "Beginner")}.</p><p>${esc(x[3])}</p><p class="small"><strong>Safety:</strong> ${esc(x[4])}</p>${vlink(x[5])}</div>`,
          )
          .join("")}</div>`;
      },
      hist: () => {
        const all = e.work.slice().sort((a, b) => b.t - a.t),
          ex = [...new Set(all.map((w) => w.ex))].sort((a, b) => exn(a).localeCompare(exn(b))),
          l = all.filter((w) => !U.hx || w.ex == U.hx),
          n = U.hn,
          pg = pageOf("hist", l.length, n);
        if (!all.length)
          return `<section><h2>No workouts yet</h2><p>Open a session and log an exercise. It will be listed here.</p>${btn("Open my program", "ttab", "prog", "pri")}</section>`;
        return `<section><div class="row between hbar"><div><h2>Your history</h2><p class="muted" style="margin:.2rem 0 0">${all.length} ${all.length == 1 ? "entry" : "entries"} over ${new Set(all.map((w) => w.d)).size} wellness days</p></div><div class="row"><label><span class="vh">Exercise</span><select id="h_x">${opt([["", "All exercises"]].concat(ex.map((x) => [x, exn(x)])), U.hx)}</select></label><label><span class="vh">Rows on each page</span><select id="h_n">${opt(
          [
            [10, "10 a page"],
            [25, "25 a page"],
            [50, "50 a page"],
          ],
          n,
        )}</select></label></div></div>
 <table class="stk"><thead><tr><th>Exercise</th><th>Result</th><th>Date</th><th>Notes</th><th><span class="vh">Actions</span></th></tr></thead><tbody>${l
   .slice(pg * n, pg * n + n)
   .map(
     (w) =>
       `<tr data-k="w${w.id}"><td><strong>${esc(exn(w.ex))}</strong></td><td data-l="Result">${wdesc(w)}</td><td data-l="Date">${dt(w.t).replace(/^(\w{3})\w*/, "$1")}<span class="muted">, ${hm(w.t)}</span></td><td data-l="Notes" class="${w.note ? "" : "mt"}">${w.note ? esc(w.note) : '<span class="muted">None</span>'}</td><td class="n ac">${btn(U.open == "w" + w.id ? "Close" : "Edit", "wedit", w.id, "txt", `aria-label="${U.open == "w" + w.id ? "Close" : "Edit"} ${esc(exn(w.ex))}, ${dt(w.t)}"`)}${btn("Delete", "wdel", w.id, "txt", `aria-label="Delete ${esc(exn(w.ex))}, ${dt(w.t)}"`)}</td></tr>${U.open == "w" + w.id ? `<tr><td colspan="5"><div class="box">${wform(w)}</div></td></tr>` : ""}`,
   )
   .join("")}</tbody></table>${pager("hist", l.length, n, "entries")}</section>`;
      },
    };
    return (
      tabs(
        [
          ["prog", "My program"],
          ["find", "Programs"],
          ["lib", "Exercises"],
          ["hist", "History"],
        ],
        t,
        "ttab",
      ) + V[t]()
    );
  },
  /* ---------- challenges ---------- */
  challenges() {
    const e = E(),
      l = myChs(),
      j = (c) => e.joined.includes(c.id);
    head(
      "Challenges",
      "10 points for a day with a workout, 2 for a day with food logged. Extra entries on the same day don’t add points.",
    );
    const when = (c) =>
        `${dt(c.start * DAY).replace(/^\w+ /, "")} to ${dt(c.end * DAY).replace(/^\w+ /, "")}`,
      who = (c) => (c.scope == "all" ? "Everyone on WorkWell" : esc(C().name)),
      jb = (c, h) =>
        chState(c) == "Ended"
          ? '<span class="tag">Ended</span>'
          : btn(
              j(c) ? "Leave" : "Join challenge",
              "join",
              c.id,
              j(c) ? (h ? "" : "txt") : h ? "hv" : "pri",
              `aria-label="${j(c) ? "Leave" : "Join"} ${esc(c.title)}"`,
            );
    const G = l.filter((c) => c.type == "goal"),
      R0 = l.filter((c) => c.type != "goal"),
      ord = [],
      cls = {};
    while (R0.length || G.length) {
      const r = R0.shift(),
        g = G.shift();
      if (r && g) {
        ord.push(r, g);
        cls[r.id] = "s7";
        cls[g.id] = "s5";
      } else {
        const x = r || g,
          y = r ? R0.shift() : G.shift();
        ord.push(x);
        cls[x.id] = y ? "s6" : "";
        if (y) {
          ord.push(y);
          cls[y.id] = "s6";
        }
      }
    }
    return (
      ord
        .map((c) => {
          const st = chState(c),
            sub = `${esc(c.desc)} ${who(c)}, ${when(c)}.${st != "Running" ? ` ${st}.` : ""}`;
          if (c.type == "goal") {
            const n = Math.min(c.goal, daysOf(e, c.count, c.start, c.end).size);
            return `<section class="${cls[c.id]} deep stack"><div class="row between"><h2>${esc(c.title)}</h2>${jb(c, 1)}</div><p class="muted">${sub} Only you can see your progress.</p><div class="push"><span class="fig">${j(c) ? cnt(n, "g" + c.id + wk()) : 0}</span><p class="muted">of ${c.goal} days</p>${bar(j(c) ? n : 0, c.goal, "gb" + c.id + wk())}</div></section>`;
          }
          const r = table(c);
          return `<section class="${cls[c.id]}"><div class="row between">${H2(esc(c.title), c.id == "c1" || c.id == "c2" ? "sample" : "")}${jb(c)}</div><p class="muted">${sub}</p>${r.length ? race(r.slice(0, 12), c.id) : "<p>No one has joined yet. Be the first.</p>"}${c.type == "points" && j(c) ? chk("Show me on leaderboards", "board", e.board) : ""}</section>`;
        })
        .join("") +
      `<section><h2>Badges</h2><div class="medals" style="margin-top:1.2rem">${S.badges
        .filter((b) => b.live)
        .map(
          (b) =>
            `<div class="medal">${medal(b.name, e.badges[b.name])}<h3>${esc(b.name)}</h3><p class="muted">${e.badges[b.name] ? `Earned ${dt(e.badges[b.name])}` : esc(b.desc)}</p></div>`,
        )
        .join("")}</div></section>`
    );
  },
  /* ---------- community ---------- */
  community() {
    const e = E(),
      k = UK();
    if (S.banned[k]) {
      head("Community", "");
      return "<section><p>You can’t take part in the community at the moment. A moderator has suspended your access.</p></section>";
    }
    if (!e.comm) {
      head("Community", "One shared space for shift workers from every company on WorkWell.");
      return `<section class="s7">${H2("Choose how you appear", "sync")}<p>People see your display name only. Your employer, food log and workouts are never shown here.</p><div style="max-width:360px;margin:1.2rem 0">${fld("Display name", "alias", e.alias, 'maxlength="24"')}</div>${btn("Join community", "cjoin", "", "pri")}</section><section class="s5 deep"><h2>What people are saying</h2>${S.posts
        .filter((p) => !p.gone && !p.rep)
        .slice(0, 2)
        .map((p) => `<p style="margin-top:1.1rem">${esc(p.text)}</p><p class="muted small">${esc(p.who)}</p>`)
        .join("")}</section>`;
    }
    head("Community", `You’re posting as ${esc(e.alias)}. Your employer is hidden.`);
    const lk = S.liked[k] || [],
      fp = S.posts.filter((x) => !x.gone).sort((a, b) => b.t - a.t);
    return `<section class="s8"><label><span class="vh">Write a post</span><textarea id="post" rows="3" maxlength="500" placeholder="How’s your week of shifts going?"></textarea></label><p class="row" style="margin-top:.9rem">${btn("Publish", "post", "", "pri")}${inf("sync")}</p><ul class="list">${fp
      .slice(pageOf("feed", fp.length, 15) * 15, pageOf("feed", fp.length, 15) * 15 + 15)
      .map((x) => {
        const mine = x.by == k,
          l = lk.includes(x.id),
          cm = x.com.filter((c) => !c.gone);
        return `<li class="post" data-k="p${x.id}">${avatar(x.who)}<div><strong>${esc(x.who)}</strong> <span class="muted small">${dt(LT(x.t))}, ${hm(LT(x.t))}</span>${U.open == "e" + x.id ? `<label><span class="vh">Edit post</span><textarea id="edtxt" rows="3">${esc(x.text)}</textarea></label><p>${btn("Save changes", "psave", x.id, "pri")}</p>` : `<p style="font-size:1.08rem">${esc(x.text)}</p>`}<div class="row">${btn(`Support ${x.likes}`, "like", x.id, l ? "hv" : "", `aria-pressed="${l}"`)}${btn(`Comments ${cm.length}`, "open", "c" + x.id)}${mine ? btn("Edit", "open", "e" + x.id, "txt") + btn("Delete", "pdel", x.id, "txt") : x.rep ? '<span class="small muted">Reported to moderators</span>' : btn("Report", "report", x.id, "txt")}</div>${U.open == "c" + x.id ? `<div class="box">${cm.map((c) => `<div class="row between"><p><strong>${esc(c.who)}</strong> ${esc(c.text)}</p>${c.by == k ? btn("Delete", "cdelc", x.id + ":" + c.id, "txt") : c.rep ? '<span class="small muted">Reported</span>' : btn("Report", "creport", x.id + ":" + c.id, "txt", `aria-label="Report comment by ${esc(c.who)}"`)}</div>`).join("") || "<p>No comments yet.</p>"}${fld("Add a comment", "ctext", "", 'maxlength="300"')}<p style="margin-top:.8rem">${btn("Post comment", "comment", x.id, "pri")}</p></div>` : ""}</div></li>`;
      })
      .join(
        "",
      )}</ul>${pager("feed", fp.length, 15, "posts")}</section><section class="s4" style="align-self:start"><h2>Keep it kind</h2><p>Share what works for you. Don’t name employers or workmates, give medical advice or sell things.</p><p>Moderators review anything you report.</p></section>`;
  },
  mod() {
    const q = S.posts
        .filter((p) => p.rep && !p.gone)
        .map((p) => ({ p, x: p, id: p.id }))
        .concat(
          S.posts
            .filter((p) => !p.gone)
            .flatMap((p) =>
              p.com.filter((c) => c.rep && !c.gone).map((c) => ({ p, x: c, c: 1, id: p.id + ":" + c.id })),
            ),
        ),
      bn = Object.entries(S.banned).filter(([, v]) => v);
    head("Moderation", "Moderators see display names, not employers.");
    return `<section><h2>To review</h2><ul class="list">${q.map(({ x, c, id }) => `<li class="post" data-k="q${id}">${avatar(x.who)}<div><strong>${esc(x.who)}</strong> <span class="tag">${c ? "Comment" : "Post"}: ${esc(x.rep)}</span><p style="font-size:1.08rem">${esc(x.text)}</p><div class="row">${btn(c ? "Remove comment" : "Remove post", "mrem", id, "pri")}${btn("Keep it", "mkeep", id)}${btn("Remove and suspend author", "mban", id, "txt")}</div></div></li>`).join("") || "<li>Nothing to review. Reported posts and comments will appear here.</li>"}</ul></section>${bn.length ? `<section><h2>Suspended from the community</h2><ul class="list">${bn.map(([k, v]) => `<li class="row between"><span>${esc(v === true || v === 1 ? S.emp[k]?.alias || "Member" : v)}</span>${btn("Lift suspension", "munban", k)}</li>`).join("")}</ul></section>` : ""}`;
  },
  /* ---------- documents ---------- */
  docs() {
    const k = UK(),
      p = ownerOf(k).p || me().p,
      l = S.docs.filter(
        (d) =>
          (d.scope == "all" || d.scope == S.cid) &&
          (!d.dept || d.dept == p.dept || d.dept == p.team) &&
          (!d.role || p.roles.includes(d.role)),
      );
    head("Documents", `Guides for everyone, plus resources from ${esc(C().name)}.`);
    return `<section><div class="row between"><label style="flex:1 1 260px"><span class="vh">Search documents</span><input id="dq" placeholder="Search documents"></label>${inf("files")}</div><ul class="list">${l.map((d) => `<li data-k="d${d.id}" data-s="${esc((d.title + " " + d.kind).toLowerCase())}"><div class="row between"><span><h3>${esc(d.title)}</h3><span class="muted">${esc(d.kind)}${d.file ? `, ${esc(d.file.name)}` : ""}</span></span>${btn(U.open == d.id ? "Close" : "Open", "dopen", d.id, "", `aria-label="${U.open == d.id ? "Close" : "Open"} ${esc(d.title)}"`)}</div>${U.open == d.id ? `<div class="box">${d.body ? `<p style="white-space:pre-wrap">${esc(d.body)}</p>` : ""}${d.link ? `<p><a href="${esc(d.link)}" target="_blank" rel="noopener noreferrer">Open the link</a></p>` : ""}${d.file && /^image/.test(d.file.type) ? `<div class="ph doc"><img data-file="${d.id}" alt="${esc(d.title)}"><p>This image was added in another browser.</p></div>` : ""}${d.dl ? btn(d.file ? "Download file" : "Download as text", "dfile", d.id) : '<p class="muted small">Viewing only. Downloads are turned off.</p>'}</div>` : ""}</li>`).join("")}</ul></section>`;
  },
  cdocs() {
    return docAdmin(S.cid, "Documents you add here are visible only to your company.");
  },
  sdocs() {
    return docAdmin("all", "Everyone on WorkWell can see these.");
  },
  /* ---------- people and groups ---------- */
  people() {
    return peopleView("You can’t see anyone’s food, workouts or shift details.");
  },
  speople() {
    return peopleView(`Managing ${esc(C().name)}. Switch company at the top.`);
  },
  groups() {
    const c = C(),
      l = S.people[S.cid] || [],
      G = (t, k, names) =>
        `<section class="s6"><h2>${t}</h2><ul class="list">${
          names
            .map((n) => {
              const q = l.filter((p) => p[k] == n).length,
                s = k == "dept" && c.depts.find((d) => d[0] == n),
                id = k + ":" + n;
              return `<li><div class="row between"><span><strong>${esc(n)}</strong><br><span class="muted small">${q} in the directory</span></span><span>${btn("Rename", "edit", "g:" + id, "txt", `aria-label="Rename ${esc(n)}"`)}${q || s ? "" : btn("Delete", "gdel", id, "txt", `aria-label="Delete ${esc(n)}"`)}</span></div>${U.edit == "g:" + id ? `<div class="box row">${fld("New name", "gn", n, 'maxlength="40"')}${btn("Save name", "gren", id, "pri")}</div>` : ""}</li>`;
            })
            .join("") || "<li>None yet.</li>"
        }</ul><div class="row" style="margin-top:1rem;align-items:end">${fld(k == "dept" ? "New department" : "New team", "ga_" + k, "", 'maxlength="40"')}${btn("Add", "gadd", k, "pri", `aria-label="Add ${k == "dept" ? "department" : "team"}"`)}</div></section>`;
    head("Groups", "Use these to organise people, target documents and group reports.");
    return (
      G(
        "Departments",
        "dept",
        depts(c)
          .map((d) => d[0])
          .filter((n) => n != "No department"),
      ) + G("Teams", "team", c.teams)
    );
  },
  /* ---------- challenge, badge and announcement admin ---------- */
  chal() {
    return chalAdmin(S.cid);
  },
  schal() {
    return chalAdmin("all");
  },
  ann() {
    const sup = S.role == "super",
      l = (S.ann || []).filter((a) => (sup ? a.scope == "all" : a.scope == S.cid));
    head(
      "Announcements",
      sup ? "Goes to every employee on WorkWell." : `Goes to every employee at ${esc(C().name)}.`,
    );
    return `<section class="s6">${H2("New announcement", "push")}${fld("Title", "an_t", "", 'maxlength="80"')}${area("Message", "an_b")}${btn("Send announcement", "annsend", "", "pri")}</section><section class="s6"><h2>Sent</h2><ul class="list">${l.map((a) => `<li><strong>${esc(a.title)}</strong><p>${esc(a.body)}</p><span class="muted small">${dt(LT(a.t))}, to ${a.n} ${a.n == 1 ? "person" : "people"}</span></li>`).join("") || "<li>Nothing sent yet.</li>"}</ul></section>`;
  },
  /* ---------- coach ---------- */
  cprog() {
    const p = editing(S.programs);
    head("Programs", "Published programs appear for employees at every company.");
    return `<section><h2>${p.id ? "Edit program" : "New program"}</h2><div class="fields">${fld("Title", "pt", p.title || "")}${sel("Level", "pl", ["Beginner", "Intermediate", "Advanced"], p.level)}${fld("Weeks", "pw", p.weeks || 4, 'type="number" min="1" max="52"')}${fld("Sessions a week", "pd", p.days || 3, 'type="number" min="1" max="7"')}</div>${fld("Description", "pdesc", p.desc || "")}<fieldset><legend><strong>Exercises</strong></legend><div class="two" style="gap:0 1rem">${Object.keys(
      EX,
    )
      .map(
        (k) =>
          `<label class="chk"><input type="checkbox" class="pex" value="${k}" ${p.ex?.includes(k) ? "checked" : ""}>${esc(EX[k][0])}</label>`,
      )
      .join(
        "",
      )}</div></fieldset><div class="row">${btn(p.id ? "Save program" : "Publish program", "psave2", p.id || "", "pri")}${p.id ? btn("Cancel", "edit", p.id, "txt") : ""}</div></section><section><h2>All programs</h2>${pubE(S.programs, "programs")}</section>`;
  },
  cex() {
    const l = Object.entries(S.ex).map(([id, x]) => ({ id, title: x[0], x })),
      x = S.ex[U.edit] || [];
    head("Exercises", "Add movements to the shared library.");
    return `<section>${H2(x[0] ? "Edit exercise" : "New exercise", "video")}<div class="fields">${fld("Name", "x0", x[0] || "")}${fld("Muscle group", "x1", x[1] || "")}${sel("Gear", "x2", ["None", "Dumbbell", "Dumbbells", "Band", "Bench"], x[2])}${sel("Level", "x6", ["Beginner", "Intermediate", "Advanced"], x[6])}</div>${area("Instructions", "x3", x[3] || "", 2)}${area("Safety note", "x4", x[4] || "", 2)}${fld("Video link (optional)", "x5", x[5] || "", 'placeholder="https://"')}<p class="row" style="margin-top:1rem">${btn("Save exercise", "exsave", x[0] ? U.edit : "", "pri")}</p></section><section><h2>Added by coaches</h2><ul class="list">${l.map((q) => `<li class="row between"><strong>${esc(q.title)}</strong>${btn("Edit", "edit", q.id, "", `aria-label="Edit ${esc(q.title)}"`)}</li>`).join("") || `<li>None yet. The library starts with ${Object.keys(EXB).length} built-in exercises.</li>`}</ul></section>`;
  },
  crec() {
    const r = editing(S.recipes);
    head("Recipes", "Nutrition values are for one serve and are labelled as estimates.");
    return `<section>${H2(r.id ? "Edit recipe" : "New recipe", "photos")}<div class="fields">${fld("Title", "rt", r.title || "")}${fld("Minutes", "rm", r.min || 20, 'type="number" min="1"')}${fld("Serves", "rs", r.serves || 2, 'type="number" min="1"')}${sel("Dietary label", "rg", [["", "None"], "Vegetarian", "Vegan", "Dairy free", "Gluten free"], r.tags)}${fld("Protein (g)", "rp", r.p ?? "", 'type="number" min="0"')}${fld("Carbohydrates (g)", "rc", r.c ?? "", 'type="number" min="0"')}${fld("Fat (g)", "rf", r.f ?? "", 'type="number" min="0"')}<label>Photo<input type="file" id="rph" accept="image/*"></label></div>${area("Ingredients, separated by semicolons", "ri", r.ing || "", 2)}${area("Method", "rh", r.how || "", 2)}<p class="muted">Energy is worked out from protein, carbohydrates and fat.</p><div class="row">${btn(r.id ? "Save recipe" : "Publish recipe", "rsave", r.id || "", "pri")}${r.id ? btn("Cancel", "edit", r.id, "txt") : ""}</div></section><section><h2>All recipes</h2>${pubE(S.recipes, "recipes")}</section>`;
  },
  cplans() {
    const p = editing(S.mplans),
      ms =
        p.meals ||
        [
          ["When you wake", "r1"],
          ["Before shift", "r2"],
          ["Mid-shift", "r3"],
          ["After shift", "r7"],
        ].map(([when, r]) => ({ when, r, n: 1 }));
    head("Meal plans", "Recommended plans employees can copy and change.");
    return `<section><h2>${p.id ? "Edit meal plan" : "New meal plan"}</h2><div style="max-width:420px">${fld("Name", "mpn", p.name || "")}</div>${ms
      .map(
        (m, i) =>
          `<div class="fields">${sel("When", "mpw" + i, MEALS, m.when)}${sel(
            "Recipe",
            "mpr" + i,
            S.recipes.filter((r) => r.live || r.id == m.r).map((r) => [r.id, r.title]),
            m.r,
          )}${fld("Serves", "mps" + i, m.n, 'type="number" min="0.5" max="6" step="0.5"')}</div>`,
      )
      .join(
        "",
      )}<div class="row">${btn(p.id ? "Save meal plan" : "Publish meal plan", "mpsave", p.id || "", "pri")}${p.id ? btn("Cancel", "edit", p.id, "txt") : ""}</div></section><section><h2>All meal plans</h2>${pubE(
      S.mplans.map((x) => ({ ...x, title: x.name })),
      "mplans",
    )}</section>`;
  },
});
const pubE = (l, k) =>
  `<ul class="list">${l.map((p) => `<li class="row between" data-k="pu${p.id}"><span><strong>${esc(p.title)}</strong><br><span class="muted">${p.live ? "Published" : "Hidden"}</span></span><span class="row">${btn("Edit", "edit", p.id, "", `aria-label="Edit ${esc(p.title)}"`)}${btn(p.live ? "Hide" : "Publish", "live", k + ":" + p.id, "", `aria-label="${p.live ? "Hide" : "Publish"} ${esc(p.title)}"`)}</span></li>`).join("")}</ul>`;
const boxView = () =>
  U.box
    ? `<section id="obox">${H2("Demo inbox", "email")}<p class="muted">Every email the app would have sent.</p><ul class="list">${
        S.mail
          .slice(0, 15)
          .map(
            (m) =>
              `<li class="row between"><span><strong>${esc(m.subj)}</strong><br><span class="muted small">To ${esc(m.to)}</span><br>${esc(m.body)}</span>${m.kind == "set" ? (m.used ? '<span class="muted">Used</span>' : btn(m.label, "boxact", m.id, "pri")) : ""}</li>`,
          )
          .join("") || "<li>No emails yet. Try “Forgot password”, or invite someone as a company admin.</li>"
      }</ul></section>`
    : "";
function docAdmin(scope, sub) {
  const d = editing(S.docs),
    c = C(),
    l = S.docs.filter((x) => x.scope == scope);
  head("Documents", sub);
  return `<section>${H2(d.id ? "Edit document" : "Add a document", "files")}<div class="fields">${fld("Title", "dt", d.title || "")}${sel("Type", "dk", ["Company resource", "Guide", "Training", "Policy", "Video"], d.kind)}${
    scope == "all"
      ? ""
      : sel(
          "Who can see it",
          "dg",
          [["", "Everyone at the company"]].concat(
            depts(c).map((x) => [x[0], x[0] + " only"]),
            c.teams.map((x) => [x, "Team " + x + " only"]),
          ),
          d.dept,
        )
  }${sel(
    "Role",
    "dr",
    [
      ["", "Any role"],
      ["company", "Company admins only"],
    ],
    d.role,
  )}</div><div class="fields"><label>File<input type="file" id="dfi" accept=".pdf,image/*,.txt,.csv,.docx,.xlsx"></label>${fld("Link (optional)", "dl", d.link || "", 'placeholder="https://"')}</div>${area("Text (optional)", "db", d.body || "")}${chk("Allow downloads", "dd_", d.dl ?? true)}<div class="row">${btn(d.id ? "Save document" : "Add document", "dsave", d.id || "", "pri")}${d.id ? btn("Cancel", "edit", d.id, "txt") : ""}</div></section><section><h2>${scope == "all" ? "Shared documents" : "Your documents"}</h2><ul class="list">${l.map((x) => `<li class="row between" data-k="da${x.id}"><span><strong>${esc(x.title)}</strong><br><span class="muted">${esc(x.kind)}${x.file ? ", " + esc(x.file.name) : ""}. ${x.dept ? esc(x.dept) + " only" : "Everyone"}. Opened ${x.views} ${x.views == 1 ? "time" : "times"}.</span></span><span>${btn("Edit", "edit", x.id, "txt", `aria-label="Edit ${esc(x.title)}"`)}${btn("Remove", "ddel", x.id, "txt", `aria-label="Remove ${esc(x.title)}"`)}</span></li>`).join("") || "<li>No documents yet.</li>"}</ul></section>`;
}
function peopleView(sub) {
  const c = C(),
    all = (S.people[S.cid] ||= []),
    n = (s) => all.filter((p) => p.status == s).length,
    q = U.pq.toLowerCase(),
    f = all.filter(
      (p) =>
        (!U.ps || p.status == U.ps) &&
        (p.first + " " + p.last + " " + p.email + " " + p.dept + " " + p.team + " " + p.eid)
          .toLowerCase()
          .includes(q),
    ),
    pp = 20,
    pg = pageOf("people", f.length, pp),
    dep = depts(c)
      .map((d) => d[0])
      .filter((x) => x != "No department");
  head("People", sub);
  const form = (p) =>
    `<div class="fields">${fld("First name", "e_f", p.first || "")}${fld("Last name", "e_l", p.last || "")}${fld("Work email", "e_e", p.email || "", 'type="email"')}${fld("Employee ID", "e_i", p.eid || "")}${sel("Department", "e_d", [["", "None"]].concat(dep.map((x) => [x, x])), p.dept)}${sel("Team", "e_t", [["", "None"]].concat(c.teams.map((x) => [x, x])), p.team)}</div><fieldset><legend><strong>Roles</strong></legend><div class="row" style="gap:0 1.6rem">${[
      ["employee", "Employee"],
      ["company", "Company admin"],
      ["coach", "Coach"],
    ]
      .map(([k, l]) => chk(l, "e_r_" + k, (p.roles || ["employee"]).includes(k)))
      .join("")}</div></fieldset>`;
  return `<section class="s4 deep stack"><h2>Directory</h2><p style="margin-top:1rem"><span class="fig">${cnt(all.length, "pp" + wk())}</span></p><p class="muted">${all.length == 1 ? "person" : "people"}</p><div class="push"><p>${n("Active")} active</p>${bar(n("Active"), all.length, "pa" + wk())}<p style="margin-top:1rem">${n("Invited")} invited</p>${bar(n("Invited"), all.length, "pi" + wk())}</div></section><section class="s8">${H2("Import from CSV", "email")}<p class="muted">Columns: first_name, last_name, email, and optionally department, employee_id and team. Rows with problems are skipped and the rest still import.</p><div class="fields"><label>Choose a CSV file<input type="file" id="csvf" accept=".csv,text/csv"></label></div>${area("Or paste CSV text", "csv", U.csv, 4)}<p class="row" style="margin-top:.9rem">${btn("Check rows", "ccheck", "", "pri")}${btn("Use sample data", "csample")}</p></section>
 ${
   U.rows
     ? `<section data-k="rows"><div class="row between"><h2>Ready to import</h2>${btn(`Import ${U.rows.filter((r) => !r.err).length} people`, "cimport", "", "pri", U.rows.some((r) => !r.err) ? "" : "disabled")}</div><div class="over"><table><thead><tr><th>Row</th><th>Name</th><th>Email</th><th>Department</th><th>ID</th><th>Team</th><th>Result</th></tr></thead><tbody>${U.rows
         .slice()
         .sort((a, b) => !!b.err - !!a.err || a.n - b.n)
         .slice(0, 40)
         .map(
           (r) =>
             `<tr><td>${r.n}</td><td>${esc(r.v[0] + " " + r.v[1])}</td><td>${esc(r.v[2])}</td><td>${esc(r.v[3])}</td><td>${esc(r.v[4])}</td><td>${esc(r.v[5])}</td><td class="${r.err ? "bad" : "good"}"><strong>${r.err || "Ready"}</strong></td></tr>`,
         )
         .join(
           "",
         )}</tbody></table></div>${U.rows.length > 40 ? `<p class="muted">Showing 40 of ${U.rows.length} rows, problems first.</p>` : ""}</section>`
     : ""
 }
 <section data-k="dir"><div class="row between"><h2>Everyone</h2><div class="row">${btn("Export CSV", "pexp")}${btn(U.edit == "new" ? "Close" : "Add a person", "edit", "new", "pri")}</div></div>${U.edit == "new" ? `<div class="box">${form({})}${btn("Send invitation", "padd1", "", "pri")}</div>` : ""}<div class="fields"><label>Search<input id="ppq" value="${esc(U.pq)}" placeholder="Name, email, department or ID"></label>${sel("Status", "pps", [["", "Any status"], "Active", "Invited", "Deactivated"], U.ps)}</div>${
   f.length
     ? `<div class="over"><table><thead><tr><th>Name</th><th>Department</th><th>Roles</th><th>Status</th><th></th></tr></thead><tbody>${f
         .slice(pg * pp, pg * pp + pp)
         .map(
           (p) =>
             `<tr><td><span class="row" style="flex-wrap:nowrap">${avatar(p.first || "?")}<span><strong>${esc(p.first + " " + p.last)}</strong><br><span class="muted small">${esc(p.email)}</span></span></span></td><td>${esc(p.dept) || "None"}${p.team ? `<br><span class="muted small">${esc(p.team)}</span>` : ""}</td><td>${p.roles.map((r) => ROLES[r][0]).join(", ")}</td><td>${status(p.status)}</td><td class="n" style="white-space:nowrap">${p.status == "Invited" ? btn("Resend", "pinv", p.id, "txt", `aria-label="Resend invitation to ${esc(p.first)}"`) : ""}${btn(U.edit == p.id ? "Close" : "Edit", "edit", p.id, "txt", `aria-label="Edit ${esc(p.first + " " + p.last)}"`)}${btn(p.status == "Deactivated" ? "Reactivate" : "Deactivate", "pact", p.id, "txt", `aria-label="${p.status == "Deactivated" ? "Reactivate" : "Deactivate"} ${esc(p.first + " " + p.last)}"`)}</td></tr>${U.edit == p.id ? `<tr><td colspan="5"><div class="box">${form(p)}${btn("Save person", "psave1", p.id, "pri")}</div></td></tr>` : ""}`,
         )
         .join("")}</tbody></table></div>${pager("people", f.length, pp, "people")}`
     : "<p>No one matches. Change the search, or add a person.</p>"
 }</section>`;
}
function chalAdmin(scope) {
  const c = editing(S.challs),
    t0 = Math.floor(NOW() / DAY),
    own = S.challs.filter((x) => x.scope == scope);
  head("Challenges", scope == "all" ? "These run across every company." : "These run for your company only.");
  return `<section><h2>${c.id ? "Edit challenge" : "New challenge"}</h2><div class="fields">${fld("Title", "ch_t", c.title || "", 'maxlength="60"')}${sel(
    "How it’s ranked",
    "ch_y",
    [
      ["points", "Each person"],
      ["team", "Department totals"],
    ].concat(scope == "all" ? [["company", "Company averages"]] : [], [["goal", "Personal goal, private"]]),
    c.type,
  )}${sel(
    "What counts",
    "ch_c",
    [
      ["both", "Workouts and food logs"],
      ["workout", "Workouts only"],
      ["food", "Food logs only"],
    ],
    c.count,
  )}</div><div class="fields">${fld("Starts", "ch_s", isoD(c.start ?? t0), 'type="date"')}${fld("Ends", "ch_e", isoD(c.end ?? t0 + 27), 'type="date"')}${fld("Days to reach (goal only)", "ch_g", c.goal || 5, 'type="number" min="1" max="60"')}</div>${area("Description and rules", "ch_d", c.desc || "", 2)}<div class="row">${btn(c.id ? "Save challenge" : "Publish challenge", "chsave", c.id || "", "pri")}${c.id ? btn("Cancel", "edit", c.id, "txt") : ""}</div></section><section><h2>${scope == "all" ? "Platform challenges" : "Your challenges"}</h2><ul class="list">${
    own
      .map((x) => {
        const n = joiners(x).length;
        return `<li class="row between" data-k="ca${x.id}"><span><strong>${esc(x.title)}</strong> <span class="tag">${x.live ? chState(x) : "Hidden"}</span><br><span class="muted">${dY(x.start)} to ${dY(x.end)}. ${n} ${n == 1 ? "account has" : "accounts have"} joined.</span></span><span>${btn("Edit", "edit", x.id, "txt", `aria-label="Edit ${esc(x.title)}"`)}${btn(x.live ? "Hide" : "Publish", "clive", x.id, "txt", `aria-label="${x.live ? "Hide" : "Publish"} ${esc(x.title)}"`)}${btn("Delete", "cdel", x.id, "txt", `aria-label="Delete ${esc(x.title)}"`)}</span></li>`;
      })
      .join("") || "<li>None yet. Publish one above.</li>"
  }</ul></section>${
    scope == "all"
      ? `<section class="s6"><h2>New badge</h2><div class="fields">${fld("Name", "bg_n", "", 'maxlength="40"')}${sel(
          "Earned for",
          "bg_k",
          [
            ["workout", "Days with a workout"],
            ["streak", "Days in a row with a workout"],
            ["food", "Days with food logged"],
            ["post", "Community posts"],
          ],
        )}${fld("How many", "bg_c", 10, 'type="number" min="1" max="365"')}</div>${btn("Add badge", "bgadd", "", "pri")}</section><section class="s6"><h2>Badges</h2><ul class="list">${S.badges.map((b) => `<li class="row between"><span><strong>${esc(b.name)}</strong><br><span class="muted">${esc(b.desc)}</span></span>${btn(b.live ? "Hide" : "Show", "bglive", b.id, "txt", `aria-label="${b.live ? "Hide" : "Show"} ${esc(b.name)}"`)}</li>`).join("")}</ul></section>`
      : ""
  }`;
}
/* ---------- training pieces ---------- */
function exRow(x) {
  const n = E().work.some((w) => w.d == today() && w.ex == x),
    e = EX[x],
    o = U.open == "x" + x,
    tm = ["walk", "plank", "hip", "cat"].includes(x);
  return `<li data-k="e${x}"><div class="row between"><span><h3>${esc(e[0])} ${n ? '<span class="tag hv">Logged</span>' : ""}</h3><span class="muted">${esc(e[1])}</span></span>${btn(o ? "Close" : "Open", "open", "x" + x, "", `aria-label="${o ? "Close" : "Open"} ${esc(e[0])}"`)}</div>${
    o
      ? `<div class="box"><div class="exd">${fig(x, 1)}<div><p>${esc(e[3])}</p><p class="muted">${esc(e[4])}</p>${vlink(e[5])}</div></div>${sel(
          "When",
          "w_when",
          Array.from({ length: 14 }, (_, i) => [
            i,
            i ? (i == 1 ? "Yesterday’s wellness day" : dt((today() - i) * DAY)) : "This wellness day",
          ]),
          0,
        )}${wform({ ex: x, sets: tm ? "" : 3, reps: tm ? "" : 10, min: tm ? (x == "walk" ? 20 : 3) : "" })}</div>`
      : ""
  }</li>`;
}
const tile = (p) => {
  const o = U.open == "t" + p.id;
  return `<div class="tile ${o ? "open" : ""}" data-k="g${p.id}"><div class="dots" aria-hidden="true" style="grid-template-columns:repeat(${Math.min(p.weeks, 14)},9px)">${Array.from({ length: Math.min(p.weeks, 14) * p.days }, (_, i) => `<i style="--n:${i % Math.min(p.weeks, 14)}"></i>`).join("")}</div><h3 style="font-size:1.22rem">${esc(p.title)}</h3><p>${esc(p.desc)}</p><p class="muted small">${p.level}. ${p.weeks} weeks, ${p.days} sessions a week. Gear: ${esc(p.gear.toLowerCase())}.</p>${
    o
      ? `<div class="two" style="margin-top:.8rem">${p.ex
          .filter((k) => EX[k])
          .map(
            (k) =>
              `<div class="exd">${fig(k)}<div><h3>${esc(EX[k][0])}</h3><p class="small">${esc(EX[k][3])}</p></div></div>`,
          )
          .join("")}</div>`
      : ""
  }<div class="push row">${E().prog == p.id ? '<span class="tag hv">Your program</span>' : btn("Start program", "pstart", p.id, "pri", `aria-label="Start ${esc(p.title)}"`)}${btn(o ? "Close" : "Details", "open", "t" + p.id, "", `aria-label="${o ? "Close" : "Details of"} ${esc(p.title)}"`)}</div></div>`;
};
const wkpips = (n) =>
  `<span class="pips" role="img" aria-label="${n} sessions a week">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<i class="${Math.floor(((i + 1) * n) / 7) > Math.floor((i * n) / 7) ? "on" : ""}"></i>`).join("")}</span>`;
const prow = (p) => {
  const o = U.open == "t" + p.id,
    mine = E().prog == p.id,
    x = p.ex.filter((k) => EX[k]),
    th = x.find((k) => FIG[k]);
  return `<li class="prow ${mine ? "mine" : ""}" data-k="g${p.id}"><div class="pth" aria-hidden="true">${th ? `<svg viewBox="0 0 100 100">${pose(FIG[th][0], FIG[th][1], 0.55)}</svg>` : ico("train")}</div><div class="pin2"><div class="row" style="gap:.3rem .7rem"><h3>${esc(p.title)}</h3>${mine ? '<span class="tag hv">Your program</span>' : ""}</div><p>${esc(p.desc)}</p><ul class="meta"><li>${ico("cal")}${p.weeks} weeks</li><li>${ico("rep")}${x.length} ${x.length == 1 ? "exercise" : "exercises"}</li><li>${ico("train")}${p.gear == "None" ? "No gear" : esc(p.gear)}</li></ul></div><div class="pwk"><span class="tag">${esc(p.level)}</span>${wkpips(p.days)}<span class="small muted">${p.days} sessions a week</span></div><div class="pac">${mine ? btn("Open", "ttab", "prog", "hv", 'aria-label="Open your program"') : btn("Start", "pstart", p.id, "pri", `aria-label="Start ${esc(p.title)}"`)}${btn(o ? "Close" : "Details", "open", "t" + p.id, "txt", `aria-expanded="${o}" aria-label="${o ? "Close details of" : "Details of"} ${esc(p.title)}"`)}</div>${o ? `<div class="pdt two">${x.map((k) => `<div class="exd">${fig(k)}<div><h3>${esc(EX[k][0])}</h3><p class="small muted">${esc(EX[k][1])}</p><p class="small">${esc(EX[k][3])}</p></div></div>`).join("")}</div>` : ""}</li>`;
};
function progList(q) {
  const all = S.programs.filter((p) => p.live),
    l = all.filter(
      (p) =>
        (p.title + p.desc + p.level + p.gear + p.ex.map(exn)).toLowerCase().includes(q) &&
        (!U.lv || p.level == U.lv) &&
        (!U.ge || (p.gear == "None") == (U.ge == "none")) &&
        (!U.dy || (U.dy == "3" ? p.days <= 3 : p.days >= 4)),
    ),
    c =
      {
        short: (a, b) => a.weeks - b.weeks,
        light: (a, b) => a.days - b.days,
        az: (a, b) => a.title.localeCompare(b.title),
      }[U.so] || ((a, b) => (b.id == E().prog) - (a.id == E().prog)),
    on = q || U.lv || U.ge || U.dy,
    n = 8,
    pg = pageOf("prog", l.length, n),
    v = l
      .slice()
      .sort(c)
      .slice(pg * n, pg * n + n);
  return `<div class="row between cnt"><span aria-live="polite"><strong>${l.length}</strong> ${l.length == 1 ? "program" : "programs"}${on ? ` of ${all.length}` : ""}</span>${on ? btn("Clear search and filters", "pclear", "", "txt") : ""}</div>${!l.length ? `<section class="none"><h2>No programs match</h2><p>Try fewer filters, or search for something broader like “back” or “dumbbells”.</p>${btn("Clear search and filters", "pclear", "", "pri")}</section>` : U.pv == "grid" ? `<div class="tiles">${v.map(tile).join("")}</div>` : `<section class="plist"><ul>${v.map(prow).join("")}</ul></section>`}${pager("prog", l.length, n, "programs")}`;
}
/* ---------- food pieces ---------- */
const vday = () => today() - U.day;
function foodList() {
  const q = (U.fq || "").toLowerCase(),
    l = E()
      .custom.concat(FOODS)
      .filter((f) => f.name.toLowerCase().includes(q) || (f.code && f.code == q));
  return (
    l
      .slice(0, q ? 12 : 5)
      .map(
        (f) =>
          `<li data-k="fd${f.id}"><div class="row between" style="flex-wrap:nowrap"><span><strong>${esc(f.name)}</strong> <span class="muted">${esc(f.serve)}</span><br><span class="muted small">${en(f.cal)}. Protein ${f.p} g, carbs ${f.c} g, fat ${f.f} g. ${esc(f.src)}.</span></span>${btn(U.open == f.id ? "Close" : "Add", "fopen", f.id, "", `aria-label="${U.open == f.id ? "Close" : "Add"} ${esc(f.name)}"`)}</div>${U.open == f.id ? `<div class="box"><div class="fields">${fld("Serves", "fqty", 1, 'type="number" min="0.25" max="20" step="0.25"')}<label>Meal<select id="fmeal">${opt(MEALS, "Mid-shift")}</select></label></div>${btn("Log food", "flog", f.id, "pri")}</div>` : ""}</li>`,
      )
      .join("") || "<li>No match. Add it as your own food below.</li>"
  );
}
Object.assign(EAT, {
  log() {
    const e = E(),
      d = vday(),
      l = e.food.filter((f) => f.d == d),
      cal = sum(l, "cal"),
      g = e.target;
    return `<section class="s7">${H2("Add food", "foods")}<label><span class="vh">Search foods</span><input id="fq" value="${esc(U.fq || "")}" autocomplete="off" placeholder="Search foods"></label><ul class="list" id="flist">${foodList()}</ul></section><section class="s5"><div class="row between" style="flex-wrap:nowrap"><button class="sq2" data-a="day" data-i="1" aria-label="Earlier day" ${U.day > 29 ? "disabled" : ""}>${ico("chev", "l")}</button><h2 style="text-align:center;margin:0">${U.day ? dt(d * DAY) : "This wellness day"}</h2><button class="sq2" data-a="day" data-i="-1" aria-label="Later day" ${U.day ? "" : "disabled"}>${ico("chev", "r")}</button></div><p style="margin-top:1rem"><span class="fig sm">${cnt(cal, "lc" + wk() + e.unit, "en")}</span></p><p class="muted">${g ? `of ${en(g.cal)}` : "logged"}</p>${g ? bar(cal, g.cal, "lb" + wk()) : ""}${
      l.length
        ? `<ul class="list">${l
            .slice()
            .sort((a, b) => b.t - a.t)
            .map(
              (f) =>
                `<li class="row between" data-k="l${f.id}"><span><strong>${esc(f.name)}</strong><br><span class="muted small">${en(f.cal * f.q)}. ${f.meal}${U.day ? "" : ", " + hm(f.t)}</span></span><span class="row"><label><span class="vh">Serves of ${esc(f.name)}</span><input style="width:76px;margin:0" type="number" min="0.25" max="20" step="0.25" value="${f.q}" id="q${f.id}" data-c="fq" data-i="${f.id}"></label>${btn("Delete", "fdel", f.id, "txt", `aria-label="Delete ${esc(f.name)}"`)}</span></li>`,
            )
            .join("")}</ul>`
        : "<p>Nothing logged. Add food and it goes on this day.</p>"
    }</section>
 <section class="s5 deep">${H2("Barcode", "scan")}${scan ? `<div class="cam"><video id="cam" playsinline muted></video><i></i></div><p>Camera is on. Hold the barcode inside the frame.</p>${btn("Stop camera", "scanoff", "", "hv")}` : `<div class="row"><button class="hv" data-a="scan" data-i="">${ico("cam")} Scan with camera</button><label class="fbtn">Scan a photo<input type="file" id="bph" accept="image/*" class="vh"></label></div>`}${U.scanMsg ? `<p style="margin-top:1rem">${esc(U.scanMsg)}</p>` : ""}<div class="row" style="align-items:end;margin-top:1.1rem"><label style="flex:1 1 170px">Or type the number<input id="code" inputmode="numeric" maxlength="13"></label>${btn("Look up", "code")}</div><p style="margin-top:.8rem">${btn(U.sb ? "Hide sample barcode" : "Show a sample barcode", "sb", "", "txt")}</p>${U.sb ? `<div class="sbc">${eanSVG(FOODS.find((f) => f.code).code)}</div>` : ""}</section>
 <section class="s7"><h2>Your own food</h2>${U.newCode ? `<p class="muted">For barcode ${U.newCode}.</p>` : ""}<div class="fields">${fld("Name", "cfn")}${fld("Serving", "cfs", "1 serve")}</div><div class="fields">${fld("Protein (g)", "cfp", "", 'type="number" min="0"')}${fld("Carbs (g)", "cfc", "", 'type="number" min="0"')}${fld("Fat (g)", "cff", "", 'type="number" min="0"')}</div>${btn("Save food", "cfadd")}</section>`;
  },
  plans() {
    const e = E(),
      fav = e.favs;
    const pl = (p, mine) => {
        const rs = p.meals.map((m) => ({ m, r: S.recipes.find((r) => r.id == m.r) })).filter((x) => x.r),
          f = fav.includes(p.id);
        return `<section class="${mine ? "" : "s6"}" data-k="mp${p.id}"><div class="row between">${mine ? `<label style="flex:1 1 220px"><span class="vh">Plan name</span><input class="pn" id="pn${p.id}" data-c="pname" data-i="${p.id}" value="${esc(p.name)}" maxlength="50"></label>` : `<h2>${esc(p.name)}</h2>`}<div class="row">${btn(f ? "Saved" : "Save to favourites", "fav", p.id, f ? "hv" : "", `aria-pressed="${f}" aria-label="Favourite ${esc(p.name)}"`)}${mine ? btn("Delete plan", "mdel", p.id, "txt") : btn("Copy and edit", "mcopy", p.id)}</div></div><p>${en(rs.reduce((a, x) => a + x.r.cal * x.m.n, 0))} a day. Protein ${Math.round(rs.reduce((a, x) => a + x.r.p * x.m.n, 0))} g.</p><ul class="list">${rs
          .map(
            ({ m, r }) =>
              `<li class="row between">${
                mine
                  ? `<div class="fields" style="flex:1 1 380px;margin:0"><label>When<select data-c="mw" data-i="${p.id}:${m.id}" id="mw${m.id}">${opt(MEALS, m.when)}</select></label><label>Recipe<select data-c="mr" data-i="${p.id}:${m.id}" id="mr${m.id}">${opt(
                      S.recipes.filter((x) => x.live || x.id == m.r).map((x) => [x.id, x.title]),
                      m.r,
                    )}</select></label><label>Serves<input type="number" min="0.5" max="6" step="0.5" value="${m.n}" data-c="mn" data-i="${p.id}:${m.id}" id="mn${m.id}"></label></div>`
                  : `<span><strong>${m.when}</strong><br>${esc(r.title)}, ${en(r.cal * m.n)}</span>`
              }<span>${btn("Log meal", "mlog", r.id + ":" + m.n + ":" + m.when, "", `aria-label="Log ${esc(r.title)}"`)}${mine ? btn("Remove", "mrm", p.id + ":" + m.id, "txt", `aria-label="Remove ${esc(r.title)}"`) : ""}</span></li>`,
          )
          .join("")}</ul>${mine ? btn("Add a meal", "madd", p.id) : ""}</section>`;
      },
      F = (l) => l.slice().sort((a, b) => fav.includes(b.id) - fav.includes(a.id));
    return (
      F(e.plans)
        .map((p) => pl(p, 1))
        .join("") +
      F(S.mplans.filter((p) => p.live))
        .map((p) => pl(p, 0))
        .join("")
    );
  },
  recipes() {
    return `<div class="row between" style="padding:0 4px"><span></span>${inf("photos")}</div><div class="tiles">${S.recipes
      .filter((r) => r.live)
      .map((r) => {
        const o = U.open == r.id,
          T = r.p * 4 + r.c * 4 + r.f * 9 || 1;
        return `<div class="tile ${o ? "open" : ""}" data-k="r${r.id}"><div class="ph">${r.photo ? `<img data-file="${r.id}" alt="${esc(r.title)}">` : ""}${dish(r)}</div><h3 style="font-size:1.22rem">${esc(r.title)}</h3><p class="muted">${r.min} minutes, serves ${r.serves}${r.tags ? `. ${esc(r.tags)}` : ""}</p><div class="split" aria-hidden="true"><i class="dot p" style="flex:${(r.p * 4) / T};width:auto;height:auto;margin:0"></i><i class="dot c" style="flex:${(r.c * 4) / T};width:auto;height:auto;margin:0"></i><i class="dot f" style="flex:${(r.f * 9) / T};width:auto;height:auto;margin:0"></i></div><p class="small">Protein ${r.p} g, carbs ${r.c} g, fat ${r.f} g</p>${
          o
            ? `<div class="box two"><div><h3>Ingredients</h3><ul>${r.ing
                .split(";")
                .filter((x) => x.trim())
                .map((i) => `<li>${esc(i.trim())}</li>`)
                .join(
                  "",
                )}</ul></div><div><h3>Method</h3><p>${esc(r.how)}</p><p class="muted small">${esc(r.src)}, per serve.</p>${btn("Log one serve", "mlog", r.id + ":1:Snack", "pri")}</div></div>`
            : ""
        }<div class="push row between"><strong>${en(r.cal)}</strong>${btn(o ? "Close" : "Open", "open", r.id, "", `aria-label="${o ? "Close" : "Open"} ${esc(r.title)}"`)}</div></div>`;
      })
      .join("")}</div>`;
  },
});
/* ================= actions ================= */
const splitId = (i) => {
  const [a, b] = i.split(":"),
    p = S.posts.find((x) => x.id == a);
  return [p, b ? p?.com.find((c) => c.id == b) : p];
};
const upsert = (l, id, o) => {
  const x = l.find((y) => y.id == id);
  if (x) Object.assign(x, o);
  else l.unshift({ id: uid(), live: 1, ...o });
  U.edit = null;
  return !!x;
};
const pwOK = (a, b) =>
  a.length < 10 || !/[a-z]/i.test(a) || !/\d/.test(a)
    ? "Use at least 10 characters, with a letter and a number"
    : a != b
      ? "The two passwords don’t match"
      : "";
const checkPw = async (p, v) => (p.pw ? (await hash(v, p.id)) == p.pw : !!p.demo && v == DEMOPW);
const readPerson = () => {
  const f = val("e_f"),
    l = val("e_l"),
    e = val("e_e"),
    roles = ["employee", "company", "coach"].filter((r) => $("#e_r_" + r).checked);
  if (!f || !l) return (bad("Enter a first and last name", "e_f"), null);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return (bad("Enter a valid work email", "e_e"), null);
  if (!roles.length) return (bad("Choose at least one role"), null);
  return { first: f, last: l, email: e, eid: val("e_i"), dept: val("e_d"), team: val("e_t"), roles };
};
const taken = (e, id) => allPeople().some((x) => x.p.id != id && x.p.email.toLowerCase() == e.toLowerCase());
const who = (i) => (S.people[S.cid] || []).find((p) => p.id == i);
Object.assign(A, {
  note() {
    noteClose(1);
    return 2;
  },
  rsask() {
    U.rs = 1;
    dp();
    return 2;
  },
  rsno() {
    U.rs = 0;
    dp();
    return 2;
  },
  am(i) {
    U.am = i;
    U.msg = "";
    return 1;
  },
  quick(i) {
    signIn(i);
    return 1;
  },
  box() {
    U.box = !U.box;
    U.demo = 0;
    if (S.auth && U.box) {
      U.page = "inbox2";
    }
    if (!S.auth) {
      render();
      $("#obox")?.scrollIntoView({ behavior: "smooth" });
      return 2;
    }
    U.page = "mailbox";
    return 1;
  },
  boxact(i) {
    const m = S.mail.find((x) => x.id == i);
    if (!m || m.used) return 2;
    U.mailId = i;
    S.auth = null;
    U.target = m.uid;
    U.am = "set";
    U.msg = "";
    U.box = 0;
    return 1;
  },
  login() {
    const e = val("li_e").toLowerCase(),
      v = $("#li_p").value,
      t = ((S.tries ||= {})[e] ||= { n: 0, u: 0 });
    U.le = e;
    if (t.u > Date.now())
      return (
        fail(
          `Too many tries. Wait ${Math.ceil((t.u - Date.now()) / 1000)} seconds, then try again.`,
          "Sign-in is locked",
        ),
        2
      );
    const x = allPeople().find((y) => y.p.email.toLowerCase() == e);
    (async () => {
      const ok = x && (await checkPw(x.p, v));
      if (!ok) {
        t.n++;
        if (t.n >= 5) {
          t.u = Date.now() + 6e4;
          t.n = 0;
          return bad("Too many tries. Wait 60 seconds, then try again.", "", "Sign-in is locked");
        }
        return x?.p.status == "Invited"
          ? bad("Accept your invitation first. It’s in the demo inbox.", "", "You can’t sign in yet")
          : bad("That email and password don’t match. Check them and try again.", "li_p", "Sign-in failed");
      }
      okay();
      t.n = 0;
      if (x.p.status == "Deactivated")
        return fail("Your account has been deactivated. Contact your company admin.", "You can’t sign in", 1);
      if (x.c && !S.companies.find((c) => c.id == x.c).on)
        return fail("Your company’s access is paused. Contact your company admin.", "You can’t sign in", 1);
      if (x.p.mfa) {
        U.target = x.p.id;
        U.code = { v: code6(), u: Date.now() + 6e5, n: 0 };
        mail(x.p.email, "Your sign-in code", `Your code is ${U.code.v}. It works for 10 minutes.`);
        U.am = "code";
        U.msg = "";
      } else {
        signIn(x.p.id);
      }
      render(1);
    })();
    return 2;
  },
  code2() {
    const c = U.code;
    if (!c || c.u < Date.now() || c.n >= 5) {
      U.am = "in";
      U.msg = "";
      fail("That code has expired. Sign in again for a new one.", "Code not accepted");
      return 1;
    }
    c.n++;
    if (val("mfc") != c.v)
      return bad("That code isn’t right. Check the demo inbox and try again.", "mfc", "Code not accepted");
    okay();
    U.code = null;
    signIn(U.target);
    return 1;
  },
  forgot() {
    const e = val("fo_e").toLowerCase(),
      x = allPeople().find((y) => y.p.email.toLowerCase() == e);
    if (!/@/.test(e)) return bad("Enter your work email", "fo_e");
    if (x && x.p.status != "Deactivated")
      mail(
        x.p.email,
        "Reset your WorkWell password",
        "Choose a new password using the button. If you didn’t ask for this, ignore it.",
        { kind: "set", uid: x.p.id, label: "Reset password" },
      );
    U.am = "in";
    U.msg = "If that email has an account, a reset link is in the demo inbox.";
    U.box = 1;
    return 1;
  },
  setpw() {
    const a = $("#np1").value,
      er = pwOK(a, $("#np2").value);
    if (er) return bad(er, "np1", "Password not saved");
    const x = allPeople().find((y) => y.p.id == U.target);
    hash(a, x.p.id).then((h) => {
      x.p.pw = h;
      x.p.sess = (x.p.sess || 1) + 1;
      if (x.p.status == "Invited") x.p.status = "Active";
      const m = S.mail.find((q) => q.id == U.mailId);
      if (m) m.used = 1;
      notify(
        x.p.key || x.p.id,
        "security",
        "Password changed",
        "If this wasn’t you, contact your company admin.",
      );
      signIn(x.p.id);
      toast("Password saved. You’re signed in.");
      render(1);
    });
    return 2;
  },
  logout() {
    S.auth = null;
    U.am = "in";
    U.msg = "You’re signed out.";
    return 1;
  },
  outall() {
    const p = me().p;
    p.sess = (p.sess || 1) + 1;
    S.auth = null;
    U.am = "in";
    U.msg = "You’re signed out on every device.";
    return 1;
  },
  pwsave() {
    const p = me().p,
      o = $("#op").value,
      a = $("#np1").value,
      er = pwOK(a, $("#np2").value);
    (async () => {
      if (!(await checkPw(p, o))) return bad("Your current password isn’t right", "op");
      if (er) return bad(er, "np1");
      p.pw = await hash(a, p.id);
      p.sess++;
      S.auth.sess = p.sess;
      notify(ikey(), "security", "Password changed", "If this wasn’t you, contact your company admin.");
      toast("Password changed. Other devices are signed out.");
      render();
    })();
    return 2;
  },
  read(i) {
    const n = (S.inbox[ikey()] || []).find((x) => x.id == i);
    n.read = 1;
    if (n.go) {
      U.page = n.go;
      return 1;
    }
  },
  readall() {
    inbox().forEach((n) => (n.read = 1));
  },
  delask() {
    U.del = 1;
  },
  delno() {
    U.del = 0;
  },
  wipe() {
    const k = UK(),
      e = S.emp[k];
    S.emp[k] = {
      ...newEmp(e.name, false),
      alias: e.alias,
      comm: e.comm,
      favs: [],
      seen: {},
      pref: e.pref,
      tz: e.tz,
      bInit: 1,
    };
    S.inbox[k] = [];
    U.del = 0;
    toast("Your logs and targets are cleared");
  },
  exportme() {
    const p = me().p,
      e = E();
    saveFile(
      "workwell-my-data.json",
      JSON.stringify(
        { account: { name: p.first + " " + p.last, email: p.email, company: C().name }, ...e },
        null,
        2,
      ),
    );
    return 2;
  },
  ttab(i) {
    U.ttab = i;
    U.open = "";
    U.pgs = {};
    return 1;
  },
  pg(i) {
    const [k, n] = i.split(":");
    U.pgs[k] = Math.max(0, +n);
    U.open = "";
    setTimeout(() => {
      const t = document.querySelector("#main .pgn")?.closest("section,#plist"),
        y = t?.getBoundingClientRect().top;
      if (y < 0) scrollTo({ top: scrollY + y - 16, behavior: RM.matches ? "auto" : "smooth" });
    }, 30);
  },
  pf(i) {
    const [k, v] = i.split(":");
    U[k] = v;
    U.pgs = {};
    U.open = "";
  },
  pv(i) {
    U.pv = i;
    U.open = "";
  },
  pclear() {
    U.q = U.lv = U.ge = U.dy = "";
    U.pgs = {};
    U.open = "";
  },
  fig(k) {
    playFig(k);
    return 2;
  },
  wlog(x) {
    const w = wread(),
      e = E(),
      o = +val("w_when") || 0;
    if (!wok(w)) return bad("Enter sets and reps, minutes or distance");
    const d = today() - o;
    if (e.work.some((q) => q.ex == x && q.d == d && (o || q.t == NOW()) && wdesc(q) == wdesc(w)))
      return bad("You’ve already logged this. Edit it in your history instead.");
    e.work.push({ id: uid(), ex: x, ...w, t: NOW() - o * DAY, d });
    U.open = "";
    U.pgs = {};
    toast(exn(x) + " logged" + (o ? " for " + dt(d * DAY) : ""));
  },
  day(i) {
    U.day = cl(U.day + +i, 0, 30);
  },
  flog(i) {
    const f = E()
        .custom.concat(FOODS)
        .find((x) => x.id == i),
      q = num("fqty");
    if (!(q > 0 && q <= 20)) return bad("Enter between 0.25 and 20 serves", "fqty");
    const m = mkFood(E(), f, q, val("fmeal"), NOW() - U.day * DAY);
    m.d = vday();
    E().food.push(m);
    toast(f.name + " logged" + (U.day ? " for " + dt(vday() * DAY) : ""));
    U.open = "";
    U.fq = "";
    U.scanMsg = "";
  },
  fdel(i) {
    E().food = E().food.filter((x) => x.id != i);
    toast("Food deleted");
  },
  code() {
    const c = val("code");
    if (!/^\d{13}$/.test(c) || ean(c.slice(0, 12)) != c)
      return bad("That isn’t a valid 13-digit barcode. Check the number and try again.", "code");
    found(c);
    return 2;
  },
  scan() {
    startScan();
    return 2;
  },
  scanoff() {
    stopScan();
  },
  sb() {
    U.sb = !U.sb;
  },
  cfadd() {
    const n = val("cfn"),
      p = num("cfp"),
      c = num("cfc"),
      f = num("cff");
    if (!n || ![p, c, f].every((x) => x >= 0 && x <= 500))
      return bad("Enter a name, and protein, carbs and fat from 0 to 500 g");
    const id = uid();
    E().custom.unshift({
      id,
      name: n,
      serve: val("cfs") || "1 serve",
      p,
      c,
      f,
      cal: Math.round(p * 4 + c * 4 + f * 9),
      src: "Entered by you",
      code: U.newCode || "",
    });
    U.newCode = "";
    U.scanMsg = "";
    U.fq = n;
    U.open = id;
    toast(n + " saved");
  },
  mcopy(i) {
    const p = clone(S.mplans.find((x) => x.id == i));
    p.id = uid();
    p.name = "My " + p.name.toLowerCase();
    p.meals.forEach((m) => (m.id = uid()));
    E().plans.unshift(p);
    toast("Plan copied. You can edit it now.");
    return 1;
  },
  fav(i) {
    const f = E().favs,
      k = f.indexOf(i);
    k < 0 ? f.push(i) : f.splice(k, 1);
  },
  join(i) {
    const e = E(),
      h = e.joined.includes(i);
    if (!h && !myChs().some((c) => c.id == i && chState(c) != "Ended"))
      return bad("That challenge isn’t open to you");
    e.joined = h ? e.joined.filter((x) => x != i) : [...e.joined, i];
    toast(h ? "You’ve left the challenge" : "You’ve joined the challenge");
  },
  cjoin() {
    const a = val("alias");
    if (a.length < 3) return bad("Choose a display name with at least 3 characters", "alias");
    if (Object.entries(S.emp).some(([k, e]) => k != UK() && e.alias.toLowerCase() == a.toLowerCase()))
      return bad("Someone already uses that name. Choose another.", "alias");
    E().alias = a;
    E().comm = true;
    return 1;
  },
  post() {
    const t = val("post");
    if (!t) return bad("Write something first", "post");
    S.posts.push({ id: uid(), who: E().alias, t: S.now, text: t, likes: 0, by: UK(), com: [] });
    toast("Published");
  },
  psave(i) {
    const t = val("edtxt"),
      p = S.posts.find((x) => x.id == i);
    if (!t) return bad("A post can’t be empty");
    if (p.by != UK()) return 2;
    p.text = t;
    U.open = "";
    toast("Changes saved");
  },
  pdel(i) {
    const p = S.posts.find((x) => x.id == i);
    if (p.by == UK()) {
      p.gone = 1;
      toast("Post deleted");
    }
  },
  like(i) {
    const l = (S.liked[UK()] ||= []),
      p = S.posts.find((x) => x.id == i),
      h = l.indexOf(i);
    if (h < 0) {
      l.push(i);
      p.likes++;
      if (p.by && p.by != UK())
        notify(p.by, "community", E().alias + " supported your post", p.text.slice(0, 80), "community");
    } else {
      l.splice(h, 1);
      p.likes--;
    }
  },
  report(i) {
    S.posts.find((p) => p.id == i).rep = "Reported by a member";
    toast("Reported. A moderator will review it.");
  },
  creport(i) {
    splitId(i)[1].rep = "Reported by a member";
    toast("Reported. A moderator will review it.");
  },
  cdelc(i) {
    const c = splitId(i)[1];
    if (c.by == UK()) c.gone = 1;
  },
  comment(i) {
    const t = val("ctext"),
      p = S.posts.find((x) => x.id == i);
    if (!t) return bad("Write a comment first", "ctext");
    p.com.push({ id: uid(), who: E().alias, text: t, by: UK() });
    if (p.by && p.by != UK())
      notify(p.by, "community", E().alias + " commented on your post", t.slice(0, 80), "community");
  },
  mrem(i) {
    const [, x] = splitId(i);
    x.gone = 1;
    log("Removed content by " + x.who);
    toast("Removed");
  },
  mkeep(i) {
    const [, x] = splitId(i);
    delete x.rep;
    log("Kept content by " + x.who);
    toast("Kept");
  },
  mban(i) {
    const [, x] = splitId(i);
    if (x.by) S.banned[x.by] = x.who;
    x.gone = 1;
    S.posts.forEach((p) => {
      if (p.who == x.who) p.gone = 1;
      p.com.forEach((c) => {
        if (c.who == x.who) c.gone = 1;
      });
    });
    log("Suspended " + x.who + " from the community");
    toast(x.who + " suspended");
  },
  munban(k) {
    delete S.banned[k];
    log("Lifted a community suspension");
    toast("Suspension lifted");
  },
  dopen(i) {
    const o = U.open != i;
    U.open = o ? i : "";
    if (o) {
      const d = S.docs.find((x) => x.id == i);
      d.views++;
      if (S.role == "employee") E().seen[i] = 1;
    }
  },
  dfile(i) {
    const d = S.docs.find((x) => x.id == i);
    if (!d.dl) return 2;
    (async () => {
      if (!d.file)
        return saveFile(
          d.title.replace(/[^\w ]+/g, "") + ".txt",
          d.title + "\n\n" + d.body + (d.link ? "\n" + d.link : ""),
        );
      const b = await fget(d.id);
      b
        ? saveFile(d.file.name, b)
        : fail("This file was added in another browser, so it can’t be opened here", "File not available");
    })();
    return 2;
  },
  dsave(i) {
    const t = val("dt"),
      b = val("db"),
      l = val("dl"),
      f = $("#dfi").files[0],
      ex = S.docs.find((x) => x.id == i);
    if (!t) return bad("Add a title", "dt");
    if (l && !/^https:\/\/\S+$/.test(l)) return bad("Links need to start with https://", "dl");
    if (!b && !l && !f && !ex?.file) return bad("Add a file, a link or some text");
    if (f && f.size > 5e6) return bad("That file is over 5 MB. Choose a smaller one.", "dfi");
    if (f && !/^(application\/pdf|image\/|text\/|application\/vnd\.openxmlformats)/.test(f.type))
      return bad("Choose a PDF, image, text, Word or Excel file", "dfi");
    const id = ex?.id || uid(),
      o = {
        title: t,
        kind: val("dk"),
        body: b,
        link: l,
        dept: val("dg"),
        role: val("dr"),
        dl: $("#dd_").checked,
      };
    (async () => {
      if (f) {
        try {
          await fput(id, f);
        } catch (e) {
          return bad("That file couldn’t be stored in this browser");
        }
        o.file = { name: f.name, type: f.type };
      }
      if (ex) Object.assign(ex, o);
      else S.docs.push({ id, scope: S.role == "super" ? "all" : S.cid, views: 0, ...o });
      U.edit = null;
      log((ex ? "Edited" : "Added") + " document “" + t + "”");
      toast(ex ? "Document saved" : "Document added");
      render();
    })();
    return 2;
  },
  ddel(i) {
    const d = S.docs.find((x) => x.id == i);
    S.docs = S.docs.filter((x) => x != d);
    log("Removed document “" + d.title + "”");
    toast("Document removed");
  },
  edit(i) {
    U.edit = U.edit == i ? null : i;
    if (U.edit && !/^g:|^new$/.test(i) && !["people", "speople", "comps"].includes(U.page)) {
      render();
      window.scrollTo({ top: 0, behavior: RM.matches ? "auto" : "smooth" });
      $("#main input")?.focus({ preventScroll: true });
      return 2;
    }
  },
  padd1() {
    const o = readPerson();
    if (!o) return 2;
    if (taken(o.email)) return bad("Someone already uses that email", "e_e");
    const p = person(o.first, o.last, o.email, o.dept, "Invited", { ...o, src: "new" });
    S.people[S.cid].push(p);
    invite(p);
    log("Invited " + o.first + " " + o.last);
    U.edit = null;
    toast("Invitation sent to the demo inbox");
  },
  psave1(i) {
    const p = who(i),
      o = readPerson();
    if (!o) return 2;
    if (taken(o.email, i)) return bad("Someone already uses that email", "e_e");
    if (p.id == S.auth.id && !o.roles.includes("company") && p.roles.includes("company"))
      return bad("You can’t remove your own admin role");
    const r = p.roles.join() != o.roles.join();
    Object.assign(p, o);
    log((r ? "Changed roles for " : "Edited ") + o.first + " " + o.last);
    U.edit = null;
    toast("Person saved");
  },
  pact(i) {
    const p = who(i);
    if (p.id == S.auth.id) return bad("You can’t deactivate yourself");
    p.status = p.status == "Deactivated" ? (p.pw || p.demo ? "Active" : "Invited") : "Deactivated";
    p.sess = (p.sess || 1) + 1;
    log(`${p.status == "Deactivated" ? "Deactivated" : "Reactivated"} ${p.first} ${p.last}`);
    toast(p.status == "Deactivated" ? p.first + " can no longer sign in" : p.first + " can sign in again");
  },
  pinv(i) {
    invite(who(i));
    toast("Invitation sent to the demo inbox");
  },
  pexp() {
    saveFile(
      "workwell-people.csv",
      csv([
        ["first_name", "last_name", "email", "department", "employee_id", "team", "roles", "status"],
        ...(S.people[S.cid] || []).map((p) => [
          p.first,
          p.last,
          p.email,
          p.dept,
          p.eid,
          p.team,
          p.roles.join(" "),
          p.status,
        ]),
      ]),
    );
    log("Exported the people list");
    return 2;
  },
  ccheck(_, s) {
    if (!s) U.csv = $("#csv").value;
    const r = csvParse(U.csv.replace(/^\uFEFF/, "")),
      h = (r.shift() || []).map((x) => x.toLowerCase().replace(/\s+/g, "_")),
      ix = [
        ["first_name"],
        ["last_name"],
        ["email", "email_address"],
        ["department"],
        ["employee_id", "company_employee_identifier"],
        ["team", "group", "group/team"],
      ].map((k) => h.findIndex((x) => k.includes(x)));
    U.rows = null;
    if (ix.slice(0, 3).some((x) => x < 0))
      return void fail("The first row needs first_name, last_name and email", "File not checked");
    if (!r.length) return void fail("There are no rows under the headings", "File not checked");
    if (r.length > 500) return void fail("Import up to 500 rows at a time", "File not checked");
    const have = new Set(allPeople().map((x) => x.p.email.toLowerCase())),
      here = new Set((S.people[S.cid] || []).map((p) => p.email.toLowerCase())),
      seen2 = new Set();
    U.rows = r.map((x, i) => {
      const v = ix.map((j) => (j < 0 ? "" : x[j] || "")),
        m = v[2].toLowerCase();
      let err = "";
      if (!v[0] || !v[1]) err = "Name is missing";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) err = "Email isn’t valid";
      else if (here.has(m)) err = "Already in your directory";
      else if (have.has(m)) err = "Email is used by another account";
      else if (seen2.has(m)) err = "Repeated in this file";
      if (!err) seen2.add(m);
      return { n: i + 2, v, err };
    });
  },
  cimport() {
    const ok = U.rows.filter((r) => !r.err),
      sk = U.rows.length - ok.length,
      c = C();
    ok.forEach(({ v }) => {
      const p = person(v[0], v[1], v[2], v[3], "Invited", { eid: v[4], team: v[5], src: "new" });
      S.people[S.cid].push(p);
      if (v[5] && !c.teams.includes(v[5])) c.teams.push(v[5]);
    });
    ok.slice(0, 20).forEach(({ v }) => invite(S.people[S.cid].find((p) => p.email == v[2])));
    log(`Imported ${ok.length} employees, skipped ${sk}`);
    U.rows = null;
    U.csv = "";
    toast(
      `${ok.length} imported, ${sk} skipped` +
        (ok.length > 20 ? ". The first 20 invitations are in the demo inbox. Use Resend for the rest." : ""),
    );
  },
  gadd(k) {
    const n = val("ga_" + k),
      c = C();
    if (!n) return bad("Enter a name", "ga_" + k);
    const l = k == "dept" ? depts(c).map((d) => d[0]) : c.teams;
    if (l.some((x) => x.toLowerCase() == n.toLowerCase())) return bad("That name is already used", "ga_" + k);
    (k == "dept" ? c.xd : c.teams).push(n);
    log("Added " + (k == "dept" ? "department " : "team ") + n);
    toast(n + " added");
  },
  gren(i) {
    const [k, ...o] = i.split(":"),
      old = o.join(":"),
      n = val("gn"),
      c = C();
    if (!n) return bad("Enter a name", "gn");
    if (n != old && (k == "dept" ? depts(c).map((d) => d[0]) : c.teams).includes(n))
      return bad("That name is already used", "gn");
    c.depts.forEach((d) => {
      if (k == "dept" && d[0] == old) d[0] = n;
    });
    const l = k == "dept" ? c.xd : c.teams,
      x = l.indexOf(old);
    if (x >= 0) l[x] = n;
    S.people[S.cid].forEach((p) => {
      if (p[k] == old) p[k] = n;
    });
    S.docs.forEach((d) => {
      if (d.scope == S.cid && d.dept == old) d.dept = n;
    });
    U.edit = null;
    log("Renamed " + old + " to " + n);
    toast("Renamed");
  },
  gdel(i) {
    const [k, ...o] = i.split(":"),
      n = o.join(":"),
      c = C();
    if (k == "dept") c.xd = c.xd.filter((x) => x != n);
    else c.teams = c.teams.filter((x) => x != n);
    log("Deleted " + n);
    toast(n + " deleted");
  },
  chsave(i) {
    const t = val("ch_t"),
      s = dOf(val("ch_s")),
      e = dOf(val("ch_e")),
      y = val("ch_y"),
      g = num("ch_g"),
      sc = S.role == "super" ? "all" : S.cid;
    if (!t) return bad("Add a title", "ch_t");
    if (!(e >= s)) return bad("The end date needs to be on or after the start", "ch_e");
    if (y == "goal" && !(g >= 1 && g <= e - s + 1))
      return bad("The goal can’t be more days than the challenge runs", "ch_g");
    const was = upsert(S.challs, i, {
      title: t,
      desc: val("ch_d"),
      scope: sc,
      type: y,
      count: val("ch_c"),
      start: s,
      end: e,
      goal: g,
    });
    if (!was)
      keysAt(sc).forEach((k) =>
        notify(
          k,
          "challenge",
          "New challenge: " + t,
          val("ch_d") || "Join from the Challenges page.",
          "challenges",
        ),
      );
    log((was ? "Edited" : "Published") + " challenge “" + t + "”");
    toast(was ? "Challenge saved" : "Challenge published");
  },
  cdel(i) {
    const c = S.challs.find((x) => x.id == i);
    S.challs = S.challs.filter((x) => x != c);
    log("Deleted challenge “" + c.title + "”");
    toast("Challenge deleted");
  },
  clive(i) {
    const c = S.challs.find((x) => x.id == i);
    c.live = c.live ? 0 : 1;
  },
  bgadd() {
    const n = val("bg_n"),
      k = val("bg_k"),
      c = num("bg_c");
    if (!n || !(c >= 1)) return bad("Add a name and a number", "bg_n");
    if (S.badges.some((b) => b.name.toLowerCase() == n.toLowerCase()))
      return bad("That name is already used", "bg_n");
    const d = {
      workout: `Log a workout on ${c} wellness days`,
      streak: `Log a workout ${c} wellness days in a row`,
      food: `Log food on ${c} wellness days`,
      post: `Publish ${c} posts`,
    }[k];
    S.badges.push({
      id: uid(),
      name: n,
      desc: d,
      kind: k,
      n: c,
      ic: { workout: 0, streak: 1, food: 2, post: 4 }[k],
      live: 1,
    });
    log("Added badge “" + n + "”");
    toast("Badge added");
  },
  bglive(i) {
    const b = S.badges.find((x) => x.id == i);
    b.live = b.live ? 0 : 1;
  },
  annsend() {
    const t = val("an_t"),
      b = val("an_b"),
      sc = S.role == "super" ? "all" : S.cid;
    if (!t || !b) return bad("Add a title and a message", "an_t");
    const k = keysAt(sc);
    k.forEach((x) => notify(x, "news", t, b));
    (S.ann ||= []).unshift({ id: uid(), title: t, body: b, t: S.now, scope: sc, n: k.length });
    log("Sent announcement “" + t + "”");
    toast(`Sent to ${k.length} ${k.length == 1 ? "person" : "people"}`);
  },
  rexp() {
    try {
      const c = C(),
        d = API.engagement(c.id, U.mr);
      saveFile(
        "workwell-report.csv",
        csv([
          [
            "month",
            "people",
            "activated",
            "active",
            "did_a_workout",
            "in_a_challenge",
            "community",
            "documents",
          ],
          ...d.months
            .filter(Boolean)
            .map((m) => [
              mName(m.month, 1),
              m.people,
              m.activated,
              m.active,
              m.workout,
              m.challenge,
              m.community,
              m.docs,
            ]),
          [],
          ["department", "people", "active", "did_a_workout", "in_a_challenge"],
          ...d.departments.map((x) =>
            x.suppressed
              ? [x.name, "Hidden: small group"]
              : [x.name, x.people, x.active, x.workout, x.challenge],
          ),
        ]),
      );
      log("Exported a report");
    } catch (e) {
      fail("The report couldn’t be exported. Try again.");
    }
    return 2;
  },
  psave2(i) {
    const t = val("pt"),
      x = [...document.querySelectorAll(".pex:checked")].map((q) => q.value),
      w = num("pw"),
      d = num("pd");
    if (!t || !x.length || !(w >= 1 && w <= 52) || !(d >= 1 && d <= 7))
      return bad("Add a title, at least one exercise, 1 to 52 weeks and 1 to 7 sessions", "pt");
    const was = upsert(S.programs, i, {
      title: t,
      desc: val("pdesc"),
      level: val("pl"),
      weeks: w,
      days: d,
      gear: x.some((k) => EX[k][2] != "None") ? "Dumbbells" : "None",
      ex: x,
    });
    log((was ? "Edited" : "Published") + " program “" + t + "”");
    toast(was ? "Program saved" : "Program published");
  },
  exsave(i) {
    const v = [0, 1, 2, 3, 4, 5, 6].map((k) => val("x" + k));
    if (!v[0] || !v[1] || !v[3]) return bad("Add a name, muscle group and instructions", "x0");
    if (v[5] && !/^https:\/\/\S+$/.test(v[5])) return bad("Links need to start with https://", "x5");
    S.ex[i || uid()] = v;
    useEx();
    U.edit = null;
    log("Saved exercise “" + v[0] + "”");
    toast("Exercise saved");
  },
  rsave(i) {
    const t = val("rt"),
      p = num("rp"),
      c = num("rc"),
      f = num("rf"),
      m = num("rm"),
      s = num("rs"),
      ph = $("#rph").files[0];
    if (!t || ![p, c, f].every((x) => x >= 0) || !(m > 0) || !(s > 0) || !val("ri") || !val("rh"))
      return bad("Fill in every field to publish", "rt");
    const id = i || uid(),
      ex = S.recipes.find((r) => r.id == id),
      o = {
        title: t,
        min: m,
        serves: s,
        p,
        c,
        f,
        cal: Math.round(p * 4 + c * 4 + f * 9),
        tags: val("rg"),
        ing: val("ri"),
        how: val("rh"),
        src: "Coach estimate",
      };
    (async () => {
      if (ph)
        try {
          const b = await createImageBitmap(ph),
            k = Math.min(1, 900 / Math.max(b.width, b.height)),
            cv = document.createElement("canvas");
          cv.width = b.width * k;
          cv.height = b.height * k;
          cv.getContext("2d").drawImage(b, 0, 0, cv.width, cv.height);
          await fput(id, await new Promise((y) => cv.toBlob(y, "image/webp", 0.85)));
          o.photo = 1;
        } catch (e) {
          return bad("That photo couldn’t be read. Try another.", "rph");
        }
      if (ex) Object.assign(ex, o);
      else S.recipes.unshift({ id, live: true, ...o });
      U.edit = null;
      log((ex ? "Edited" : "Published") + " recipe “" + t + "”");
      toast(ex ? "Recipe saved" : "Recipe published");
      render();
    })();
    return 2;
  },
  mpsave(i) {
    const n = val("mpn"),
      meals = [];
    if (!n) return bad("Add a name", "mpn");
    for (let k = 0; $("#mpw" + k); k++)
      meals.push({ id: uid(), when: val("mpw" + k), r: val("mpr" + k), n: cl(num("mps" + k) || 1, 0.5, 6) });
    const was = upsert(S.mplans, i, { name: n, meals });
    log((was ? "Edited" : "Published") + " meal plan “" + n + "”");
    toast(was ? "Meal plan saved" : "Meal plan published");
  },
  live(i) {
    const [k, d] = i.split(":"),
      p = S[k].find((x) => x.id == d);
    p.live = !p.live;
    log((p.live ? "Published" : "Hid") + " “" + (p.title || p.name) + "”");
  },
  csave2(i) {
    const c = S.companies.find((x) => x.id == i),
      n = val("en");
    if (!n) return bad("Enter a name", "en");
    c.name = n;
    c.tz = val("etz");
    U.edit = null;
    log("Edited company " + n);
    toast("Company saved");
  },
});
A.box = () => {
  U.demo = 0;
  if (!S.auth) {
    U.box = !U.box;
    render();
    $("#obox")?.scrollIntoView({ behavior: "smooth" });
    return 2;
  }
  U.page = "mailbox";
  return 1;
};
XP.push("mailbox");
P.mailbox = () => {
  head("Demo inbox", "Every email the app would have sent.");
  U.box = 1;
  const v = boxView();
  U.box = 0;
  return v;
};
{
  const g = A.go;
  A.go = (i) => {
    stopScan();
    U.edit = null;
    U.del = 0;
    U.day = 0;
    U.scanMsg = "";
    U.pq = "";
    U.ps = "";
    U.pgs = {};
    okay();
    return g(i);
  };
  const t = A.tab;
  A.tab = (i) => {
    stopScan();
    U.day = 0;
    return t(i);
  };
  const r = A.reset;
  A.reset = () => {
    const a = S.auth,
      was = S;
    r();
    U.rs = 0;
    Object.assign(U, {
      ttab: "prog",
      am: "in",
      edit: null,
      pg: 0,
      pq: "",
      ps: "",
      day: 0,
      lv: "",
      ge: "",
      dy: "",
      mu: "",
      pgs: {},
      hn: 10,
      hx: "",
      pv: "list",
      q: "",
      so: "",
    });
    S.auth =
      a && allPeople().some((x) => x.p.id == a.id && x.p.status == "Active") ? { ...a, sess: 1 } : null;
    S.ann = [];
    useEx();
    was.posts.forEach((p) => {
      if (!S.posts.some((q) => q.id == p.id)) S.posts.push({ ...p, gone: 1 });
    });
    Object.keys(was.emp).forEach((k) => {
      if (!S.emp[k]) S.emp[k] = newEmp(was.emp[k].name, false);
    });
    S = norm(S);
    return 1;
  };
}
document.addEventListener("change", async (e) => {
  const t = e.target,
    map = { p_so: "so", x_mu: "mu", pps: "ps", h_n: "hn", h_x: "hx" };
  if (map[t.id]) {
    U[map[t.id]] = t.id == "h_n" ? +t.value : t.value;
    U.pgs = {};
    render();
  } else if (t.id == "mfa") {
    me().p.mfa = t.checked;
    save();
    toast(t.checked ? "You’ll need an email code next time" : "Email codes are off");
  } else if (t.id == "real") {
    S.real = t.checked;
    if (S.real) S.now = Date.now() + 10 * H;
    render();
  } else if (t.dataset.c == "pname") {
    const p = E().plans.find((x) => x.id == t.dataset.i);
    if (t.value.trim()) p.name = t.value.trim();
    save();
    toast("Plan renamed");
  } else if (t.id == "bph" && t.files[0]) {
    try {
      const b = await createImageBitmap(t.files[0]),
        k = Math.min(1, 1400 / Math.max(b.width, b.height)),
        cv = document.createElement("canvas");
      cv.width = b.width * k;
      cv.height = b.height * k;
      cv.getContext("2d").drawImage(b, 0, 0, cv.width, cv.height);
      const c = await decode(cv);
      if (c && ean(c.slice(0, 12)) == c) found(c);
      else {
        U.scanMsg = "";
        render();
        fail("No barcode found in that photo. Get closer, keep it flat and try again.", "Nothing scanned");
      }
    } catch (x) {
      U.scanMsg = "";
      render();
      fail("That photo couldn’t be scanned. Type the number instead.", "Nothing scanned");
    }
  }
});
let sq;
document.addEventListener("input", (e) => {
  if (e.target.id == "ppq") {
    U.pq = e.target.value;
    U.pgs = {};
    clearTimeout(sq);
    sq = setTimeout(render, 250);
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key == "Enter" && !dd) {
    const b = {
      li_p: "login",
      li_e: "login",
      fo_e: "forgot",
      mfc: "code2",
      np2: S.auth ? "" : "setpw",
      code: "code",
    }[e.target.id];
    if (b) {
      e.preventDefault();
      const r = run(b);
      if (r !== 2) render(r === 1);
    }
  }
});
["pointerdown", "keydown"].forEach((n) =>
  addEventListener(n, () => S.auth && (S.auth.seen = Date.now()), { passive: true }),
);
setInterval(() => {
  if (S.auth && Date.now() - S.auth.seen > 18e5) render(1);
}, 3e4);
SL.push("ann");
S.ann ||= [];
