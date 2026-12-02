/* Chem Daily front end: plain JS, reads the JSON files the daily GitHub Action writes into docs/data/. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // titles arrive as escaped text plus a few formatting tags; drop anything else just in case
  const inline = (s) => String(s ?? "").replace(/<(?!\/?(?:sub|sup|i|em|b|strong)>)[^>]*>?/gi, "");
  const plain = (s) => String(s ?? "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
  const okUrl = (u) => (typeof u === "string" && /^https?:\/\/[^\s"'<>]+$/.test(u) ? u : "");
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* private mode */ } },
  };
  const getJSON = async (p) => {
    const r = await fetch("data/" + p, { cache: "no-cache" });
    if (!r.ok) throw new Error(`${p}: HTTP ${r.status}`);
    return r.json();
  };
  const debounce = (fn, ms = 160) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const words = (q) => q.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  const hit = (text, ws) => ws.every((w) => text.includes(w));
  const utcToday = () => new Date().toISOString().slice(0, 10);
  const addDays = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  const fmtDate = (s) => {
    if (!s) return "";
    const d = new Date(s.length === 10 ? s + "T12:00:00Z" : s);
    return isNaN(d) ? "" : d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  };
  const dayLabel = (d) => {
    const t = utcToday();
    if (d === t) return "Today";
    if (d === addDays(t, -1)) return "Yesterday";
    return new Date(d + "T12:00:00Z").toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" });
  };
  const ago = (iso) => {
    const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
    if (!isFinite(m)) return "";
    if (m < 60) return `${Math.max(m, 1)} min ago`;
    if (m < 48 * 60) return `${Math.round(m / 60)} h ago`;
    return `${Math.round(m / 1440)} days ago`;
  };
  // a picture the publisher won't serve: drop it and give the text the full card width
  window.noPic = (img) => {
    if (img.dataset.alt) { const alt = img.dataset.alt; delete img.dataset.alt; img.src = alt; return; }   // local copy missing: try the publisher's
    const c = img.closest(".card"); if (c) c.classList.remove("has-img", "has-struct"); img.parentNode.remove();
  };
  const skeleton = (n = 4) => '<div class="skel"></div>'.repeat(n);
  const toast = (msg) => { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 1600); };
  const pill = (show) => (show ? '<span class="pill">New</span>' : "");
  const recent = (d, days = 3) => !!d && d >= addDays(utcToday(), -days);

  /* ---------- saved items (this browser only) ---------- */
  const SAVED_KEY = "chemdaily.saved.v1";
  let saved = store.get(SAVED_KEY, {});
  const REG = new Map();          // key -> {type, item} for everything rendered
  const star = (key) => `<button type="button" class="star${saved[key] ? " on" : ""}" data-star="${esc(key)}" aria-label="${saved[key] ? "Remove from saved" : "Save"}" title="Save">★</button>`;
  function updateSavedCount() { const n = Object.keys(saved).length; $("#savedCount").textContent = n ? n : ""; }
  function toggleSave(key) {
    const reg = REG.get(key);
    if (saved[key]) { delete saved[key]; toast("Removed from saved"); }
    else if (reg) { saved[key] = { type: reg.type, item: reg.item, at: Date.now() }; toast("Saved"); }
    store.set(SAVED_KEY, saved);
    $$(`[data-star="${CSS.escape(key)}"]`).forEach((b) => b.classList.toggle("on", !!saved[key]));
    updateSavedCount();
    if (current === "saved") renderSaved();
  }

  /* ---------- meta / header ---------- */
  let META = null;
  const metaReady = getJSON("meta.json").then((m) => {
    META = m;
    if (m.generatedAt) $("#updated").textContent = `Updated ${ago(m.generatedAt)}`;
    $("#updated").title = m.generatedAt ? new Date(m.generatedAt).toLocaleString() : "";
    return m;
  }).catch(() => null);

  /* ---------- papers ---------- */
  const DISC = {
    "General": "--c-general", "Organic": "--c-organic", "Materials & Polymers": "--c-materials", "Chemical Biology": "--c-chembio",
    "Physical & Analytical": "--c-physical", "Inorganic & Catalysis": "--c-inorganic", "Medicinal & Drug Discovery": "--c-medicinal", "Preprints": "--c-preprints",
  };
  const DISC_ORDER = ["General", "Organic", "Medicinal & Drug Discovery", "Chemical Biology", "Inorganic & Catalysis", "Physical & Analytical", "Materials & Polymers", "Preprints"];
  const EXCL_KEY = "chemdaily.excluded.v1", SEEN_KEY = "chemdaily.lastSeenDay";
  const P = { journals: [], jmap: {}, days: [], loaded: [], excluded: new Set(store.get(EXCL_KEY, [])), prevSeen: store.get(SEEN_KEY, null), started: false, limit: {},
    sort: store.get("chemdaily.sort", "pictures"),
    mode: store.get("chemdaily.pmode", "all"), tag: store.get("chemdaily.ptag", ""), field: null, fieldShown: 7 };
  let journalsReady = null;
  const loadJournals = () => (journalsReady ||= getJSON("journals.json").then((js) => { P.journals = js; js.forEach((j) => (P.jmap[j.id] = j)); return js; }));

  function shortAuthors(a) {
    if (!a) return "";
    const parts = a.split(/,\s*|\s+and\s+/).filter(Boolean);
    return parts.length > 4 ? parts.slice(0, 3).join(", ") + " … " + parts[parts.length - 1] : a;
  }
  function paperCard(it) {
    const j = P.jmap[it.j] || { abbr: it.j, name: it.j, discipline: "" };
    const key = "paper:" + it.id;
    REG.set(key, { type: "paper", item: it });
    const link = okUrl(it.l) || (it.doi ? "https://doi.org/" + it.doi : "");
    const local = typeof it.th === "string" && /^thumbs\/[\w-]+\.webp$/.test(it.th) ? it.th : "";
    const remote = okUrl(it.img);
    const img = local || remote;
    return `<article class="card${img ? " has-img" : ""}" style="--jc:var(${DISC[j.discipline] || "--accent"})">
      <div class="meta"><span class="jr" title="${esc(j.name)}">${esc(j.abbr)}</span><span>${esc(fmtDate(it.d))}</span></div>
      <h3><a href="${esc(link)}" target="_blank" rel="noopener">${inline(it.t)}</a></h3>
      ${it.a ? `<div class="who">${esc(shortAuthors(it.a))}</div>` : ""}
      ${it.ab ? `<div class="ab" data-ab title="Click to expand">${esc(it.ab)}</div>` : ""}
      <div class="acts"><a href="${esc(link)}" target="_blank" rel="noopener">Read article ↗</a>${star(key)}</div>
      ${img ? `<div class="side"><img class="thumb" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="${esc(img)}"${local && remote ? ` data-alt="${esc(remote)}"` : ""} data-full="${esc(remote || local)}" alt="Graphical abstract" title="Click to enlarge" onerror="noPic(this)"></div>` : ""}
    </article>`;
  }
  const paperText = (it) => (it._t ||= `${plain(it.t)} ${it.a || ""} ${it.ab || ""} ${(P.jmap[it.j] || {}).name || ""} ${(P.jmap[it.j] || {}).abbr || ""} ${it.doi || ""}`.toLowerCase());
  const isNewDay = (d) => !!P.prevSeen && d > P.prevSeen;

  async function startPapers() {
    if (P.started) return;
    P.started = true;
    $("#pList").innerHTML = skeleton();
    try {
      const [, idx] = await Promise.all([loadJournals(), getJSON("papers/index.json")]);
      P.days = idx.days || [];
      buildJournalPanel();
      await loadMoreDays(3);
      if (P.mode === "field") await loadField();
      if (P.days[0]) store.set(SEEN_KEY, P.days[0].date);
    } catch (e) {
      $("#pList").innerHTML = `<div class="empty">Could not load papers (${esc(e.message)}). The first daily update may not have run yet.</div>`;
    }
  }
  async function loadField() {
    if (!P.field) {
      $("#pList").innerHTML = skeleton();
      try { P.field = await getJSON("papers/field.json"); }
      catch (e) { $("#pList").innerHTML = `<div class="empty">Could not load these papers (${esc(e.message)}).</div>`; return; }
    }
    renderPapers();
  }
  metaReady.then((m) => {
    const f = m && m.sections && m.sections.field;
    if (!f) return;
    $("#pFieldCount").textContent = f.total ? f.total.toLocaleString() : "";
    $("#pCountElectro").textContent = f.counts && f.counts.electro ? f.counts.electro.toLocaleString() : "";
    $("#pCountOrganomet").textContent = f.counts && f.counts.organomet ? f.counts.organomet.toLocaleString() : "";
  });
  async function loadMoreDays(n) {
    const next = P.days.slice(P.loaded.length, P.loaded.length + n);
    $("#pMore").disabled = true;
    const files = await Promise.all(next.map((d) => getJSON(`papers/${d.date}.json`).catch(() => ({ date: d.date, items: [] }))));
    files.forEach((f) => P.loaded.push({ date: f.date, items: f.items || [] }));
    $("#pMore").hidden = P.loaded.length >= P.days.length;
    $("#pMore").disabled = false;
    renderPapers();
  }
  function renderPapers() {
    const ws = words($("#pSearch").value), newOnly = $("#pNewOnly").checked;
    let html = "", total = 0, fresh = 0;
    const fieldMode = P.mode === "field";
    const source = fieldMode ? ((P.field && P.field.days) || []).slice(0, P.fieldShown) : P.loaded;
    for (const day of source) {
      const isNew = isNewDay(day.date);
      if (newOnly && !isNew) continue;
      let items = day.items.filter((it) => !P.excluded.has(it.j) && (!fieldMode || !P.tag || (it.tags || []).includes(P.tag)) &&
        (!ws.length || hit(paperText(it), ws)));
      if (P.sort === "pictures") items = items.filter((it) => it.th || it.img).concat(items.filter((it) => !(it.th || it.img)));
      if (isNew) fresh += items.length;
      if (!items.length) continue;
      total += items.length;
      const lim = P.limit[day.date] || 120;
      html += `<div class="day"><h2>${esc(dayLabel(day.date))}</h2><span class="n">${items.length.toLocaleString()} paper${items.length === 1 ? "" : "s"}</span>${pill(isNew)}</div>`;
      html += items.slice(0, lim).map(paperCard).join("");
      if (items.length > lim) html += `<div class="more"><button type="button" class="btn" data-daymore="${esc(day.date)}">Show all ${items.length.toLocaleString()} from ${esc(dayLabel(day.date))}</button></div>`;
    }
    if (!total) {
      html = `<div class="empty">${ws.length ? "No papers match your search in the days loaded so far. Try “Show earlier days”." : newOnly ? "Nothing new since your last visit yet. Check back after the next update." : "No papers for the selected journals."}</div>`;
    }
    $("#pList").innerHTML = html;
    document.querySelectorAll("[data-pmode]").forEach((b) => b.classList.toggle("on", b.dataset.pmode === P.mode));
    document.querySelectorAll("[data-ptag]").forEach((b) => b.classList.toggle("on", b.dataset.ptag === P.tag));
    $("#pFieldTags").hidden = !fieldMode;
    $("#pMore").hidden = fieldMode ? !P.field || P.fieldShown >= P.field.days.length : P.loaded.length >= P.days.length;
    if (fieldMode) {
      $("#pBanner").innerHTML = P.field ? `<p class="note">${P.field.total.toLocaleString()} papers from the last 45 days whose title or abstract is about ` +
        `electrochemistry (electrocatalysis, CO₂/H₂/O₂ electrochemistry, voltammetry, batteries…) or organometallic chemistry ` +
        `(metal complexes and hydrides, pincer and Cp* ligands, metal-catalyzed reactions…). <i>Organometallics</i>, <i>ChemElectroChem</i> ` +
        `and <i>Batteries &amp; Supercaps</i> are included in full.</p>` : "";
      return;
    }
    $("#pBanner").innerHTML = P.prevSeen && fresh && !ws.length && !newOnly
      ? `<div class="banner"><b>${fresh.toLocaleString()}</b> new paper${fresh === 1 ? "" : "s"} since your last visit.</div>` : "";
  }
  function buildJournalPanel() {
    const groups = {};
    P.journals.forEach((j) => (groups[j.discipline] ||= []).push(j));
    const names = Object.keys(groups).sort((a, b) => (DISC_ORDER.indexOf(a) + 99) % 99 - (DISC_ORDER.indexOf(b) + 99) % 99);
    $("#pJournals").innerHTML = `<div class="grp"><h4>All journals <button type="button" data-gall="*">select all</button><button type="button" data-gnone="*">clear</button></h4></div>` +
      names.map((g) => `<div class="grp"><h4>${esc(g)} <button type="button" data-gall="${esc(g)}">all</button><button type="button" data-gnone="${esc(g)}">none</button></h4><div class="js">` +
        groups[g].sort((a, b) => a.abbr.localeCompare(b.abbr)).map((j) =>
          `<label title="${esc(j.name)} (${esc(j.publisher)})"><input type="checkbox" data-jid="${esc(j.id)}"${P.excluded.has(j.id) ? "" : " checked"}> ${esc(j.abbr)}</label>`).join("") +
        "</div></div>").join("");
    updateJournalCount();
  }
  function updateJournalCount() {
    const on = P.journals.filter((j) => !P.excluded.has(j.id)).length;
    $("#pJournalCount").textContent = `(${on}/${P.journals.length})`;
  }
  function setExcluded(ids, exclude) {
    ids.forEach((id) => (exclude ? P.excluded.add(id) : P.excluded.delete(id)));
    store.set(EXCL_KEY, [...P.excluded]);
    $$("#pJournals [data-jid]").forEach((c) => (c.checked = !P.excluded.has(c.dataset.jid)));
    updateJournalCount();
    renderPapers();
  }

  /* ---------- drugs ---------- */
  const D = { data: null, sub: "approvals", started: false };
  const structImg = (x, name) => (x.img && /^struct\/\d+\.png$/.test(x.img)
    ? `<div class="side"><img class="struct" loading="lazy" decoding="async" alt="Structure of ${esc(name)}" src="data/${esc(x.img)}" onerror="noPic(this)"></div>` : "");
  const pubchemLink = (x, name) => `<a href="${x.cid ? `https://pubchem.ncbi.nlm.nih.gov/compound/${encodeURIComponent(x.cid)}` : `https://pubchem.ncbi.nlm.nih.gov/#query=${encodeURIComponent(name)}`}" target="_blank" rel="noopener">PubChem ↗</a>`;
  function approvalCard(x) {
    const key = "drug:" + x.id;
    REG.set(key, { type: "drug", item: x });
    return `<article class="card${x.img ? " has-struct" : ""}">
      <div class="meta"><span class="jr">FDA approval</span><span>${esc(fmtDate(x.date))}</span><span>${esc(x.kind)}</span>${x.priority === "Priority" ? '<span class="tag">Priority review</span>' : ""}${pill(recent(x.date, 7))}</div>
      <h3><a href="${esc(okUrl(x.url))}" target="_blank" rel="noopener">${esc(x.name)}${x.brand ? ` <span class="who">(${esc(x.brand)})</span>` : ""}</a></h3>
      <div class="who">${esc(x.sponsor)}</div>
      <div class="tags">${[x.route, x.form].filter(Boolean).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
      <div class="acts"><a href="${esc(okUrl(x.url))}" target="_blank" rel="noopener">Drugs@FDA ↗</a>${x.lookup || x.cid ? pubchemLink(x, x.lookup || x.name) : ""}${star(key)}</div>
      ${structImg(x, x.name)}
    </article>`;
  }
  function trialCard(x) {
    const key = "trial:" + x.id;
    REG.set(key, { type: "trial", item: x });
    const codes = new Set(x.codes || []);
    return `<article class="card${x.img ? " has-struct" : ""}">
      <div class="meta"><span class="jr">${esc(x.phase || "Trial")}</span><span>posted ${esc(fmtDate(x.date))}</span><span>${esc(x.status)}</span>${pill(recent(x.date, 3))}</div>
      <h3><a href="${esc(okUrl(x.url))}" target="_blank" rel="noopener">${esc(x.title)}</a></h3>
      <div class="who">${esc(x.sponsor)}</div>
      <div class="tags">${(x.drugs || []).map((d) => `<span class="tag"${[...codes].some((c) => d.includes(c)) ? ' style="color:var(--accent);font-weight:600"' : ""}>${esc(d)}</span>`).join("")}${(x.conditions || []).map((c) => `<span class="tag">${esc(c)}</span>`).join("")}</div>
      <div class="acts"><a href="${esc(okUrl(x.url))}" target="_blank" rel="noopener">ClinicalTrials.gov ↗</a>${x.cid ? pubchemLink(x, (x.codes || [])[0] || "") : ""}${star(key)}</div>
      ${structImg(x, (x.codes || [])[0] || "")}
    </article>`;
  }
  async function startDrugs() {
    if (D.started) return;
    D.started = true;
    $("#dList").innerHTML = skeleton();
    try { D.data = await getJSON("drugs.json"); renderDrugs(); }
    catch (e) { $("#dList").innerHTML = `<div class="empty">Could not load drugs (${esc(e.message)}).</div>`; }
  }
  function renderDrugs() {
    if (!D.data) return;
    const ws = words($("#dSearch").value), trials = D.sub === "trials";
    $("#dCandWrap").hidden = !trials;
    $("#dPhase").hidden = !trials;
    $$("[data-sub]").forEach((b) => b.classList.toggle("on", b.dataset.sub === D.sub));
    let list;
    if (trials) {
      const cand = $("#dCandOnly").checked, ph = $("#dPhase").value;
      list = (D.data.trials || []).filter((x) => (!cand || x.candidate) && (!ph || (x.phase || "").includes(ph)) &&
        (!ws.length || hit(`${x.title} ${x.sponsor} ${(x.drugs || []).join(" ")} ${(x.conditions || []).join(" ")} ${x.id}`.toLowerCase(), ws)));
      $("#dNote").textContent = `${(D.data.trials || []).length.toLocaleString()} industry drug trials first posted on ClinicalTrials.gov in the last 45 days` +
        ` · ${(D.data.trials || []).filter((x) => x.candidate).length.toLocaleString()} test code-named candidates (e.g. “ABC-123”). Showing ${list.length.toLocaleString()}.`;
      $("#dList").innerHTML = list.slice(0, 300).map(trialCard).join("") || '<div class="empty">No trials match.</div>';
    } else {
      list = (D.data.approvals || []).filter((x) => !ws.length || hit(`${x.name} ${x.brand} ${x.sponsor} ${x.kind} ${x.route}`.toLowerCase(), ws));
      $("#dNote").textContent = `${(D.data.approvals || []).length} novel drugs and biologics approved by the FDA in the last 12 months (new molecular entities, from openFDA). Structures from PubChem.`;
      $("#dList").innerHTML = list.map(approvalCard).join("") || '<div class="empty">No approvals match.</div>';
    }
  }

  /* ---------- jobs ---------- */
  const J = { items: null, limit: 80, started: false };
  function jobCard(x) {
    const key = "job:" + x.id;
    REG.set(key, { type: "job", item: x });
    return `<article class="card">
      <div class="meta"><span class="jr">${esc(x.employer || "")}</span><span>${esc(x.location)}</span>${x.remote ? '<span class="tag">Remote</span>' : ""}<span>${x.date ? "posted " + esc(fmtDate(x.date)) : ""}</span>${pill(recent(x.seen, 2))}</div>
      <h3><a href="${esc(okUrl(x.url))}" target="_blank" rel="noopener">${esc(x.title)}</a></h3>
      <div class="acts"><a href="${esc(okUrl(x.url))}" target="_blank" rel="noopener">View posting ↗</a><span class="tag">${esc(x.kind)}</span>${x.postdoc ? '<span class="tag">Postdoc</span>' : ""}${x.field ? '<span class="tag" style="color:var(--accent);font-weight:600">My field</span>' : ""}${star(key)}</div>
    </article>`;
  }
  async function startJobs() {
    if (J.started) return;
    J.started = true;
    $("#jList").innerHTML = skeleton();
    try { J.items = (await getJSON("jobs.json")).items || []; renderJobs(); }
    catch (e) { $("#jList").innerHTML = `<div class="empty">Could not load jobs (${esc(e.message)}).</div>`; }
  }
  function renderJobs() {
    if (!J.items) return;
    const ws = words($("#jSearch").value), kind = $("#jKind").value, remote = $("#jRemote").checked, wk = $("#jNew").checked;
    const since = addDays(utcToday(), -7);
    const list = J.items.filter((x) => (!kind || x.kind === kind) && (!remote || x.remote) && (!wk || (x.seen || "") >= since) &&
      (!ws.length || hit(`${x.title} ${x.employer} ${x.location}`.toLowerCase(), ws)));
    const employers = new Set(J.items.map((x) => x.employer)).size;
    $("#jNote").textContent = `${J.items.length.toLocaleString()} open chemistry-related jobs from ${employers.toLocaleString()} employers and academic boards. Showing ${list.length.toLocaleString()}, newest first.`;
    $("#jList").innerHTML = list.slice(0, J.limit).map(jobCard).join("") || '<div class="empty">No jobs match.</div>';
    $("#jMore").hidden = list.length <= J.limit;
  }

  /* ---------- my field (jobs matching sources/my_field.json) ---------- */
  const F = { sub: "postdoc", limit: 80, started: false };
  const FIELD_TITLE = "electrochemistry & organometallics";
  const fieldPools = () => {
    const all = (J.items || []).filter((x) => x.field);
    return {
      postdoc: all.filter((x) => x.postdoc),
      industry: all.filter((x) => !x.postdoc && x.kind === "Industry"),
      academic: all.filter((x) => !x.postdoc && x.kind !== "Industry"),
    };
  };
  async function startField() {
    if (!F.started) {
      F.started = true;
      $("#fList").innerHTML = skeleton();
      if (!J.items) {
        try { J.items = (await getJSON("jobs.json")).items || []; }
        catch (e) { $("#fList").innerHTML = `<div class="empty">Could not load jobs (${esc(e.message)}).</div>`; return; }
      }
    }
    renderField();
  }
  function renderField() {
    if (!J.items) return;
    const pools = fieldPools();
    $("#fCountPostdoc").textContent = pools.postdoc.length || "";
    $("#fCountIndustry").textContent = pools.industry.length || "";
    $("#fCountAcademic").textContent = pools.academic.length || "";
    document.querySelectorAll("[data-fsub]").forEach((b) => b.classList.toggle("on", b.dataset.fsub === F.sub));
    const ws = words($("#fSearch").value), wk = $("#fNew").checked, since = addDays(utcToday(), -7);
    const list = pools[F.sub].filter((x) => (!wk || (x.seen || "") >= since) &&
      (!ws.length || hit(`${x.title} ${x.employer} ${x.location}`.toLowerCase(), ws)));
    const what = { postdoc: "postdoc openings", industry: "industry jobs", academic: "faculty and other academic openings" }[F.sub];
    $("#fNote").textContent = `${pools[F.sub].length.toLocaleString()} ${what} in ${FIELD_TITLE} (electrocatalysis, batteries, fuel cells, ` +
      `electrolyzers, hydrogen, inorganic and organometallic chemistry), matched on each posting's title and description. Worldwide, newest first.`;
    $("#fList").innerHTML = list.slice(0, F.limit).map(jobCard).join("") ||
      `<div class="empty">No ${what} match right now. New postings are checked twice a day.</div>`;
    $("#fMore").hidden = list.length <= F.limit;
  }

  /* ---------- internships & fellowships ---------- */
  const I = { sub: "intern", limit: 80, started: false, fellows: null };
  const VISA = {
    blocked: ['US citizens / clearance only', "#dc2626"],
    nosponsor: ["No visa sponsorship: ask about CPT", "#b45309"],
    ok: ["Mentions CPT/OPT or international students", "var(--accent)"],
    unstated: ["Visa not mentioned", ""],
  };
  function internCard(x) {
    const key = "job:" + x.id;
    REG.set(key, { type: "job", item: x });
    const v = VISA[x.visa];
    return `<article class="card">
      <div class="meta"><span class="jr">${esc(x.employer || "")}</span><span>${esc(x.location)}</span>${x.remote ? '<span class="tag">Remote</span>' : ""}<span>${x.date ? "posted " + esc(fmtDate(x.date)) : ""}</span>${pill(recent(x.seen, 2))}</div>
      <h3><a href="${esc(okUrl(x.url))}" target="_blank" rel="noopener">${esc(x.title)}</a></h3>
      <div class="tags">${v ? `<span class="tag"${v[1] ? ` style="color:${v[1]};font-weight:600"` : ""}>${esc(v[0])}</span>` : ""}${x.phd ? '<span class="tag">PhD-level</span>' : ""}${x.field ? '<span class="tag" style="color:var(--accent);font-weight:600">My field</span>' : ""}</div>
      <div class="acts"><a href="${esc(okUrl(x.url))}" target="_blank" rel="noopener">View posting ↗</a>${star(key)}</div>
    </article>`;
  }
  function fellowCard(f) {
    const key = "fellow:" + f.id;
    REG.set(key, { type: "fellow", item: f });
    const intl = f.intl === "yes" ? ['Open to international students', "var(--accent)"] : ["Ask about eligibility", "#b45309"];
    return `<article class="card">
      <div class="meta"><span class="jr">${esc(f.sponsor)}</span><span>Deadline: ${esc(f.deadline)}</span></div>
      <h3><a href="${esc(okUrl(f.url))}" target="_blank" rel="noopener">${esc(f.name)}</a></h3>
      <div class="who"><b>${esc(f.amount)}</b> · ${esc(f.who)}</div>
      <div class="tags"><span class="tag" style="color:${intl[1]};font-weight:600">${intl[0]}</span>${f.field ? '<span class="tag" style="color:var(--accent);font-weight:600">My field</span>' : ""}${f.women ? '<span class="tag">Women only</span>' : ""}</div>
      <div class="ab open">${esc(f.intlNote || "")}</div>
      <div class="acts"><a href="${esc(okUrl(f.url))}" target="_blank" rel="noopener">Official page ↗</a>${star(key)}</div>
    </article>`;
  }
  async function startIntern() {
    if (!I.started) {
      I.started = true;
      $("#iList").innerHTML = skeleton();
      try {
        const [jobs, fellows] = await Promise.all([J.items ? null : getJSON("jobs.json"), getJSON("fellowships.json").catch(() => ({ items: [] }))]);
        if (jobs) J.items = jobs.items || [];
        I.fellows = fellows;
      } catch (e) { $("#iList").innerHTML = `<div class="empty">Could not load internships (${esc(e.message)}).</div>`; return; }
    }
    renderIntern();
  }
  function renderIntern() {
    if (!J.items || !I.fellows) return;
    const ws = words($("#iSearch").value);
    const interns = J.items.filter((x) => x.intern);
    const fellows = I.fellows.items || [];
    $("#iCountIntern").textContent = interns.filter((x) => x.us && x.visa !== "blocked").length || "";
    $("#iCountFellow").textContent = fellows.length || "";
    document.querySelectorAll("[data-isub]").forEach((b) => b.classList.toggle("on", b.dataset.isub === I.sub));
    $("#iFilters").hidden = I.sub !== "intern";
    if (I.sub === "fellow") {
      const month = new Date().getMonth() + 1;
      const until = (f) => (f.deadlineMonth ? (f.deadlineMonth - month + 12) % 12 : 99);   // next deadline first
      const list = fellows.filter((f) => !ws.length || hit(`${f.name} ${f.sponsor} ${f.who} ${f.amount}`.toLowerCase(), ws))
        .sort((x, y) => until(x) - until(y));
      $("#iNote").innerHTML = `${esc(I.fellows.note || "")} Last checked ${esc(fmtDate(I.fellows.checked))}.`;
      $("#iList").innerHTML = (list.map(fellowCard).join("") || '<div class="empty">No fellowships match.</div>') +
        (I.fellows.not_eligible ? `<p class="note">Not open to international students (US citizens / permanent residents only): ${esc(I.fellows.not_eligible.join(", "))}.</p>` : "");
      $("#iMore").hidden = true;
      return;
    }
    const us = $("#iUS").checked, hideBlocked = $("#iVisa").checked, phd = $("#iPhd").checked, field = $("#iField").checked;
    const list = interns.filter((x) => (!us || x.us) && (!hideBlocked || x.visa !== "blocked") && (!phd || x.phd) && (!field || x.field) &&
      (!ws.length || hit(`${x.title} ${x.employer} ${x.location}`.toLowerCase(), ws)));
    const blocked = interns.filter((x) => (!us || x.us) && x.visa === "blocked").length;
    $("#iNote").textContent = `${list.length.toLocaleString()} chemistry-related industry internships and co-ops, newest first. ` +
      `Each posting's text is checked for visa wording: ${blocked} that require US citizenship, a "US person" or a security clearance are ` +
      `${hideBlocked ? "hidden" : "shown"}. F-1 students usually intern on CPT; "no sponsorship" usually refers to H-1B, so ask the recruiter.`;
    $("#iList").innerHTML = list.slice(0, I.limit).map(internCard).join("") ||
      '<div class="empty">No internships match these filters right now. New postings are checked twice a day; most summer internships open between August and January.</div>';
    $("#iMore").hidden = list.length <= I.limit;
  }

  /* ---------- saved ---------- */
  async function renderSaved() {
    await loadJournals().catch(() => null);
    const items = Object.entries(saved).sort((a, b) => b[1].at - a[1].at);
    const card = { paper: paperCard, drug: approvalCard, trial: trialCard, job: jobCard, fellow: fellowCard };
    $("#sList").innerHTML = items.map(([, v]) => (card[v.type] ? card[v.type](v.item) : "")).join("") ||
      '<div class="empty">Nothing saved yet. Tap ★ on any paper, drug, job, internship or fellowship.</div>';
  }

  /* ---------- status ---------- */
  async function renderStatus() {
    const m = META || (await metaReady);
    if (!m) { $("#statusBody").innerHTML = '<div class="empty">No status yet: the first update has not run.</div>'; return; }
    await loadJournals().catch(() => null);
    const label = (sec, s) => sec === "papers" ? ((P.jmap[s.id] || {}).name || s.id) : (s.label || s.id);
    $("#statusBody").innerHTML = `<p class="note">Last full update ${esc(new Date(m.generatedAt).toLocaleString())} (${esc(ago(m.generatedAt))}).</p>` +
      Object.entries(m.sections || {}).map(([sec, r]) => {
        const src = (r.sources || []).slice().sort((a, b) => a.ok - b.ok);
        const bad = src.filter((s) => !s.ok).length;
        return `<h3 style="text-transform:capitalize">${esc(sec)} <span class="${r.ok && !bad ? "ok" : "bad"}" style="font-size:14px">${r.ok ? `${src.length - bad}/${src.length} sources OK` : "failed"}</span></h3>
          <p class="note">Updated ${esc(ago(r.updatedAt))}${r.new != null ? ` · ${r.new.toLocaleString()} new papers` : ""}${r.error ? " · " + esc(r.error) : ""}</p>
          <table class="st"><tbody>${src.map((s) => `<tr><td>${esc(label(sec, s))}</td><td class="${s.ok ? "ok" : "bad"}">${s.ok ? "OK" : "Failed"}</td><td>${s.count ?? ""}</td><td>${esc(s.error || "")}</td></tr>`).join("")}</tbody></table>`;
      }).join("");
  }

  /* ---------- routing & events ---------- */
  const VIEWS = { papers: startPapers, drugs: startDrugs, jobs: startJobs, field: startField, intern: startIntern, saved: renderSaved, status: renderStatus };
  let current = "";
  function route() {
    const h = location.hash.slice(1);
    current = VIEWS[h] ? h : "papers";
    $$(".view").forEach((v) => (v.hidden = v.id !== "view-" + current));
    $$(".tabs a").forEach((a) => a.classList.toggle("on", a.dataset.tab === current));
    VIEWS[current]();
  }
  window.addEventListener("hashchange", () => { route(); window.scrollTo(0, 0); });

  document.addEventListener("click", (e) => {
    const t = e.target;
    const st = t.closest("[data-star]");
    if (st) { toggleSave(st.dataset.star); return; }
    if (t.classList.contains("thumb")) {
      const z = document.createElement("div");
      z.className = "zoom";
      z.innerHTML = `<img src="${esc(t.dataset.full || t.currentSrc || t.src)}" alt="Graphical abstract" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${esc(t.currentSrc || t.src)}'">`;
      z.addEventListener("click", () => z.remove());
      document.body.appendChild(z);
      return;
    }
    const ab = t.closest("[data-ab]");
    if (ab) { ab.classList.toggle("open"); return; }
    const dm = t.closest("[data-daymore]");
    if (dm) { P.limit[dm.dataset.daymore] = Infinity; renderPapers(); return; }
    const ga = t.closest("[data-gall],[data-gnone]");
    if (ga) {
      const g = ga.dataset.gall ?? ga.dataset.gnone;
      setExcluded(P.journals.filter((j) => g === "*" || j.discipline === g).map((j) => j.id), ga.dataset.gnone !== undefined);
      return;
    }
    const pm = t.closest("[data-pmode]");
    if (pm) { P.mode = pm.dataset.pmode; store.set("chemdaily.pmode", P.mode); if (P.mode === "field") loadField(); else renderPapers(); return; }
    const pt = t.closest("[data-ptag]");
    if (pt) { P.tag = pt.dataset.ptag; store.set("chemdaily.ptag", P.tag); renderPapers(); return; }
    const isub = t.closest("[data-isub]");
    if (isub) { I.sub = isub.dataset.isub; I.limit = 80; renderIntern(); return; }
    const fsub = t.closest("[data-fsub]");
    if (fsub) { F.sub = fsub.dataset.fsub; F.limit = 80; renderField(); return; }
    const sub = t.closest("[data-sub]");
    if (sub) { D.sub = sub.dataset.sub; renderDrugs(); }
  });
  $("#pJournals").addEventListener("change", (e) => { const c = e.target.closest("[data-jid]"); if (c) setExcluded([c.dataset.jid], !c.checked); });
  $("#pJournalsBtn").addEventListener("click", () => {
    const p = $("#pJournals"); p.hidden = !p.hidden; $("#pJournalsBtn").setAttribute("aria-expanded", String(!p.hidden));
  });
  $("#pSearch").addEventListener("input", debounce(renderPapers));
  $("#pNewOnly").addEventListener("change", renderPapers);
  $("#pSort").value = P.sort;
  $("#pSort").addEventListener("change", () => { P.sort = $("#pSort").value; store.set("chemdaily.sort", P.sort); renderPapers(); });
  $("#pMore").addEventListener("click", () => {
    if (P.mode === "field") { P.fieldShown += 7; renderPapers(); } else loadMoreDays(3);
  });
  $("#dSearch").addEventListener("input", debounce(renderDrugs));
  $("#dCandOnly").addEventListener("change", renderDrugs);
  $("#dPhase").addEventListener("change", renderDrugs);
  $("#jSearch").addEventListener("input", debounce(() => { J.limit = 80; renderJobs(); }));
  ["#jKind", "#jRemote", "#jNew"].forEach((s) => $(s).addEventListener("change", () => { J.limit = 80; renderJobs(); }));
  $("#jMore").addEventListener("click", () => { J.limit += 120; renderJobs(); });
  $("#fSearch").addEventListener("input", debounce(() => { F.limit = 80; renderField(); }));
  $("#fNew").addEventListener("change", () => { F.limit = 80; renderField(); });
  $("#fMore").addEventListener("click", () => { F.limit += 120; renderField(); });
  $("#iSearch").addEventListener("input", debounce(() => { I.limit = 80; renderIntern(); }));
  ["#iUS", "#iVisa", "#iPhd", "#iField"].forEach((s) => $(s).addEventListener("change", () => { I.limit = 80; renderIntern(); }));
  $("#iMore").addEventListener("click", () => { I.limit += 120; renderIntern(); });

  updateSavedCount();
  route();
})();
