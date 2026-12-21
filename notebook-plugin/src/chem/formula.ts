import { ELEMENTS } from "./elements.ts";

/** Element symbol -> number of atoms (fractional when a solvate like ·0.5CH2Cl2 is included). */
export type Counts = Record<string, number>;

export class FormulaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FormulaError";
  }
}

/**
 * Ligand, protecting-group and solvent abbreviations. They are matched before element
 * symbols, longest first and case-sensitively, so "OTf", "NTf2", "PPh3", "OAc" and
 * "Bu4N" work out of the box. A few of them shadow element sequences that do not occur
 * on the bench: Ac is acetyl (not actinium), Ts is tosyl (not tennessine), and
 * IPr/IMes/SIPr/SIMes are the NHC ligands (not I + Pr, S + I + Mes, ...).
 */
export const ABBREVIATIONS: Record<string, string> = {
  // alkyl / aryl
  Me: "CH3",
  Et: "C2H5",
  nPr: "C3H7",
  iPr: "C3H7",
  Bu: "C4H9",
  nBu: "C4H9",
  iBu: "C4H9",
  sBu: "C4H9",
  tBu: "C4H9",
  Cy: "C6H11",
  Ph: "C6H5",
  Bn: "C7H7",
  Tol: "C7H7",
  Xyl: "C8H9",
  Mes: "C9H11",
  Dipp: "C12H17",
  Ad: "C10H15",
  // acyl / sulfonyl / protecting groups
  Ac: "C2H3O",
  Bz: "C7H5O",
  Piv: "C5H9O",
  Tf: "CF3SO2",
  Ts: "C7H7SO2",
  Ms: "CH3SO2",
  Boc: "C5H9O2",
  Cbz: "C8H7O2",
  Fmoc: "C15H11O2",
  TMS: "C3H9Si",
  TES: "C6H15Si",
  TBS: "C6H15Si",
  TBDMS: "C6H15Si",
  TIPS: "C9H21Si",
  TBDPS: "C16H19Si",
  pin: "C6H12O2",
  // cyclopentadienyls and other organometallic ligands
  Cp: "C5H5",
  "Cp*": "C10H15",
  "Cp'": "C6H7",
  Ind: "C9H7",
  Tp: "C9H10BN6",
  "Tp*": "C15H22BN6",
  cod: "C8H12",
  nbd: "C7H8",
  dba: "C17H14O",
  acac: "C5H7O2",
  hfac: "C5HF6O2",
  py: "C5H5N",
  Py: "C5H5N",
  bpy: "C10H8N2",
  bipy: "C10H8N2",
  dtbbpy: "C18H24N2",
  phen: "C12H8N2",
  tpy: "C15H11N3",
  terpy: "C15H11N3",
  en: "C2H8N2",
  tmeda: "C6H16N2",
  TMEDA: "C6H16N2",
  dppm: "C25H22P2",
  dppe: "C26H24P2",
  dppp: "C27H26P2",
  dppf: "C34H28FeP2",
  dmpe: "C6H16P2",
  Xantphos: "C39H32OP2",
  IMes: "C21H24N2",
  SIMes: "C21H26N2",
  IPr: "C27H36N2",
  SIPr: "C27H38N2",
  BArF: "C32H12BF24",
  BArF4: "C32H12BF24",
  BArF24: "C32H12BF24",
  // solvents, bases and reagents commonly written as abbreviations
  THF: "C4H8O",
  thf: "C4H8O",
  DMF: "C3H7NO",
  dmf: "C3H7NO",
  DMSO: "C2H6OS",
  dmso: "C2H6OS",
  DME: "C4H10O2",
  dme: "C4H10O2",
  DCM: "CH2Cl2",
  TFA: "C2HF3O2",
  DMAP: "C7H10N2",
  DBU: "C9H16N2",
  DIPEA: "C8H19N",
};

const ABBREVIATION_KEYS = Object.keys(ABBREVIATIONS).sort((a, b) => b.length - a.length);
/** Element symbols whose second letter can instead start tBu/iPr/iBu (PtBu3 = P(tBu)3, LiNiPr2 = LDA). */
const PREFIXED_ALKYLS = ["tBu", "iPr", "iBu"];

const OPENERS: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
const CLOSERS = new Set([")", "]", "}"]);
const SEPARATORS = new Set([".", "*"]);

const SUBSCRIPTS: Record<string, string> = {
  "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9",
};
const SUPERSCRIPTS: Record<string, string> = {
  "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9",
  "⁺": "+", "⁻": "-",
};

export interface ParsedFormula {
  counts: Counts;
  /** Net charge written on the formula ("[Ru(bpy)3]2+" -> 2), 0 if none. */
  charge: number;
}

/** Normalizes dashes, dots and subscripts, and removes whitespace. Superscripts are kept. */
function normalize(input: string): string {
  let s = input.trim();
  s = s.replace(/[\u2212\u2013\u2014]/g, "-"); // minus sign, en and em dash
  s = s.replace(/[·•∙⋅]/g, ".");
  s = s.replace(/[₀-₉]/g, (c) => SUBSCRIPTS[c]);
  s = s.replace(/\s+/g, "");
  return s;
}

/** Splits a trailing charge off a normalized formula. */
export function splitCharge(s: string): { body: string; charge: number } {
  // superscript charge: ²⁺, ⁺, ³⁻
  let m = s.match(/([⁰¹²³⁴⁵⁶⁷⁸⁹]*)([⁺⁻]+)$/);
  if (m) {
    const digits = m[1].replace(/./g, (c) => SUPERSCRIPTS[c]);
    const signs = m[2];
    return { body: s.slice(0, -m[0].length), charge: chargeValue(digits, signs.replace(/./g, (c) => SUPERSCRIPTS[c])) };
  }
  // caret: ^2+, ^+, ^+2
  m = s.match(/\^(\d*)([+-]+)$/) || s.match(/\^([+-])(\d+)$/);
  if (m) {
    const [digits, signs] = /\d/.test(m[1]) ? [m[1], m[2]] : [m[2], m[1]];
    return { body: s.slice(0, -m[0].length), charge: chargeValue(digits, signs) };
  }
  // after a closing bracket the digits belong to the charge: [Ru(bpy)3]2+
  m = s.match(/([\])}])(\d*)([+-]+)$/);
  if (m) {
    return { body: s.slice(0, -(m[0].length - 1)), charge: chargeValue(m[2], m[3]) };
  }
  // sign then digits: Fe+3
  m = s.match(/([+-])(\d+)$/);
  if (m) return { body: s.slice(0, -m[0].length), charge: chargeValue(m[2], m[1]) };
  // bare signs: C25H20Cl2N3+ (the 3 is a count), Cl-, ++
  m = s.match(/([+-]+)$/);
  if (m) return { body: s.slice(0, -m[0].length), charge: chargeValue("", m[1]) };
  return { body: s, charge: 0 };
}

function chargeValue(digits: string, signs: string): number {
  const sign = signs[0] === "-" ? -1 : 1;
  if (signs.length > 1) {
    if (digits) throw new FormulaError(`unclear charge "${digits}${signs}"`);
    if (!/^(\++|-+)$/.test(signs)) throw new FormulaError(`unclear charge "${signs}"`);
    return sign * signs.length;
  }
  return sign * (digits ? parseInt(digits, 10) : 1);
}

const abbreviationCache = new Map<string, Counts>();
function abbreviationCounts(key: string): Counts {
  let counts = abbreviationCache.get(key);
  if (!counts) {
    counts = parseFormula(ABBREVIATIONS[key]).counts;
    abbreviationCache.set(key, counts);
  }
  return counts;
}

function addInto(target: Counts, source: Counts, factor: number): void {
  for (const [el, n] of Object.entries(source)) {
    target[el] = (target[el] ?? 0) + n * factor;
  }
}

class Scanner {
  pos = 0;
  readonly s: string;
  constructor(s: string) {
    this.s = s;
  }

  fail(message: string): never {
    const where = this.pos < this.s.length ? ` at "${this.s.slice(this.pos, this.pos + 6)}"` : "";
    throw new FormulaError(message + where);
  }

  readInt(): number | undefined {
    const m = /^\d+/.exec(this.s.slice(this.pos));
    if (!m) return undefined;
    this.pos += m[0].length;
    return parseInt(m[0], 10);
  }

  /** Leading multiplier of a formula or solvate part: "2", "0.5", "1.5". */
  readMultiplier(): number | undefined {
    const m = /^(\d+(?:\.\d+)?|\.\d+)(?=[A-Za-z([{])/.exec(this.s.slice(this.pos));
    if (!m) return undefined;
    this.pos += m[0].length;
    return parseFloat(m[0]);
  }

  /** formula := [mult] sequence { ("." | "*") [mult] sequence } */
  parseTop(): Counts {
    const total: Counts = {};
    for (;;) {
      const mult = this.readMultiplier() ?? 1;
      const start = this.pos;
      const part = this.parseSequence(0);
      if (this.pos === start) this.fail("expected an element");
      addInto(total, part, mult);
      if (this.pos >= this.s.length) return total;
      const ch = this.s[this.pos];
      if (SEPARATORS.has(ch)) {
        this.pos++;
        continue;
      }
      if (CLOSERS.has(ch)) this.fail(`unmatched "${ch}"`);
      this.fail(`unexpected "${ch}"`);
    }
  }

  parseSequence(depth: number): Counts {
    const counts: Counts = {};
    while (this.pos < this.s.length) {
      const ch = this.s[this.pos];
      if (ch in OPENERS) {
        this.pos++;
        const inner = this.parseSequence(depth + 1);
        if (this.s[this.pos] !== OPENERS[ch]) this.fail(`missing "${OPENERS[ch]}"`);
        this.pos++;
        const n = this.readInt() ?? 1;
        if (n === 0) this.fail("count of 0");
        addInto(counts, inner, n);
        continue;
      }
      if (CLOSERS.has(ch)) {
        if (depth === 0) this.fail(`unmatched "${ch}"`);
        return counts;
      }
      if (SEPARATORS.has(ch)) {
        if (depth > 0) this.fail(`"${ch}" inside brackets`);
        return counts;
      }
      const unit = this.readUnit();
      const n = this.readInt() ?? 1;
      if (n === 0) this.fail("count of 0");
      addInto(counts, unit, n);
    }
    if (depth > 0) this.fail("missing closing bracket");
    return counts;
  }

  /** One element symbol or abbreviation. */
  readUnit(): Counts {
    const rest = this.s.slice(this.pos);
    for (const key of ABBREVIATION_KEYS) {
      if (rest.startsWith(key)) {
        this.pos += key.length;
        return abbreviationCounts(key);
      }
    }
    const m = /^[A-Z][a-z]?/.exec(rest);
    if (!m) this.fail(/^[a-z]/.test(rest) ? "element symbols start with a capital letter" : "unexpected character");
    const two = m[0];
    if (two.length === 2 && ELEMENTS[two]) {
      const one = two[0];
      const prefersAlkyl = ELEMENTS[one] && one !== "D" && one !== "T" && PREFIXED_ALKYLS.some((a) => rest.startsWith(a, 1));
      if (!prefersAlkyl) {
        this.pos += 2;
        return { [two]: 1 };
      }
    }
    const one = rest[0];
    if (ELEMENTS[one]) {
      this.pos += 1;
      return { [one]: 1 };
    }
    this.fail(`unknown element "${two}"`);
  }
}

/** Parses a molecular formula such as "[Cp*IrCl(bpy)]PF6", "CuSO4·5H2O" or "C20H24Cl2IrN2·0.5CH2Cl2". */
export function parseFormula(input: string): ParsedFormula {
  const normalized = normalize(input);
  if (!normalized) throw new FormulaError("empty formula");
  const { body, charge } = splitCharge(normalized);
  if (!body) throw new FormulaError("empty formula");
  const scanner = new Scanner(body);
  const counts = scanner.parseTop();
  for (const [el, n] of Object.entries(counts)) if (n === 0) delete counts[el];
  if (Object.keys(counts).length === 0) throw new FormulaError("no atoms");
  return { counts, charge };
}

/** Returns the parsed formula, or undefined if it does not parse. */
export function tryParseFormula(input: string): ParsedFormula | undefined {
  try {
    return parseFormula(input);
  } catch {
    return undefined;
  }
}

/** Average molar mass in g/mol (IUPAC standard atomic weights). */
export function molarMass(counts: Counts): number {
  let m = 0;
  for (const [el, n] of Object.entries(counts)) m += ELEMENTS[el].avg * n;
  return m;
}

/** Neutral monoisotopic mass (most abundant isotope of each element), u. */
export function monoisotopicMass(counts: Counts): number {
  let m = 0;
  for (const [el, n] of Object.entries(counts)) m += ELEMENTS[el].mono * n;
  return m;
}

/** Element symbols in Hill order: C, H, then alphabetical (all alphabetical when there is no carbon). */
export function hillOrder(counts: Counts): string[] {
  const els = Object.keys(counts).filter((el) => counts[el] !== 0);
  const hasC = els.includes("C");
  return els.sort((a, b) => {
    if (hasC) {
      const rank = (e: string) => (e === "C" ? 0 : e === "H" ? 1 : 2);
      const d = rank(a) - rank(b);
      if (d !== 0) return d;
    }
    return a < b ? -1 : a > b ? 1 : 0;
  });
}

function formatCount(n: number): string {
  if (n === 1) return "";
  if (Number.isInteger(n)) return String(n);
  return String(Math.round(n * 100) / 100);
}

/** Hill formula as plain text, e.g. "C20H24Cl2IrN2". */
export function hillFormula(counts: Counts): string {
  return hillOrder(counts)
    .map((el) => el + formatCount(counts[el]))
    .join("");
}

/** Charge as written after a formula: "+", "2+", "-", "" for neutral. */
export function chargeLabel(charge: number): string {
  if (charge === 0) return "";
  const sign = charge > 0 ? "+" : "-";
  return Math.abs(charge) === 1 ? sign : `${Math.abs(charge)}${sign}`;
}

/** Mass percent of each element, in Hill order. */
export function composition(counts: Counts): { element: string; percent: number }[] {
  const total = molarMass(counts);
  return hillOrder(counts).map((el) => ({ element: el, percent: (100 * ELEMENTS[el].avg * counts[el]) / total }));
}

export interface FormulaPiece {
  text: string;
  kind: "text" | "sub" | "sup";
}

/**
 * Splits a plain formula such as "C20H24IrN2+" or "[Ru(bpy)3]2+" into text,
 * subscript and superscript pieces for display. Counts become subscripts and
 * a trailing charge becomes a superscript.
 */
export function formulaPieces(formula: string): FormulaPiece[] {
  const pieces: FormulaPiece[] = [];
  let body = formula;
  let charge = "";
  try {
    const split = splitCharge(normalize(formula));
    if (split.charge !== 0) {
      body = split.body;
      charge = chargeLabel(split.charge);
    }
  } catch {
    // display as typed
  }
  const re = /(\d+(?:\.\d+)?)|([^\d]+)/g;
  let m: RegExpExecArray | null;
  let prev = "";
  while ((m = re.exec(body))) {
    if (m[1]) {
      // a number right after a separator (·, .) or at the start is a multiplier, not a count
      const isMultiplier = prev === "" || /[.·*]$/.test(prev);
      pieces.push({ text: m[1], kind: isMultiplier ? "text" : "sub" });
      prev = m[1];
    } else {
      const text = m[2].replace(/\./g, "·");
      pieces.push({ text, kind: "text" });
      prev = m[2];
    }
  }
  if (charge) pieces.push({ text: charge, kind: "sup" });
  return pieces;
}
