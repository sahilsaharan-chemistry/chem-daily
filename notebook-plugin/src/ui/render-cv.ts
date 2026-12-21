import type { App } from "obsidian";
import { TFile } from "obsidian";
import {
  currentUnit,
  decimate,
  findPeaks,
  niceTicks,
  parseCvData,
  parseCvOptions,
  referencing,
  type CvOptions,
  type Peaks,
} from "../blocks/cv.ts";
import { blockRoot, errorBox } from "./dom.ts";

const SVG_NS = "http://www.w3.org/2000/svg";
const W = 720;
const H = 400;
const M = { left: 72, right: 18, top: 14, bottom: 50 };
const MAX_POINTS = 4000;

interface Trace {
  label: string;
  file: string;
  e: number[]; // plotted potential, V
  i: number[]; // plotted current, display units
  peaks?: Peaks;
}

function svg<K extends keyof SVGElementTagNameMap>(parent: Element, tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  parent.appendChild(node);
  return node;
}

function decimalsFor(ticks: number[]): number {
  if (ticks.length < 2) return 2;
  const step = Math.abs(ticks[1] - ticks[0]);
  let d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  if (Math.abs(Math.round(step * 10 ** d) - step * 10 ** d) > 1e-6) d += 1;
  return Math.min(d, 6);
}

function fmt(v: number, decimals: number): string {
  const s = v.toFixed(decimals);
  return s.startsWith("-") ? "−" + s.slice(1) : s;
}

async function loadTraces(app: App, opts: CvOptions, sourcePath: string, warnings: string[]): Promise<{ traces: Trace[]; unit: string }> {
  const { offset } = referencing(opts);
  const raw: { label: string; file: string; e: number[]; i: number[]; peaks: boolean }[] = [];
  for (const spec of opts.traces) {
    const file = app.metadataCache.getFirstLinkpathDest(spec.file, sourcePath) ?? app.vault.getAbstractFileByPath(spec.file);
    if (!(file instanceof TFile)) {
      warnings.push(`file not found: ${spec.file}`);
      continue;
    }
    const text = await app.vault.cachedRead(file);
    const data = parseCvData(text, spec);
    for (const w of data.warnings) warnings.push(`${file.name}: ${w}`);
    if (data.e.length < 2) continue;
    const scale = opts.area ? 1 / opts.area : 1;
    raw.push({
      label: spec.label ?? file.basename,
      file: file.path,
      peaks: spec.peaks ?? opts.peaks,
      e: Array.from(data.e, (v) => v + offset),
      i: Array.from(data.i, (v) => v * scale),
    });
  }
  let maxAbs = 0;
  for (const t of raw) for (const v of t.i) maxAbs = Math.max(maxAbs, Math.abs(v));
  const unit = currentUnit(maxAbs, opts.area !== undefined);
  const traces: Trace[] = raw.map((t) => {
    const peaks = t.peaks ? findPeaks(t.e, t.i, opts.convention) : undefined;
    return { label: t.label, file: t.file, e: t.e, i: t.i.map((v) => v * unit.factor), peaks: peaks && { ...peaks, ipa: peaks.ipa * unit.factor, ipc: peaks.ipc * unit.factor } };
  });
  return { traces, unit: unit.label };
}

export async function renderCv(app: App, source: string, el: HTMLElement, sourcePath: string): Promise<void> {
  const root = blockRoot(el, "cv");
  const opts = parseCvOptions(source);
  const warnings = [...opts.errors];
  if (opts.traces.length === 0) {
    errorBox(root, warnings);
    return;
  }
  const { traces, unit } = await loadTraces(app, opts, sourcePath, warnings);
  if (traces.length === 0) {
    errorBox(root, warnings);
    return;
  }
  const ref = referencing(opts);
  const density = opts.area !== undefined;

  if (opts.title) root.createDiv({ cls: "chem-nb-cv-title", text: opts.title });
  if (traces.length > 1) {
    const legend = root.createDiv({ cls: "chem-nb-legend" });
    traces.forEach((t, k) => {
      const item = legend.createSpan({ cls: "chem-nb-legend-item" });
      item.createSpan({ cls: `chem-nb-key chem-nb-s${(k % 8) + 1}` });
      item.createSpan({ text: t.label });
    });
  }

  // scales
  let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
  for (const t of traces) {
    for (const v of t.e) { if (v < xMin) xMin = v; if (v > xMax) xMax = v; }
    for (const v of t.i) { if (v < yMin) yMin = v; if (v > yMax) yMax = v; }
  }
  const yPad = (yMax - yMin) * 0.06 || 1;
  yMin -= yPad;
  yMax += yPad;
  const xTicks = niceTicks(xMin, xMax, 7);
  const yTicks = niceTicks(yMin, yMax, 6);
  const plotL = M.left, plotR = W - M.right, plotT = M.top, plotB = H - M.bottom;
  const reversed = opts.convention === "US";
  const sx = (v: number) => {
    const f = (v - xMin) / (xMax - xMin || 1);
    return reversed ? plotR - f * (plotR - plotL) : plotL + f * (plotR - plotL);
  };
  const sy = (v: number) => plotB - ((v - yMin) / (yMax - yMin || 1)) * (plotB - plotT);

  const box = root.createDiv({ cls: "chem-nb-cv-box" });
  const chart = svg(box, "svg", { viewBox: `0 0 ${W} ${H}`, class: "chem-nb-cv-svg", role: "img" });
  const yLabel = `${density ? "j" : "i"} (${unit})`;
  const xLabel = `E (V vs ${ref.label})`;
  svg(chart, "title", {}).textContent = `${opts.title ?? "Voltammogram"}: ${yLabel} against ${xLabel}`;

  // grid and ticks
  const xd = decimalsFor(xTicks);
  const yd = decimalsFor(yTicks);
  for (const v of xTicks) {
    if (v < xMin - 1e-12 || v > xMax + 1e-12) continue;
    const x = sx(v);
    svg(chart, "line", { x1: x, x2: x, y1: plotT, y2: plotB, class: "chem-nb-grid" });
    const t = svg(chart, "text", { x, y: plotB + 18, class: "chem-nb-tick", "text-anchor": "middle" });
    t.textContent = fmt(v, xd);
  }
  for (const v of yTicks) {
    if (v < yMin || v > yMax) continue;
    const y = sy(v);
    svg(chart, "line", { x1: plotL, x2: plotR, y1: y, y2: y, class: v === 0 ? "chem-nb-zero" : "chem-nb-grid" });
    const t = svg(chart, "text", { x: plotL - 8, y: y + 4, class: "chem-nb-tick", "text-anchor": "end" });
    t.textContent = fmt(v, yd);
  }
  svg(chart, "line", { x1: plotL, x2: plotR, y1: plotB, y2: plotB, class: "chem-nb-axis" });
  const xl = svg(chart, "text", { x: (plotL + plotR) / 2, y: H - 8, class: "chem-nb-axis-label", "text-anchor": "middle" });
  xl.textContent = xLabel;
  const yl = svg(chart, "text", { x: 0, y: 0, class: "chem-nb-axis-label", "text-anchor": "middle", transform: `translate(16 ${(plotT + plotB) / 2}) rotate(-90)` });
  yl.textContent = yLabel;
  if (reversed) {
    const note = svg(chart, "text", { x: plotR, y: plotT + 12, class: "chem-nb-tick", "text-anchor": "end" });
    note.textContent = "US convention";
  }

  // traces
  const drawn: { x: number; y: number; e: number; i: number; trace: number }[] = [];
  traces.forEach((t, k) => {
    const idx = decimate(t.e.length, MAX_POINTS);
    let d = "";
    for (const j of idx) {
      const x = sx(t.e[j]);
      const y = sy(t.i[j]);
      d += `${d ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
      drawn.push({ x, y, e: t.e[j], i: t.i[j], trace: k });
    }
    svg(chart, "path", { d, class: `chem-nb-line chem-nb-s${(k % 8) + 1}` });
  });
  traces.forEach((t, k) => {
    if (!t.peaks) return;
    for (const [e, i] of [[t.peaks.epa, t.peaks.ipa], [t.peaks.epc, t.peaks.ipc]]) {
      svg(chart, "circle", { cx: sx(e), cy: sy(i), r: 4, class: `chem-nb-dot chem-nb-s${(k % 8) + 1}` });
    }
  });

  // hover: nearest drawn point
  const cursor = svg(chart, "circle", { r: 4, class: "chem-nb-dot chem-nb-cursor", visibility: "hidden" });
  const tip = box.createDiv({ cls: "chem-nb-tip" });
  tip.hide();
  const hit = svg(chart, "rect", { x: plotL, y: plotT, width: plotR - plotL, height: plotB - plotT, class: "chem-nb-hit" });
  hit.addEventListener("pointermove", (evt: PointerEvent) => {
    const ctm = chart.getScreenCTM();
    if (!ctm) return;
    const p = new DOMPoint(evt.clientX, evt.clientY).matrixTransform(ctm.inverse());
    let best = -1;
    let bestD = Infinity;
    for (let k = 0; k < drawn.length; k++) {
      const dx = drawn[k].x - p.x;
      const dy = drawn[k].y - p.y;
      const dist = dx * dx + dy * dy;
      if (dist < bestD) { bestD = dist; best = k; }
    }
    if (best < 0) return;
    const pt = drawn[best];
    cursor.setAttribute("cx", String(pt.x));
    cursor.setAttribute("cy", String(pt.y));
    cursor.setAttribute("class", `chem-nb-dot chem-nb-cursor chem-nb-s${(pt.trace % 8) + 1}`);
    cursor.setAttribute("visibility", "visible");
    tip.empty();
    const iv = tip.createDiv({ cls: "chem-nb-tip-value" });
    iv.setText(`${fmt(pt.i, Math.max(yd + 1, 2))} ${unit}`);
    tip.createDiv({ cls: "chem-nb-tip-sub", text: `${fmt(pt.e, 3)} V vs ${ref.label}` });
    if (traces.length > 1) {
      const lab = tip.createDiv({ cls: "chem-nb-tip-sub" });
      lab.createSpan({ cls: `chem-nb-key chem-nb-s${(pt.trace % 8) + 1}` });
      lab.appendText(traces[pt.trace].label);
    }
    tip.show();
    const rect = box.getBoundingClientRect();
    const scale = rect.width / W;
    const left = pt.x * scale;
    const top = pt.y * scale;
    tip.style.left = `${Math.min(left + 12, rect.width - tip.offsetWidth - 4)}px`;
    tip.style.top = `${Math.max(top - tip.offsetHeight - 10, 0)}px`;
  });
  hit.addEventListener("pointerleave", () => {
    cursor.setAttribute("visibility", "hidden");
    tip.hide();
  });

  // peak table (also the text view of the key values)
  if (traces.some((t) => t.peaks)) {
    const table = root.createEl("table", { cls: "chem-nb-table chem-nb-peaks" });
    const hr = table.createEl("thead").createEl("tr");
    for (const h of ["", "Epa (V)", "Epc (V)", "E½ (V)", "ΔEp (mV)", `ipa (${unit})`, `ipc (${unit})`]) hr.createEl("th", { text: h, cls: h ? "chem-nb-num" : "" });
    const tb = table.createEl("tbody");
    traces.forEach((t, k) => {
      if (!t.peaks) return;
      const tr = tb.createEl("tr");
      const name = tr.createEl("td");
      name.createSpan({ cls: `chem-nb-key chem-nb-s${(k % 8) + 1}` });
      name.appendText(t.label);
      const p = t.peaks;
      for (const v of [fmt(p.epa, 3), fmt(p.epc, 3), fmt(p.eHalf, 3), (p.dEp * 1000).toFixed(0), fmt(p.ipa, 2), fmt(p.ipc, 2)]) {
        tr.createEl("td", { cls: "chem-nb-num", text: v });
      }
    });
    root.createDiv({
      cls: "chem-nb-muted chem-nb-note",
      text: `Potentials vs ${ref.label}. Peaks are the largest anodic and cathodic currents of each file; E½ and ΔEp are meaningful for a single reversible wave.`,
    });
  }
  const files = root.createDiv({ cls: "chem-nb-muted chem-nb-note" });
  files.setText(`Data: ${traces.map((t) => t.file).join(", ")}`);
  errorBox(root, warnings);
}
