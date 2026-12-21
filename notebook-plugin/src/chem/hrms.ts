import { ELECTRON_MASS } from "./elements.ts";
import {
  chargeLabel,
  type Counts,
  FormulaError,
  hillFormula,
  monoisotopicMass,
  parseFormula,
} from "./formula.ts";

export interface IonTerm {
  sign: 1 | -1;
  coef: number;
  text: string;
  counts: Counts;
}

export interface IonSpec {
  /** Number of M in the ion ("2M+Na" -> 2). */
  multiplier: number;
  terms: IonTerm[];
  /** Signed charge of the ion. */
  charge: number;
  /** Normalized label such as "[M+H]+", "[2M+Na]+", "[M]2+". */
  label: string;
}

/**
 * Parses an ion description: "[M+H]+", "[M+Na]+", "[2M+Na]+", "[M+2H]2+", "[M-Cl]+",
 * "[M-H]-", "[M]+", "M+", "M+H+" or "M+•". Multiply charged ions need brackets.
 */
export function parseIon(input: string): IonSpec {
  let s = input
    .trim()
    .replace(/[\u2212\u2013]/g, "-")
    .replace(/\s+/g, "")
    .replace(/[⁺]/g, "+")
    .replace(/[⁻]/g, "-")
    .replace(/[•·˙∙]/g, ""); // radical dot
  let inner: string;
  let charge: number;
  if (s.startsWith("[")) {
    const close = s.lastIndexOf("]");
    if (close < 0) throw new FormulaError(`missing "]" in ion "${input}"`);
    inner = s.slice(1, close);
    const tail = s.slice(close + 1).replace(/^\^/, "");
    const m = /^(\d*)([+-])$/.exec(tail) || /^([+-])(\d*)$/.exec(tail);
    if (!m) throw new FormulaError(`add the charge after "]", e.g. [M+H]+`);
    const [digits, sign] = /\d/.test(m[1]) || m[1] === "" ? [m[1], m[2]] : [m[2], m[1]];
    charge = (sign === "-" ? -1 : 1) * (digits ? parseInt(digits, 10) : 1);
  } else {
    const m = /([+-])$/.exec(s);
    if (!m) throw new FormulaError(`add the charge, e.g. [M+H]+ or M+`);
    charge = m[1] === "-" ? -1 : 1;
    inner = s.slice(0, -1);
  }
  const head = /^(\d*)M/.exec(inner);
  if (!head) throw new FormulaError(`the ion must start with M, e.g. [M+H]+`);
  const multiplier = head[1] ? parseInt(head[1], 10) : 1;
  const terms: IonTerm[] = [];
  let rest = inner.slice(head[0].length);
  const termRe = /^([+-])(\d*)([^+-]+)/;
  while (rest) {
    const t = termRe.exec(rest);
    if (!t) throw new FormulaError(`could not read "${rest}" in ion "${input}"`);
    const coef = t[2] ? parseInt(t[2], 10) : 1;
    const parsed = parseFormula(t[3]);
    terms.push({ sign: t[1] === "-" ? -1 : 1, coef, text: t[3], counts: parsed.counts });
    rest = rest.slice(t[0].length);
  }
  const label =
    "[" +
    (multiplier > 1 ? multiplier : "") +
    "M" +
    terms.map((t) => (t.sign > 0 ? "+" : "-") + (t.coef > 1 ? t.coef : "") + t.text).join("") +
    "]" +
    chargeLabel(charge);
  return { multiplier, terms, charge, label };
}

export interface HrmsResult {
  ion: IonSpec;
  /** Ion formula in Hill order, without charge. */
  ionFormula: string;
  ionCounts: Counts;
  /** Calculated m/z. */
  mz: number;
  found?: number;
  /** The found value as typed, to keep its decimals. */
  foundText?: string;
  ppm?: number;
  /** found - calcd, in mDa. */
  deltaMilli?: number;
}

/** Computes m/z of an ion of molecule `formula`. `ion` defaults to the charge written on the formula. */
export function computeHrms(formula: string, ion?: string, found?: string): HrmsResult {
  const parsed = parseFormula(formula);
  let spec: IonSpec;
  if (ion && ion.trim()) {
    spec = parseIon(ion);
  } else {
    if (parsed.charge === 0) throw new FormulaError(`add "ion:", e.g. ion: [M+H]+`);
    spec = { multiplier: 1, terms: [], charge: parsed.charge, label: "[M]" + chargeLabel(parsed.charge) };
  }
  const counts: Counts = {};
  for (const [el, n] of Object.entries(parsed.counts)) counts[el] = n * spec.multiplier;
  for (const term of spec.terms) {
    for (const [el, n] of Object.entries(term.counts)) counts[el] = (counts[el] ?? 0) + term.sign * term.coef * n;
  }
  for (const [el, n] of Object.entries(counts)) {
    if (n < -1e-9) throw new FormulaError(`the ion would have ${n} ${el}: M has too few ${el} to lose`);
    if (Math.abs(n) < 1e-9) delete counts[el];
  }
  const z = spec.charge;
  const mz = (monoisotopicMass(counts) - z * ELECTRON_MASS) / Math.abs(z);
  const result: HrmsResult = { ion: spec, ionFormula: hillFormula(counts), ionCounts: counts, mz };
  if (found !== undefined && found.trim() !== "") {
    const f = parseFloat(found);
    if (!Number.isFinite(f)) throw new FormulaError(`"found" must be a number`);
    result.found = f;
    result.foundText = found.trim();
    result.ppm = ((f - mz) / mz) * 1e6;
    result.deltaMilli = (f - mz) * 1e3;
  }
  return result;
}

/** One-line characterization text in the usual SI style. */
export function hrmsSentence(r: HrmsResult, method = "ESI"): string {
  const calcd = r.mz.toFixed(4);
  const head = `HRMS (${method}) m/z: ${r.ion.label} calcd for ${r.ionFormula}${chargeLabel(r.ion.charge)} ${calcd}`;
  return r.foundText ? `${head}; found ${r.foundText}.` : `${head}; found —.`;
}
