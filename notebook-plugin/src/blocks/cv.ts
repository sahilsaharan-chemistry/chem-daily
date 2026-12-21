/**
 * The ```cv``` block: options and data-file reading for voltammograms.
 *
 *   file: Data/EX-003 Fc CV.csv
 *   label: 1 mM ferrocene
 *   file: Data/EX-003 blank.csv     (each file: starts a new trace)
 *   label: electrolyte only
 *   fc: 0.452                       (E½ of Fc+/Fc vs. your reference → axis vs Fc+/Fc)
 *   reference: Ag/AgNO3             (axis label when fc/shift is not given)
 *   convention: IUPAC               (or US: cathodic current positive, potential axis reversed)
 *   area: 0.0707 cm2                (plot current density)
 *   peaks: true                     (peak potentials, E½ and ΔEp; after a file: line, for that file only)
 *
 * Reads CH Instruments text/CSV exports, BioLogic .mpt (pick columns by name),
 * Gamry .DTA curve tables and plain two-column CSV/TSV. Pure logic, no Obsidian imports.
 */
import { parseQuantity } from "../chem/units.ts";

export interface TraceSpec {
  file: string;
  label?: string;
  /** 1-based column number or header name. */
  x?: string;
  y?: string;
  /** Unit of the potential column (V or mV) and current column (A, mA, µA, nA) when the header doesn't say. */
  xUnit?: string;
  yUnit?: string;
  /** Overrides the block-wide peaks option for this file. */
  peaks?: boolean;
}

export interface CvOptions {
  traces: TraceSpec[];
  title?: string;
  /** E½ of Fc+/Fc measured vs. the reference used, V. */
  fc?: number;
  /** Added to every potential, V. */
  shift?: number;
  reference?: string;
  convention: "IUPAC" | "US";
  /** Electrode area, cm². */
  area?: number;
  peaks: boolean;
  errors: string[];
}

export function parseCvOptions(source: string): CvOptions {
  const opts: CvOptions = { traces: [], convention: "IUPAC", peaks: false, errors: [] };
  const defaults: Partial<TraceSpec> = {};
  let current: TraceSpec | undefined;
  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const m = /^([A-Za-z_ ]+?)\s*:\s*(.*)$/.exec(line);
    if (!m) {
      opts.errors.push(`could not read "${line}" (expected key: value)`);
      continue;
    }
    const key = m[1].toLowerCase().replace(/\s+/g, "_");
    const value = m[2].trim().replace(/^\[\[(.*)\]\]$/, "$1");
    const target = current ?? defaults;
    switch (key) {
      case "file":
        current = { ...defaults, file: value };
        opts.traces.push(current);
        break;
      case "label":
        if (current) current.label = value;
        else opts.errors.push("label: goes after its file: line");
        break;
      case "x":
      case "potential":
        target.x = value;
        break;
      case "y":
      case "current":
        target.y = value;
        break;
      case "x_unit":
        target.xUnit = value;
        break;
      case "y_unit":
        target.yUnit = value;
        break;
      case "title":
        opts.title = value;
        break;
      case "fc":
      case "e_fc":
      case "ferrocene": {
        const v = parsePotential(value);
        if (v === undefined) opts.errors.push(`fc: "${value}" should be a potential in V, e.g. fc: 0.452`);
        else opts.fc = v;
        break;
      }
      case "shift": {
        const v = parsePotential(value);
        if (v === undefined) opts.errors.push(`shift: "${value}" should be a potential in V`);
        else opts.shift = v;
        break;
      }
      case "reference":
      case "ref":
        opts.reference = value;
        break;
      case "convention":
        if (/^us|polarographic|american/i.test(value)) opts.convention = "US";
        else if (/^iupac/i.test(value)) opts.convention = "IUPAC";
        else opts.errors.push(`convention: "${value}" should be IUPAC or US`);
        break;
      case "area": {
        const q = parseQuantity(value, ["area"]) ?? (/^[\d.]+$/.test(value) ? { value: parseFloat(value), kind: "area", rest: "" } : undefined);
        if (q && q.value > 0) opts.area = q.value;
        else opts.errors.push(`area: "${value}" should be in cm2`);
        break;
      }
      case "peaks": {
        const on = /^(true|yes|on|1)$/i.test(value);
        if (current) current.peaks = on; // after a file: line, only that trace
        else opts.peaks = on;
        break;
      }
      default:
        opts.errors.push(`unknown option "${m[1]}"`);
    }
  }
  if (opts.traces.length === 0) opts.errors.push("add a data file: file: Data/my-cv.csv");
  return opts;
}

function parsePotential(value: string): number | undefined {
  const q = parseQuantity(value, ["potential"]);
  if (q) return q.value;
  if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(value.trim())) return parseFloat(value);
  return undefined;
}

export interface CvData {
  /** Potentials, V (raw, before referencing). */
  e: Float64Array;
  /** Currents, A. */
  i: Float64Array;
  xHeader?: string;
  yHeader?: string;
  warnings: string[];
}

function splitFields(line: string, delimiter: string): string[] {
  if (delimiter === " ") return line.trim().split(/\s+/);
  return line.split(delimiter).map((f) => f.trim());
}

function toNumber(field: string | undefined, decimalComma: boolean): number {
  if (field === undefined) return NaN;
  let f = field.trim();
  if (decimalComma) f = f.replace(",", ".");
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(f)) return NaN;
  return parseFloat(f);
}

function detectDelimiter(lines: string[]): string {
  // judge on lines that look like data (numbers and separators only), else on any line with digits
  const numeric = lines.filter((l) => /\d/.test(l) && /^[\s\d.,;eE+\-]+$/.test(l));
  const sample = (numeric.length >= 2 ? numeric : lines.filter((l) => /\d/.test(l))).slice(-50);
  const score = (d: string) => {
    const counts = sample.map((l) => l.split(d).length - 1);
    const nonzero = counts.filter((c) => c > 0);
    if (nonzero.length < sample.length * 0.8) return 0;
    // consistent field count wins
    const mode = nonzero.sort((a, b) => a - b)[Math.floor(nonzero.length / 2)];
    return nonzero.filter((c) => c === mode).length;
  };
  let best = " ";
  let bestScore = 0;
  for (const d of ["\t", ";", ","]) {
    const s = score(d);
    if (s > bestScore) {
      best = d;
      bestScore = s;
    }
  }
  return best;
}

/** Scale factor to V from a header or unit string; undefined if no unit found. */
function potentialFactor(text: string | undefined): number | undefined {
  if (!text) return undefined;
  if (/(^|[^a-z])mV\b/.test(text)) return 1e-3;
  if (/(^|[\s/(\[])V\b/.test(text) || /^V$/.test(text.trim())) return 1;
  return undefined;
}

/** Scale factor to A from a header or unit string; undefined if no unit found. */
function currentFactor(text: string | undefined): number | undefined {
  if (!text) return undefined;
  const t = text.trim();
  if (/(^|[^a-zA-Z])mA\b/.test(t)) return 1e-3;
  if (/(^|[^a-zA-Z])(µ|μ|u)A\b/.test(t)) return 1e-6;
  if (/(^|[^a-zA-Z])nA\b/.test(t)) return 1e-9;
  if (/(^|[\s/(\[])A\b/.test(t) || /^A$/.test(t)) return 1;
  return undefined;
}

/** Reads potential/current pairs out of a text export. */
export function parseCvData(text: string, spec: TraceSpec): CvData {
  const warnings: string[] = [];
  const lines = text.split(/\r?\n/);
  const delimiter = detectDelimiter(lines);
  const rows = lines.map((l) => (l.trim() ? splitFields(l.replace(/^\uFEFF/, ""), delimiter) : []));
  // decimal commas: ";" or tab separated files where numbers look like 1,23E-03
  const decimalComma =
    delimiter !== "," && rows.some((r) => r.some((f) => /^[+-]?\d+,\d+([eE][+-]?\d+)?$/.test(f)));

  const isNumericRow = (r: string[], cols: number[]) => cols.every((c) => Number.isFinite(toNumber(r[c], decimalComma)));

  // first data row: two or more numeric fields
  const firstData = rows.findIndex((r) => r.filter((f) => Number.isFinite(toNumber(f, decimalComma))).length >= 2);
  if (firstData < 0) return { e: new Float64Array(), i: new Float64Array(), warnings: ["no numeric data found"] };

  const headerLines = rows.slice(Math.max(0, firstData - 6), firstData).reverse();
  const resolve = (want: string | undefined, fallback: number): { col: number; header?: string } => {
    if (want === undefined || want === "") return { col: fallback };
    if (/^\d+$/.test(want)) return { col: parseInt(want, 10) - 1 };
    for (const h of headerLines) {
      const idx = h.findIndex((f) => f === want);
      if (idx >= 0) return { col: idx, header: h[idx] };
    }
    for (const h of headerLines) {
      const idx = h.findIndex((f) => f.toLowerCase().includes(want.toLowerCase()));
      if (idx >= 0) return { col: idx, header: h[idx] };
    }
    warnings.push(`column "${want}" not found; using column ${fallback + 1}`);
    return { col: fallback };
  };

  // default columns: the first two that are numeric in the first data row
  const numericCols = rows[firstData]
    .map((f, idx) => (Number.isFinite(toNumber(f, decimalComma)) ? idx : -1))
    .filter((idx) => idx >= 0);
  const xr = resolve(spec.x, numericCols[0]);
  const yr = resolve(spec.y, numericCols[1] ?? numericCols[0] + 1);
  const headerFor = (col: number, found?: string) => {
    if (found) return found;
    for (const h of headerLines) if (h.length > col && !Number.isFinite(toNumber(h[col], decimalComma)) && h[col]) return h[col];
    return undefined;
  };
  const xHeader = headerFor(xr.col, xr.header);
  const yHeader = headerFor(yr.col, yr.header);

  const xf = potentialFactor(spec.xUnit) ?? potentialFactor(xHeader) ?? 1;
  let yf = currentFactor(spec.yUnit) ?? currentFactor(yHeader);
  if (yf === undefined) {
    yf = 1;
    if (!spec.yUnit) warnings.push("current unit not in the header; assuming A (set y_unit: mA if needed)");
  }

  const e: number[] = [];
  const i: number[] = [];
  for (let r = firstData; r < rows.length; r++) {
    const row = rows[r];
    if (!isNumericRow(row, [xr.col, yr.col])) continue;
    e.push(toNumber(row[xr.col], decimalComma) * xf);
    i.push(toNumber(row[yr.col], decimalComma) * yf);
  }
  if (e.length < 2) warnings.push("fewer than two data points");
  return { e: Float64Array.from(e), i: Float64Array.from(i), xHeader, yHeader, warnings };
}

export interface Peaks {
  /** Anodic peak: potential (V, as plotted) and current (A). */
  epa: number;
  ipa: number;
  epc: number;
  ipc: number;
  /** Midpoint potential (E½ for a reversible couple), V. */
  eHalf: number;
  /** Peak separation, V. */
  dEp: number;
}

/** Largest anodic and cathodic currents. In US convention cathodic current is positive. */
export function findPeaks(e: ArrayLike<number>, i: ArrayLike<number>, convention: "IUPAC" | "US"): Peaks | undefined {
  if (e.length < 3) return undefined;
  let maxIdx = 0;
  let minIdx = 0;
  for (let k = 1; k < i.length; k++) {
    if (i[k] > i[maxIdx]) maxIdx = k;
    if (i[k] < i[minIdx]) minIdx = k;
  }
  const [a, c] = convention === "IUPAC" ? [maxIdx, minIdx] : [minIdx, maxIdx];
  return {
    epa: e[a],
    ipa: i[a],
    epc: e[c],
    ipc: i[c],
    eHalf: (e[a] + e[c]) / 2,
    dEp: Math.abs(e[a] - e[c]),
  };
}

/** Potential offset applied for plotting, V, and the axis reference label. */
export function referencing(opts: CvOptions): { offset: number; label: string } {
  if (opts.fc !== undefined) return { offset: -opts.fc + (opts.shift ?? 0), label: "Fc⁺/Fc" };
  return { offset: opts.shift ?? 0, label: opts.reference ?? "ref." };
}

/** "Nice" axis ticks (steps of 1, 2, 2.5 or 5 × 10^n) covering [min, max], about `target` of them. */
export function niceTicks(min: number, max: number, target = 6): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (min === max) {
    const pad = Math.abs(min) * 0.1 || 1;
    min -= pad;
    max += pad;
  }
  const raw = (max - min) / Math.max(1, target - 1);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  let step = mag;
  let bestScore = Infinity;
  for (const m of [mag / 10, mag, mag * 10]) {
    for (const f of [1, 2, 2.5, 5]) {
      const s = f * m;
      const count = Math.floor(max / s + 1e-9) - Math.ceil(min / s - 1e-9) + 1;
      if (count < 2) continue;
      const score = Math.abs(count - target) + (f === 2.5 ? 0.5 : 0);
      if (score < bestScore) {
        bestScore = score;
        step = s;
      }
    }
  }
  const start = Math.ceil(min / step - 1e-9) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 1e-9; v += step) ticks.push(Math.abs(v) < step * 1e-9 ? 0 : Number(v.toPrecision(12)));
  return ticks;
}

/** Picks a display unit for currents of this size. */
export function currentUnit(maxAbs: number, density: boolean): { factor: number; label: string } {
  const suffix = density ? "/cm²" : "";
  if (maxAbs >= 1e-1) return { factor: 1, label: `A${suffix}` };
  if (maxAbs >= 1e-4) return { factor: 1e3, label: `mA${suffix}` };
  if (maxAbs >= 1e-7) return { factor: 1e6, label: `µA${suffix}` };
  return { factor: 1e9, label: `nA${suffix}` };
}

/** Keeps at most `max` points, evenly spaced along the recording. */
export function decimate(n: number, max: number): number[] {
  if (n <= max) return Array.from({ length: n }, (_, k) => k);
  const step = n / max;
  const idx: number[] = [];
  for (let k = 0; k < max; k++) idx.push(Math.floor(k * step));
  if (idx[idx.length - 1] !== n - 1) idx.push(n - 1);
  return idx;
}
