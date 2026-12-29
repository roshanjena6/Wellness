/* ---------- analytics adapter: same shapes as the proposed API, filled with sample data ---------- */
const LAST = 23,
  mi = (t) => {
    const d = new Date(t);
    return (d.getUTCFullYear() - 2025) * 12 + d.getUTCMonth();
  },
  mName = (m, y) => M[m % 12] + (y ? " " + (2025 + Math.floor(m / 12)) : "");
const endMonth = () => Math.min(LAST, mi(S.now));
function hist0(c, d, m) {
  const x = c.since == LAST ? 1 : (m - c.since) / (LAST - c.since),
    w = m == LAST ? 0 : Math.sin(m * 1.7 + d[1]) * 0.045,
    r = (v, lo) => Math.max(0, cl((v / d[1]) * (lo + (1 - lo) * x) + (w * v) / d[1])),
    n = Math.round(d[1] * (0.62 + 0.38 * x ** 0.8)),
    act = Math.min(n, Math.round(n * r(d[2], 0.5))),
    a = Math.min(act, Math.round(n * r(d[3], 0.55)));
  return {
    people: n,
    activated: act,
    active: a,
    workout: Math.min(a, Math.round(a * (0.62 + 0.14 * x + w))),
    challenge: Math.min(a, Math.round(n * r(d[5], 0.4))),
    community: Math.min(a, Math.round(n * r(d[6], 0.4))),
    docs: Math.min(a, Math.round(n * r(d[7], 0.45))),
  };
}
/* people added in this prototype are counted live on top of the sample figures */
const hist = (c, d, m) => {
  const b = d[1]
      ? hist0(c, d, m)
      : { people: 0, activated: 0, active: 0, workout: 0, challenge: 0, community: 0, docs: 0 },
    x = m == endMonth() ? liveCount(c, d[0]) : null;
  if (x) KEYS.forEach((k) => (b[k] += x[k]));
  return b;
};
const KEYS = ["people", "activated", "active", "workout", "challenge", "community", "docs"],
  add = (l) =>
    l.filter(Boolean).reduce((s, x) => {
      KEYS.forEach((k) => (s[k] = (s[k] || 0) + x[k]));
      return s;
    }, {});
const API = {
  /* GET /v1/companies/{companyId}/analytics/engagement?months=6&compare=previous */
  engagement(cid, n) {
    if (S.role != "company" || !myComps().some((c) => c.id == cid)) throw Error("403");
    const c = S.companies.find((x) => x.id == cid),
      to = endMonth(),
      from = to - n + 1,
      rng = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i),
      all = rng(from - n, to).filter((m) => m >= c.since),
      ds = depts(c),
      big = ds.filter(
        (d) =>
          hist(c, d, to).people >= c.min &&
          all.every((m) => !hist(c, d, m).people || hist(c, d, m).people >= c.min),
      ),
      row = (m) => (m < c.since || !big.length ? null : { month: m, ...add(big.map((d) => hist(c, d, m))) });
    return {
      from,
      to,
      minGroup: c.min,
      months: rng(from, to).map(row),
      previous: from - n >= c.since ? rng(from - n, from - 1).map(row) : null,
      departments: ds.map((d) =>
        big.includes(d) ? { name: d[0], ...hist(c, d, to) } : { name: d[0], suppressed: true },
      ),
    };
  },
  /* GET /v1/platform/analytics/overview?months=6&compare=previous */
  overview(n) {
    if (S.role != "super" || !myRoles().includes("super")) throw Error("403");
    const to = endMonth(),
      from = to - n + 1,
      cs = S.companies,
      tot = (m) => {
        const l = cs.filter((c) => c.since <= m),
          h = l.flatMap((c) =>
            depts(c)
              .filter((d) => hist(c, d, to).people >= c.min && hist(c, d, m).people >= 5)
              .map((d) => hist(c, d, m)),
          );
        return {
          month: m,
          companies: l.length,
          added: cs.filter((c) => c.since == m).length,
          employees: l.reduce((s, c) => s + depts(c).reduce((q, d) => q + hist(c, d, m).people, 0), 0),
          ...(h.length ? { base: add(h).people, mau: add(h).active } : { base: 0, mau: 0 }),
        };
      };
    const r = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => tot(a + i));
    return {
      from,
      to,
      months: r(from, to),
      previous: from - n >= 2 ? r(from - n, from - 1) : null,
      companies: cs.map((c) => {
        const b = depts(c).filter((d) => hist(c, d, to).people >= c.min);
        return b.length
          ? { name: c.name, ...add(b.map((d) => hist(c, d, to))) }
          : { name: c.name, none: true };
      }),
    };
  },
};
const Q = {};
function query(key, fn) {
  if (U.data != "ok") return { st: U.data };
  if (Q[key]) return Q[key];
  const q = (Q[key] = { st: "loading" });
  setTimeout(() => {
    try {
      q.data = fn();
      q.st = "ok";
    } catch (e) {
      q.st = "error";
    }
    if (U.page == "reports" || U.page == "xrep") render();
  }, 480);
  return q;
}
/* ---------- chart components ---------- */
const CH = {},
  det = new Set(),
  num0 = (v) => Math.round(v).toLocaleString("en-AU"),
  pct = (v) => Math.round(v) + "%";
const tick = (mx) => {
  const s = mx / 4 || 1,
    p = 10 ** Math.floor(Math.log10(s)),
    k = [1, 2, 2.5, 5, 10].find((x) => x * p >= s) * p;
  return Math.max(1, k);
};
const sw = (s) =>
  s.line
    ? `<i class="ln ${s.dash ? "ds" : ""}" style="border-color:${s.c}"></i>`
    : `<i style="background:${s.c};box-shadow:inset 0 0 0 1px ${s.c == "var(--chart-3)" ? "var(--chart-edge)" : "transparent"}"></i>`;
function chart(o) {
  const st = o.st || (U.data != "ok" ? U.data : "ok"),
    top = `<section class="chart ${o.cls || ""}" data-k="ch${o.id}" aria-label="${esc(o.title)}"><h2>${o.title}</h2><p class="muted">${o.desc}</p>`;
  if (st == "loading")
    return (
      top +
      `<div class="skel" role="status"><span class="vh">Loading ${esc(o.title)}</span>${[45, 70, 55, 85, 62, 92].map((h) => `<i style="height:${h}%"></i>`).join("")}</div></section>`
    );
  if (st == "error")
    return (
      top +
      `<div class="state"><h3>This chart didn’t load</h3><p>Your data is safe. Try again, or check your connection.</p>${btn("Try again", "retry", o.id)}</div></section>`
    );
  const none = st == "empty" || !o.series.some((s) => s.v.some((v) => v));
  if (none)
    return (
      top +
      `<div class="state"><h3>${o.et || "Nothing to show yet"}</h3><p>${o.empty || "This fills in once there’s activity in the dates you’ve chosen."}</p></div></section>`
    );
  CH[o.id] = o;
  const f = o.fmt || num0,
    cv = `<div class="cv" data-cv="${o.id}" id="cv-${o.id}" tabindex="0" role="group" aria-roledescription="chart" aria-label="${esc(o.title)}. ${esc(o.sum || "")} Use the arrow keys to read each point." ${o.h ? `style="height:${o.h}px"` : ""}></div>`;
  const tb =
    o.type == "donut"
      ? `<thead><tr><th>${o.xl}</th><th class="n">${o.yl}</th></tr></thead><tbody>${o.labels.map((l, i) => `<tr><td>${esc(l)}</td><td class="n">${f(o.series[0].v[i])}</td></tr>`).join("")}</tbody>`
      : `<thead><tr><th>${o.xl}</th>${o.series.map((s) => `<th class="n">${esc(s.n)}</th>`).join("")}</tr></thead><tbody>${o.labels.map((l, i) => `<tr><td>${esc((o.full || o.labels)[i])}</td>${o.series.map((s) => `<td class="n">${s.v[i] == null ? "No data" : f(s.v[i])}</td>`).join("")}</tr>`).join("")}</tbody>`;
  const tt = o.type == "donut" ? o.series[0].v.reduce((a, b) => a + b, 0) : 0,
    lg =
      o.type == "donut"
        ? `<ul class="lg">${o.labels.map((l, i) => `<li>${sw({ c: o.cols[i] })}<span>${esc(l)}</span><b>${o.leg ? o.leg(i) : pct((o.series[0].v[i] / tt) * 100)}</b></li>`).join("")}</ul>`
        : o.series.length > 1 || o.target
          ? `<ul class="lg">${o.series.map((s) => `<li>${sw({ ...s, line: o.type == "line" })}${esc(s.n)}</li>`).join("")}${o.target ? `<li>${sw({ line: 1, dash: 1, c: "var(--color-text)" })}${o.target.n}</li>` : ""}</ul>`
          : "";
  return (
    top +
    (o.type == "donut" ? `<div class="dn">${cv}${lg}</div>` : lg + cv) +
    `<details data-det="${o.id}" ${det.has(o.id) ? "open" : ""}><summary>View as a table</summary><div class="over"><table>${tb}</table></div></details></section>`
  );
}
const prev = {};
function drawCharts() {
  document.querySelectorAll("[data-cv]").forEach((el) => {
    const o = CH[el.dataset.cv],
      key = o.id + S.cid,
      was = prev[key],
      now = o.series.map((s) => s.v),
      same = was && was.length == now.length && was[0].length == now[0].length;
    prev[key] = now;
    if ((same && JSON.stringify(was) == JSON.stringify(now)) || !live()) return paint(el, o, now, 1);
    const go = () =>
      tween(0, 1, { duration: same ? 0.6 : 1, ease: [0.22, 0.8, 0.2, 1] }, (t) => {
        if (el.isConnected)
          paint(
            el,
            o,
            now.map((a, i) =>
              a.map((v, j) =>
                v == null
                  ? null
                  : o.type == "line" || o.type == "area"
                    ? same
                      ? lerp(was[i][j] ?? v, v, t)
                      : v
                    : lerp(same ? was[i][j] || 0 : 0, v, t),
              ),
            ),
            same ? 1 : t,
          );
      });
    paint(
      el,
      o,
      now.map((a) => a.map((v) => (v == null ? null : o.type == "line" || o.type == "area" ? v : 0))),
      same ? 1 : 0,
    );
    if (el.getBoundingClientRect().top < innerHeight) go();
    else {
      const s = MO.inView(el, () => {
        go();
        s();
      });
    }
  });
}
function paint(el, o, V, t) {
  const W = el.clientWidth,
    H0 = el.clientHeight,
    f = o.fmt || num0;
  let g = "",
    G;
  if (!W) return;
  if (o.type == "donut") {
    const R = Math.min(W, H0) / 2 - 4,
      r = R * 0.66,
      cx = W / 2,
      cy = H0 / 2,
      T = o.series[0].v.reduce((a, b) => a + b, 0);
    let a = -Math.PI / 2;
    V[0].forEach((v, i) => {
      const b = a + Math.min(v / T, 0.99999) * Math.PI * 2,
        lg = b - a > Math.PI ? 1 : 0,
        P0 = (q, z) => `${(cx + Math.cos(q) * z).toFixed(1)} ${(cy + Math.sin(q) * z).toFixed(1)}`;
      if (v > 0)
        g += `<path data-ix="${i}" d="M${P0(a, R)}A${R} ${R} 0 ${lg} 1 ${P0(b, R)}L${P0(b, r)}A${r} ${r} 0 ${lg} 0 ${P0(a, r)}Z" fill="${o.cols[i]}" stroke="var(--color-surface)" stroke-width="3"/>`;
      a = b;
    });
    g += `<text class="v" x="${cx}" y="${cy + 2}" text-anchor="middle" style="font-size:25px;font-weight:660;letter-spacing:-.04em">${o.mid}</text><text x="${cx}" y="${cy + 22}" text-anchor="middle">${o.midl}</text>`;
    G = { n: o.labels.length, pt: () => [cx, cy - R * 0.4] };
  } else if (o.type == "hbar") {
    const mx = o.max || Math.max(...o.series.flatMap((s) => s.v)),
      rh = H0 / o.labels.length,
      ns = o.series.length,
      bh = Math.min(15, (rh - 34) / ns - 4);
    o.labels.forEach((l, i) => {
      const y = i * rh + 16;
      g += `<text class="v" x="0" y="${y}" style="font-size:14px">${esc(l)}</text>`;
      o.series.forEach((s, k) => {
        const yy = y + 10 + k * (bh + 4),
          v = V[k][i],
          w = ((W - 58) * (v || 0)) / mx;
        g += `<rect x="0" y="${yy}" width="${W - 58}" height="${bh}" rx="5" fill="var(--color-track)" opacity=".55"/>${v == null ? "" : `<rect x="0" y="${yy}" width="${Math.max(0, w)}" height="${bh}" rx="5" fill="${s.c}" ${s.c == "var(--chart-3)" ? 'stroke="var(--chart-edge)"' : ""}/>`}<text class="v" x="${W}" y="${yy + bh - 2}" text-anchor="end">${v == null ? "None" : f(v)}</text>`;
      });
    });
    G = { n: o.labels.length, rh, pt: (i) => [Math.min(W * 0.5, 260), i * rh + 20] };
  } else {
    const l = o.pad || 44,
      r = 10,
      tp = 30,
      b = 44,
      n = o.labels.length,
      mx0 = Math.max(...o.series.flatMap((s) => s.v.map((v) => v || 0)), o.target ? o.target.v : 0),
      k = o.max ? o.max / 4 : tick(mx0),
      mx = o.max || Math.ceil(mx0 / k) * k || k,
      Y = (v) => tp + (H0 - tp - b) * (1 - v / mx),
      bw = (W - l - r) / n,
      X = (i) => l + (i + 0.5) * bw,
      ev = Math.ceil(n / Math.max(1, Math.floor((W - l - r) / 44)));
    for (let v = 0; v <= mx + 1e-6; v += k)
      g += `<line x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--color-border)" ${v ? 'stroke-dasharray="3 5"' : ""}/><text x="${l - 10}" y="${Y(v) + 4}" text-anchor="end">${f(v)}</text>`;
    g +=
      `<text x="0" y="12">${o.yl}</text><text x="${l + (W - l - r) / 2}" y="${H0 - 2}" text-anchor="middle">${o.xl}</text>` +
      o.labels
        .map((x, i) =>
          (n - 1 - i) % ev
            ? ""
            : `<text x="${X(i)}" y="${H0 - b + 20}" text-anchor="middle">${esc(x)}</text>`,
        )
        .join("");
    if (o.type == "bar") {
      const ns = o.series.length,
        w = Math.min(46, (bw * 0.64) / ns);
      o.series.forEach((s, k2) =>
        V[k2].forEach((v, i) => {
          if (!v) return;
          const x = X(i) - (w * ns) / 2 + k2 * w + 1,
            y = Y(v),
            h = Y(0) - y,
            q = Math.min(6, h, w / 2);
          g += `<path d="M${x} ${Y(0)}V${y + q}Q${x} ${y} ${x + q} ${y}H${x + w - 2 - q}Q${x + w - 2} ${y} ${x + w - 2} ${y + q}V${Y(0)}Z" fill="${s.c}"/>`;
        }),
      );
    } else
      o.series
        .slice()
        .reverse()
        .forEach((s, ri) => {
          const v = V[o.series.length - 1 - ri];
          let d = "",
            on = 0,
            first = null,
            last = null;
          v.forEach((y, i) => {
            if (y == null) {
              on = 0;
              return;
            }
            d += (on ? "L" : "M") + X(i).toFixed(1) + " " + Y(y).toFixed(1);
            on = 1;
            first ??= i;
            last = i;
          });
          const id = "c" + o.id + ri;
          g += `<clipPath id="${id}"><rect x="0" y="0" width="${l + (W - l) * t}" height="${H0}"/></clipPath><g clip-path="url(#${id})">${o.type == "area" && d ? `<path d="${d}L${X(last)} ${Y(0)}L${X(first)} ${Y(0)}Z" fill="${s.c}" opacity=".16"/>` : ""}<path d="${d}" fill="none" stroke="${s.c}" stroke-width="${s.dash ? 2.2 : 3.2}" ${s.dash ? 'stroke-dasharray="5 6"' : ""} stroke-linejoin="round" stroke-linecap="round"/>${s.dash ? "" : v.map((y, i) => (y == null ? "" : `<circle cx="${X(i)}" cy="${Y(y)}" r="${n > 14 ? 0 : 4}" fill="var(--color-surface)" stroke="${s.c}" stroke-width="2.5"/>`)).join("")}</g>`;
        });
    if (o.target)
      g += `<line x1="${l}" x2="${W - r}" y1="${Y(o.target.v)}" y2="${Y(o.target.v)}" stroke="var(--color-text)" stroke-width="2" stroke-dasharray="6 5"/>`;
    G = { n, l, bw, tp, bt: H0 - b, pt: (i) => [X(i), Y(Math.max(0, ...o.series.map((s) => s.v[i] || 0)))] };
  }
  el._g = G;
  let s = el.querySelector("svg");
  if (!s) {
    el.innerHTML = `<svg aria-hidden="true"></svg><div class="tip" hidden></div><span class="vh" aria-live="polite"></span>`;
    s = el.querySelector("svg");
  }
  s.setAttribute("viewBox", `0 0 ${W} ${H0}`);
  s.innerHTML = g + '<g class="ov"></g>';
}
function point(el, i, say) {
  const o = CH[el.dataset.cv],
    G = el._g,
    tip = el.querySelector(".tip");
  if (!G || !tip) return;
  const ov = el.querySelector(".ov");
  if (i < 0) {
    tip.hidden = true;
    if (ov) ov.innerHTML = "";
    el._i = -1;
    return;
  }
  if (i == el._i && !tip.hidden) return;
  el._i = i;
  const f = o.fmt || num0,
    T = o.type == "donut" ? o.series[0].v.reduce((a, b) => a + b, 0) : 0,
    rows =
      o.type == "donut"
        ? [[o.cols[i], "", f(o.series[0].v[i]) + ", " + pct((o.series[0].v[i] / T) * 100)]]
        : o.series.map((s) => [s.c, s.n, s.v[i] == null ? o.nul || "No data" : f(s.v[i])]);
  const lab = (o.full || o.labels)[i];
  tip.innerHTML = `<b>${esc(lab)}</b>${rows.map((r) => `<div><i style="background:${r[0]}"></i>${r[1] ? esc(r[1]) + ": " : ""}${r[2]}</div>`).join("")}${o.target ? `<div>${o.target.n}: ${f(o.target.v)}</div>` : ""}`;
  tip.hidden = false;
  const [x, y] = G.pt(i),
    w = tip.offsetWidth,
    h = tip.offsetHeight;
  tip.style.left =
    cl(x + 14 + w > el.clientWidth ? x - w - 14 : x + 14, 0, Math.max(0, el.clientWidth - w)) + "px";
  tip.style.top = cl(y - h / 2, 0, Math.max(0, el.clientHeight - h)) + "px";
  if (G.bw)
    ov.innerHTML =
      o.type == "bar"
        ? `<rect x="${G.l + i * G.bw}" y="${G.tp}" width="${G.bw}" height="${G.bt - G.tp}" fill="var(--color-text)" opacity=".06" rx="8"/>`
        : `<line x1="${x}" x2="${x}" y1="${G.tp}" y2="${G.bt}" stroke="var(--color-text-muted)"/>`;
  if (say) el.querySelector("[aria-live]").textContent = tip.innerText.replace(/\n/g, ". ");
}
const hit = (e) => {
  const el = e.target.closest?.("[data-cv]");
  if (!el || !el._g) return;
  const r = el.getBoundingClientRect(),
    G = el._g,
    i = G.bw
      ? Math.floor((e.clientX - r.left - G.l) / G.bw)
      : G.rh
        ? Math.floor((e.clientY - r.top) / G.rh)
        : +(e.target.dataset.ix ?? -1);
  point(el, i >= 0 && i < G.n ? i : -1);
};
document.addEventListener("pointermove", hit);
document.addEventListener("pointerdown", hit);
document.addEventListener("pointerout", (e) => {
  const el = e.target.closest?.("[data-cv]");
  if (el && !el.contains(e.relatedTarget) && document.activeElement != el) point(el, -1);
});
document.addEventListener("focusout", (e) => {
  if (e.target.dataset?.cv) point(e.target, -1);
});
document.addEventListener("keydown", (e) => {
  const el = e.target;
  if (!el.dataset?.cv || !el._g) return;
  const n = el._g.n,
    i = el._i ?? -1,
    k = {
      ArrowRight: i < 0 ? 0 : Math.min(n - 1, i + 1),
      ArrowDown: i < 0 ? 0 : Math.min(n - 1, i + 1),
      ArrowLeft: Math.max(0, i - 1),
      ArrowUp: Math.max(0, i - 1),
      Home: 0,
      End: n - 1,
      Escape: -1,
    }[e.key];
  if (k === undefined) return;
  e.preventDefault();
  point(el, k, 1);
});
document.addEventListener(
  "toggle",
  (e) => {
    const d = e.target.dataset?.det;
    if (d) e.target.open ? det.add(d) : det.delete(d);
  },
  true,
);
new ResizeObserver(() => {
  setSide();
  document.querySelectorAll("[data-cv]").forEach((el) => {
    const o = CH[el.dataset.cv];
    paint(
      el,
      o,
      o.series.map((s) => s.v),
      1,
    );
  });
  drawSky();
}).observe(document.querySelector(".col"));
new ResizeObserver(() => pill($("#side nav"), "nav", 1)).observe($("#side"));
const kpi = (t, v, u, k, note, q) => {
  const st = q ? q.st : "ok";
  return `<div class="kp"><h3>${t}</h3>${st == "loading" ? '<p class="muted" role="status">Loading</p>' : st == "error" ? '<p class="bad">Didn’t load</p>' : st == "empty" || v == null ? '<p class="muted">No data yet</p>' : `<span class="fig">${cnt(v, "kpi" + k + wk())}<small>${u}</small></span><p>${note || ""}</p>`}</div>`;
};
const delta = (a, b, n, pts) => {
  if (b == null) return '<span class="muted">No full earlier period to compare</span>';
  const d = pts ? Math.round(a) - Math.round(b) : b ? Math.round(((a - b) / b) * 100) : 0;
  return d
    ? `<span class="${d > 0 ? "up" : "down"}"><strong>${d > 0 ? "Up" : "Down"} ${Math.abs(d)}${pts ? (d == 1 || d == -1 ? " point" : " points") : "%"}</strong></span> <span class="muted">on the previous ${n} months</span>`
    : `<span class="muted">Same as the previous ${n} months</span>`;
};
const seg = (l, v, a) =>
  `<div class="seg" role="group" aria-label="Date range">${l.map(([k, n]) => `<button data-a="${a}" data-i="${k}" aria-pressed="${k == v}">${n}</button>`).join("")}</div>`;
const avg = (l, f) => {
  l = l.filter(Boolean);
  return l.length ? l.reduce((s, x) => s + f(x), 0) / l.length : null;
};
