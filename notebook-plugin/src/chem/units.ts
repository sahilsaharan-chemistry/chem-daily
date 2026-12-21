/** Quantity parsing and number formatting shared by the code blocks. */

export type QuantityKind =
  | "mass" // g
  | "volume" // L
  | "amount" // mol
  | "equiv" // dimensionless
  | "molarity" // mol/L
  | "density" // g/mL
  | "molarMass" // g/mol
  | "fraction" // 0..1 (wt%, %)
  | "charge" // C
  | "current" // A
  | "time" // s
  | "electrons" // n
  | "area" // cm2
  | "potential"; // V

interface UnitDef {
  kind: QuantityKind;
  factor: number;
}

const MICRO = "(?:µ|μ|u|mc)";

/** Unit spellings, matched case-sensitively, longest first. */
const UNIT_TABLE: [string, UnitDef][] = [
  ["kg", { kind: "mass", factor: 1e3 }],
  ["g", { kind: "mass", factor: 1 }],
  ["mg", { kind: "mass", factor: 1e-3 }],
  [`${MICRO}g`, { kind: "mass", factor: 1e-6 }],
  ["L", { kind: "volume", factor: 1 }],
  ["mL", { kind: "volume", factor: 1e-3 }],
  ["ml", { kind: "volume", factor: 1e-3 }],
  [`${MICRO}L`, { kind: "volume", factor: 1e-6 }],
  [`${MICRO}l`, { kind: "volume", factor: 1e-6 }],
  ["mol", { kind: "amount", factor: 1 }],
  ["mmol", { kind: "amount", factor: 1e-3 }],
  [`${MICRO}mol`, { kind: "amount", factor: 1e-6 }],
  ["nmol", { kind: "amount", factor: 1e-9 }],
  ["equiv\\.?", { kind: "equiv", factor: 1 }],
  ["equivalents?", { kind: "equiv", factor: 1 }],
  ["eq\\.?", { kind: "equiv", factor: 1 }],
  ["mol ?%", { kind: "equiv", factor: 0.01 }],
  ["M", { kind: "molarity", factor: 1 }],
  ["mM", { kind: "molarity", factor: 1e-3 }],
  [`${MICRO}M`, { kind: "molarity", factor: 1e-6 }],
  ["mol/L", { kind: "molarity", factor: 1 }],
  ["mol L-1", { kind: "molarity", factor: 1 }],
  ["N", { kind: "molarity", factor: 1 }],
  ["g/mL", { kind: "density", factor: 1 }],
  ["g/ml", { kind: "density", factor: 1 }],
  ["g mL-1", { kind: "density", factor: 1 }],
  ["g/cm3", { kind: "density", factor: 1 }],
  ["g/cm\\^3", { kind: "density", factor: 1 }],
  ["g cm-3", { kind: "density", factor: 1 }],
  ["g/cc", { kind: "density", factor: 1 }],
  ["kg/L", { kind: "density", factor: 1 }],
  ["g/mol", { kind: "molarMass", factor: 1 }],
  ["g mol-1", { kind: "molarMass", factor: 1 }],
  ["Da", { kind: "molarMass", factor: 1 }],
  ["wt ?%", { kind: "fraction", factor: 0.01 }],
  ["%", { kind: "fraction", factor: 0.01 }],
  ["C", { kind: "charge", factor: 1 }],
  ["mC", { kind: "charge", factor: 1e-3 }],
  ["A", { kind: "current", factor: 1 }],
  ["mA", { kind: "current", factor: 1e-3 }],
  [`${MICRO}A`, { kind: "current", factor: 1e-6 }],
  ["nA", { kind: "current", factor: 1e-9 }],
  ["s", { kind: "time", factor: 1 }],
  ["sec", { kind: "time", factor: 1 }],
  ["min", { kind: "time", factor: 60 }],
  ["h", { kind: "time", factor: 3600 }],
  ["hr?s?", { kind: "time", factor: 3600 }],
  ["e[-−]?", { kind: "electrons", factor: 1 }],
  ["electrons?", { kind: "electrons", factor: 1 }],
  ["cm2", { kind: "area", factor: 1 }],
  ["cm\\^2", { kind: "area", factor: 1 }],
  ["cm²", { kind: "area", factor: 1 }],
  ["mm2", { kind: "area", factor: 1e-2 }],
  ["mm²", { kind: "area", factor: 1e-2 }],
  ["V", { kind: "potential", factor: 1 }],
  ["mV", { kind: "potential", factor: 1e-3 }],
];

const UNIT_PATTERNS = UNIT_TABLE.map(([pattern, def]) => ({
  re: new RegExp(`^(?:${pattern})(?![A-Za-z0-9µμ²^/])`),
  def,
}));

const NUMBER_RE = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*/;

export interface Quantity {
  /** Value in base units: g, L, mol, mol/L, g/mL, g/mol, fraction, C, A, s, cm2, V. */
  value: number;
  kind: QuantityKind;
  /** Text after the unit, e.g. "in hexanes" from "1.6 M in hexanes". */
  rest: string;
}

/**
 * Parses "12.5 mg", "1.6 M in hexanes", "5 mol%", "0.789 g/mL", "2 e-".
 * Returns undefined when the text does not start with a number and a known unit.
 * `allowed` restricts the kinds considered (so "25 C" is not a charge in a reagent table).
 */
export function parseQuantity(text: string, allowed?: QuantityKind[]): Quantity | undefined {
  const t = text.trim().replace(/[\u2212]/g, "-");
  const num = NUMBER_RE.exec(t);
  if (!num) return undefined;
  const value = parseFloat(num[1]);
  if (!Number.isFinite(value)) return undefined;
  const after = t.slice(num[0].length);
  // longest unit first
  let best: { len: number; def: UnitDef } | undefined;
  for (const { re, def } of UNIT_PATTERNS) {
    if (allowed && !allowed.includes(def.kind)) continue;
    const m = re.exec(after);
    if (m && (!best || m[0].length > best.len)) best = { len: m[0].length, def };
  }
  if (!best) return undefined;
  return { value: value * best.def.factor, kind: best.def.kind, rest: after.slice(best.len).trim() };
}

/** Parses "n = 2", "n=2", "2 e", "2e-", "2 electrons" into an electron count. */
export function parseElectrons(text: string): number | undefined {
  const t = text.trim();
  const m = /^n\s*=\s*(\d+(?:\.\d+)?)$/.exec(t);
  if (m) return parseFloat(m[1]);
  const q = parseQuantity(t, ["electrons"]);
  return q && !q.rest ? q.value : undefined;
}

/** Rounds to `sig` significant figures and prints without exponent for lab-scale numbers. */
export function sig(value: number, sigFigs = 3): string {
  if (!Number.isFinite(value)) return "—";
  if (value === 0) return "0";
  const digits = Math.floor(Math.log10(Math.abs(value)));
  const decimals = Math.max(0, sigFigs - 1 - digits);
  if (decimals > 8) return value.toExponential(sigFigs - 1);
  const rounded = Number(value.toFixed(decimals));
  // toFixed keeps trailing zeros that are significant (0.500 mmol)
  return rounded.toFixed(decimals);
}

/** Fixed decimals, rounding halves up (554.535 -> 554.54 despite binary floating point). */
export function halfUp(value: number, decimals: number): string {
  const f = 10 ** decimals;
  return (Math.round(value * f + Math.sign(value) * 1e-6) / f).toFixed(decimals);
}

/** Molar mass to 0.01 g/mol. */
export function formatMolarMass(mw: number): string {
  return halfUp(mw, 2);
}

/** Formats a fixed number of decimals, trimming nothing (for masses, m/z). */
export function fixed(value: number, decimals: number): string {
  return Number.isFinite(value) ? value.toFixed(decimals) : "—";
}

/** "12.5 mg", "1.25 g", "850 µg". */
export function formatMass(grams: number): string {
  const mg = grams * 1e3;
  if (mg >= 1000) return `${sig(grams)} g`;
  if (mg >= 1) return `${sig(mg)} mg`;
  return `${sig(mg * 1e3)} µg`;
}

/** "250 µL", "1.20 mL", "1.50 L". */
export function formatVolume(liters: number): string {
  const mL = liters * 1e3;
  if (mL >= 1000) return `${sig(liters)} L`;
  if (mL >= 1) return `${sig(mL)} mL`;
  return `${sig(mL * 1e3)} µL`;
}

/** "0.500 mmol", "12.5 µmol", "1.20 mol". */
export function formatAmount(mol: number): string {
  const mmol = mol * 1e3;
  if (mmol >= 1000) return `${sig(mol)} mol`;
  if (mmol >= 0.1) return `${sig(mmol)} mmol`;
  return `${sig(mmol * 1e3)} µmol`;
}

/** Amount in mmol for a table column. */
export function formatMmol(mol: number): string {
  return sig(mol * 1e3);
}

/** Equivalents: "1.00", "0.050", "1.05", "10.0". */
export function formatEquiv(equiv: number): string {
  if (!Number.isFinite(equiv)) return "—";
  if (equiv >= 100) return equiv.toFixed(0);
  if (equiv >= 0.1) return equiv.toFixed(2);
  return sig(equiv, 2);
}

/** "1.20 C", "350 mC". */
export function formatCharge(coulomb: number): string {
  if (Math.abs(coulomb) >= 1) return `${sig(coulomb)} C`;
  return `${sig(coulomb * 1e3)} mC`;
}

/** Formats the remaining text of a parsed quantity as a note, if any. */
export function restNote(q: Quantity | undefined): string | undefined {
  return q && q.rest ? q.rest : undefined;
}
