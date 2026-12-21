/* Chem Notebook plugin. Built from notebook-plugin/ in this repository; edit the TypeScript sources there, not this file. */
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => ChemNotebookPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian5 = require("obsidian");

// src/chem/elements.ts
var ELEMENTS = {
  H: { z: 1, avg: 1.008, mono: 1.007825032, iso: 1 },
  He: { z: 2, avg: 4.002602, mono: 4.002603254, iso: 4 },
  Li: { z: 3, avg: 6.94, mono: 7.016003434, iso: 7 },
  Be: { z: 4, avg: 9.012183, mono: 9.012183062, iso: 9 },
  B: { z: 5, avg: 10.81, mono: 11.009305166, iso: 11 },
  C: { z: 6, avg: 12.011, mono: 12, iso: 12 },
  N: { z: 7, avg: 14.007, mono: 14.003074004, iso: 14 },
  O: { z: 8, avg: 15.999, mono: 15.994914619, iso: 16 },
  F: { z: 9, avg: 18.998403, mono: 18.998403162, iso: 19 },
  Ne: { z: 10, avg: 20.1797, mono: 19.992440175, iso: 20 },
  Na: { z: 11, avg: 22.989769, mono: 22.989769282, iso: 23 },
  Mg: { z: 12, avg: 24.305, mono: 23.985041689, iso: 24 },
  Al: { z: 13, avg: 26.981538, mono: 26.981538408, iso: 27 },
  Si: { z: 14, avg: 28.085, mono: 27.976926534, iso: 28 },
  P: { z: 15, avg: 30.973762, mono: 30.973761998, iso: 31 },
  S: { z: 16, avg: 32.06, mono: 31.972071174, iso: 32 },
  Cl: { z: 17, avg: 35.45, mono: 34.968852694, iso: 35 },
  Ar: { z: 18, avg: 39.9478, mono: 39.962383122, iso: 40 },
  K: { z: 19, avg: 39.0983, mono: 38.963706485, iso: 39 },
  Ca: { z: 20, avg: 40.078, mono: 39.96259085, iso: 40 },
  Sc: { z: 21, avg: 44.955907, mono: 44.955907051, iso: 45 },
  Ti: { z: 22, avg: 47.867, mono: 47.947940677, iso: 48 },
  V: { z: 23, avg: 50.9415, mono: 50.943957664, iso: 51 },
  Cr: { z: 24, avg: 51.9961, mono: 51.940504714, iso: 52 },
  Mn: { z: 25, avg: 54.938043, mono: 54.93804304, iso: 55 },
  Fe: { z: 26, avg: 55.845, mono: 55.934935537, iso: 56 },
  Co: { z: 27, avg: 58.933194, mono: 58.933193524, iso: 59 },
  Ni: { z: 28, avg: 58.6934, mono: 57.93534165, iso: 58 },
  Cu: { z: 29, avg: 63.546, mono: 62.929597119, iso: 63 },
  Zn: { z: 30, avg: 65.38, mono: 63.929141776, iso: 64 },
  Ga: { z: 31, avg: 69.723, mono: 68.925573528, iso: 69 },
  Ge: { z: 32, avg: 72.63, mono: 73.92117776, iso: 74 },
  As: { z: 33, avg: 74.921595, mono: 74.921594562, iso: 75 },
  Se: { z: 34, avg: 78.971, mono: 79.916521761, iso: 80 },
  Br: { z: 35, avg: 79.904, mono: 78.918337574, iso: 79 },
  Kr: { z: 36, avg: 83.798, mono: 83.911497727, iso: 84 },
  Rb: { z: 37, avg: 85.4678, mono: 84.911789736, iso: 85 },
  Sr: { z: 38, avg: 87.62, mono: 87.905612253, iso: 88 },
  Y: { z: 39, avg: 88.905838, mono: 88.905838156, iso: 89 },
  Zr: { z: 40, avg: 91.222, mono: 89.904698755, iso: 90 },
  Nb: { z: 41, avg: 92.90637, mono: 92.90637317, iso: 93 },
  Mo: { z: 42, avg: 95.95, mono: 97.905403609, iso: 98 },
  Tc: { z: 43, avg: 97.907211, mono: 97.907211206, iso: 98 },
  Ru: { z: 44, avg: 101.07, mono: 101.904340312, iso: 102 },
  Rh: { z: 45, avg: 102.90549, mono: 102.905494081, iso: 103 },
  Pd: { z: 46, avg: 106.42, mono: 105.903480287, iso: 106 },
  Ag: { z: 47, avg: 107.8682, mono: 106.905091509, iso: 107 },
  Cd: { z: 48, avg: 112.414, mono: 113.903364998, iso: 114 },
  In: { z: 49, avg: 114.818, mono: 114.903878772, iso: 115 },
  Sn: { z: 50, avg: 118.71, mono: 119.902202557, iso: 120 },
  Sb: { z: 51, avg: 121.76, mono: 120.903811353, iso: 121 },
  Te: { z: 52, avg: 127.6, mono: 129.906222745, iso: 130 },
  I: { z: 53, avg: 126.90447, mono: 126.904472592, iso: 127 },
  Xe: { z: 54, avg: 131.293, mono: 131.904155083, iso: 132 },
  Cs: { z: 55, avg: 132.905452, mono: 132.905451958, iso: 133 },
  Ba: { z: 56, avg: 137.327, mono: 137.905247059, iso: 138 },
  La: { z: 57, avg: 138.90547, mono: 138.906362927, iso: 139 },
  Ce: { z: 58, avg: 140.116, mono: 139.905448433, iso: 140 },
  Pr: { z: 59, avg: 140.90766, mono: 140.907659604, iso: 141 },
  Nd: { z: 60, avg: 144.242, mono: 141.907728824, iso: 142 },
  Pm: { z: 61, avg: 144.912756, mono: 144.912755748, iso: 145 },
  Sm: { z: 62, avg: 150.36, mono: 151.919738646, iso: 152 },
  Eu: { z: 63, avg: 151.964, mono: 152.921236789, iso: 153 },
  Gd: { z: 64, avg: 157.249, mono: 157.9241112, iso: 158 },
  Tb: { z: 65, avg: 158.925354, mono: 158.925353707, iso: 159 },
  Dy: { z: 66, avg: 162.5, mono: 163.929180819, iso: 164 },
  Ho: { z: 67, avg: 164.930329, mono: 164.930329116, iso: 165 },
  Er: { z: 68, avg: 167.259, mono: 165.930301067, iso: 166 },
  Tm: { z: 69, avg: 168.934219, mono: 168.934218956, iso: 169 },
  Yb: { z: 70, avg: 173.045, mono: 173.938867545, iso: 174 },
  Lu: { z: 71, avg: 174.96669, mono: 174.940777211, iso: 175 },
  Hf: { z: 72, avg: 178.486, mono: 179.946559537, iso: 180 },
  Ta: { z: 73, avg: 180.94788, mono: 180.947998528, iso: 181 },
  W: { z: 74, avg: 183.84, mono: 183.95093318, iso: 184 },
  Re: { z: 75, avg: 186.207, mono: 186.955752217, iso: 187 },
  Os: { z: 76, avg: 190.23, mono: 191.961478765, iso: 192 },
  Ir: { z: 77, avg: 192.217, mono: 192.962923753, iso: 193 },
  Pt: { z: 78, avg: 195.084, mono: 194.964794325, iso: 195 },
  Au: { z: 79, avg: 196.96657, mono: 196.966570103, iso: 197 },
  Hg: { z: 80, avg: 200.592, mono: 201.970643604, iso: 202 },
  Tl: { z: 81, avg: 204.38, mono: 204.974427318, iso: 205 },
  Pb: { z: 82, avg: 207.217, mono: 207.976652005, iso: 208 },
  Bi: { z: 83, avg: 208.9804, mono: 208.980398599, iso: 209 },
  Po: { z: 84, avg: 208.98243, mono: 208.982430361, iso: 209 },
  At: { z: 85, avg: 209.987147, mono: 209.987147423, iso: 210 },
  Rn: { z: 86, avg: 222.017576, mono: 222.017576017, iso: 222 },
  Fr: { z: 87, avg: 223.019734, mono: 223.019734241, iso: 223 },
  Ra: { z: 88, avg: 226.025408, mono: 226.025408186, iso: 226 },
  Ac: { z: 89, avg: 227.027751, mono: 227.027750594, iso: 227 },
  Th: { z: 90, avg: 232.0377, mono: 232.038053606, iso: 232 },
  Pa: { z: 91, avg: 231.03588, mono: 231.0358825, iso: 231 },
  U: { z: 92, avg: 238.02891, mono: 238.050786936, iso: 238 },
  Np: { z: 93, avg: 237.048172, mono: 237.04817164, iso: 237 },
  Pu: { z: 94, avg: 244.064204, mono: 244.064204401, iso: 244 },
  Am: { z: 95, avg: 243.06138, mono: 243.061379889, iso: 243 },
  Cm: { z: 96, avg: 247.070353, mono: 247.070352678, iso: 247 },
  Bk: { z: 97, avg: 247.070306, mono: 247.070305889, iso: 247 },
  Cf: { z: 98, avg: 251.079587, mono: 251.079587171, iso: 251 },
  Es: { z: 99, avg: 252.082979, mono: 252.082979173, iso: 252 },
  Fm: { z: 100, avg: 257.095105, mono: 257.095105419, iso: 257 },
  Md: { z: 101, avg: 258.098434, mono: 258.098433634, iso: 258 },
  No: { z: 102, avg: 259.100998, mono: 259.100998364, iso: 259 },
  Lr: { z: 103, avg: 262.109615, mono: 262.109615, iso: 262 },
  D: { z: 1, avg: 2.014101778, mono: 2.014101778, iso: 2 },
  T: { z: 1, avg: 3.016049281, mono: 3.016049281, iso: 3 }
};
var ELECTRON_MASS = 548579909e-12;
var FARADAY = 96485.33212;

// src/chem/formula.ts
var FormulaError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "FormulaError";
  }
};
var ABBREVIATIONS = {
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
  DIPEA: "C8H19N"
};
var ABBREVIATION_KEYS = Object.keys(ABBREVIATIONS).sort((a, b) => b.length - a.length);
var PREFIXED_ALKYLS = ["tBu", "iPr", "iBu"];
var OPENERS = { "(": ")", "[": "]", "{": "}" };
var CLOSERS = /* @__PURE__ */ new Set([")", "]", "}"]);
var SEPARATORS = /* @__PURE__ */ new Set([".", "*"]);
var SUBSCRIPTS = {
  "\u2080": "0",
  "\u2081": "1",
  "\u2082": "2",
  "\u2083": "3",
  "\u2084": "4",
  "\u2085": "5",
  "\u2086": "6",
  "\u2087": "7",
  "\u2088": "8",
  "\u2089": "9"
};
var SUPERSCRIPTS = {
  "\u2070": "0",
  "\xB9": "1",
  "\xB2": "2",
  "\xB3": "3",
  "\u2074": "4",
  "\u2075": "5",
  "\u2076": "6",
  "\u2077": "7",
  "\u2078": "8",
  "\u2079": "9",
  "\u207A": "+",
  "\u207B": "-"
};
function normalize(input) {
  let s = input.trim();
  s = s.replace(/[\u2212\u2013\u2014]/g, "-");
  s = s.replace(/[·•∙⋅]/g, ".");
  s = s.replace(/[₀-₉]/g, (c) => SUBSCRIPTS[c]);
  s = s.replace(/\s+/g, "");
  return s;
}
function splitCharge(s) {
  let m = s.match(/([⁰¹²³⁴⁵⁶⁷⁸⁹]*)([⁺⁻]+)$/);
  if (m) {
    const digits = m[1].replace(/./g, (c) => SUPERSCRIPTS[c]);
    const signs = m[2];
    return { body: s.slice(0, -m[0].length), charge: chargeValue(digits, signs.replace(/./g, (c) => SUPERSCRIPTS[c])) };
  }
  m = s.match(/\^(\d*)([+-]+)$/) || s.match(/\^([+-])(\d+)$/);
  if (m) {
    const [digits, signs] = /\d/.test(m[1]) ? [m[1], m[2]] : [m[2], m[1]];
    return { body: s.slice(0, -m[0].length), charge: chargeValue(digits, signs) };
  }
  m = s.match(/([\])}])(\d*)([+-]+)$/);
  if (m) {
    return { body: s.slice(0, -(m[0].length - 1)), charge: chargeValue(m[2], m[3]) };
  }
  m = s.match(/([+-])(\d+)$/);
  if (m) return { body: s.slice(0, -m[0].length), charge: chargeValue(m[2], m[1]) };
  m = s.match(/([+-]+)$/);
  if (m) return { body: s.slice(0, -m[0].length), charge: chargeValue("", m[1]) };
  return { body: s, charge: 0 };
}
function chargeValue(digits, signs) {
  const sign = signs[0] === "-" ? -1 : 1;
  if (signs.length > 1) {
    if (digits) throw new FormulaError(`unclear charge "${digits}${signs}"`);
    if (!/^(\++|-+)$/.test(signs)) throw new FormulaError(`unclear charge "${signs}"`);
    return sign * signs.length;
  }
  return sign * (digits ? parseInt(digits, 10) : 1);
}
var abbreviationCache = /* @__PURE__ */ new Map();
function abbreviationCounts(key) {
  let counts = abbreviationCache.get(key);
  if (!counts) {
    counts = parseFormula(ABBREVIATIONS[key]).counts;
    abbreviationCache.set(key, counts);
  }
  return counts;
}
function addInto(target, source, factor) {
  for (const [el, n] of Object.entries(source)) {
    target[el] = (target[el] ?? 0) + n * factor;
  }
}
var Scanner = class {
  constructor(s) {
    this.pos = 0;
    this.s = s;
  }
  fail(message) {
    const where = this.pos < this.s.length ? ` at "${this.s.slice(this.pos, this.pos + 6)}"` : "";
    throw new FormulaError(message + where);
  }
  readInt() {
    const m = /^\d+/.exec(this.s.slice(this.pos));
    if (!m) return void 0;
    this.pos += m[0].length;
    return parseInt(m[0], 10);
  }
  /** Leading multiplier of a formula or solvate part: "2", "0.5", "1.5". */
  readMultiplier() {
    const m = /^(\d+(?:\.\d+)?|\.\d+)(?=[A-Za-z([{])/.exec(this.s.slice(this.pos));
    if (!m) return void 0;
    this.pos += m[0].length;
    return parseFloat(m[0]);
  }
  /** formula := [mult] sequence { ("." | "*") [mult] sequence } */
  parseTop() {
    const total = {};
    for (; ; ) {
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
  parseSequence(depth) {
    const counts = {};
    while (this.pos < this.s.length) {
      const ch = this.s[this.pos];
      if (ch in OPENERS) {
        this.pos++;
        const inner = this.parseSequence(depth + 1);
        if (this.s[this.pos] !== OPENERS[ch]) this.fail(`missing "${OPENERS[ch]}"`);
        this.pos++;
        const n2 = this.readInt() ?? 1;
        if (n2 === 0) this.fail("count of 0");
        addInto(counts, inner, n2);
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
  readUnit() {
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
      const one2 = two[0];
      const prefersAlkyl = ELEMENTS[one2] && one2 !== "D" && one2 !== "T" && PREFIXED_ALKYLS.some((a) => rest.startsWith(a, 1));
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
};
function parseFormula(input) {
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
function tryParseFormula(input) {
  try {
    return parseFormula(input);
  } catch {
    return void 0;
  }
}
function molarMass(counts) {
  let m = 0;
  for (const [el, n] of Object.entries(counts)) m += ELEMENTS[el].avg * n;
  return m;
}
function monoisotopicMass(counts) {
  let m = 0;
  for (const [el, n] of Object.entries(counts)) m += ELEMENTS[el].mono * n;
  return m;
}
function hillOrder(counts) {
  const els = Object.keys(counts).filter((el) => counts[el] !== 0);
  const hasC = els.includes("C");
  return els.sort((a, b) => {
    if (hasC) {
      const rank = (e) => e === "C" ? 0 : e === "H" ? 1 : 2;
      const d = rank(a) - rank(b);
      if (d !== 0) return d;
    }
    return a < b ? -1 : a > b ? 1 : 0;
  });
}
function formatCount(n) {
  if (n === 1) return "";
  if (Number.isInteger(n)) return String(n);
  return String(Math.round(n * 100) / 100);
}
function hillFormula(counts) {
  return hillOrder(counts).map((el) => el + formatCount(counts[el])).join("");
}
function chargeLabel(charge) {
  if (charge === 0) return "";
  const sign = charge > 0 ? "+" : "-";
  return Math.abs(charge) === 1 ? sign : `${Math.abs(charge)}${sign}`;
}
function composition(counts) {
  const total = molarMass(counts);
  return hillOrder(counts).map((el) => ({ element: el, percent: 100 * ELEMENTS[el].avg * counts[el] / total }));
}
function formulaPieces(formula) {
  const pieces = [];
  let body = formula;
  let charge = "";
  try {
    const split = splitCharge(normalize(formula));
    if (split.charge !== 0) {
      body = split.body;
      charge = chargeLabel(split.charge);
    }
  } catch {
  }
  const re = /(\d+(?:\.\d+)?)|([^\d]+)/g;
  let m;
  let prev = "";
  while (m = re.exec(body)) {
    if (m[1]) {
      const isMultiplier = prev === "" || /[.·*]$/.test(prev);
      pieces.push({ text: m[1], kind: isMultiplier ? "text" : "sub" });
      prev = m[1];
    } else {
      const text = m[2].replace(/\./g, "\xB7");
      pieces.push({ text, kind: "text" });
      prev = m[2];
    }
  }
  if (charge) pieces.push({ text: charge, kind: "sup" });
  return pieces;
}

// src/chem/units.ts
var MICRO = "(?:\xB5|\u03BC|u|mc)";
var UNIT_TABLE = [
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
  ["e[-\u2212]?", { kind: "electrons", factor: 1 }],
  ["electrons?", { kind: "electrons", factor: 1 }],
  ["cm2", { kind: "area", factor: 1 }],
  ["cm\\^2", { kind: "area", factor: 1 }],
  ["cm\xB2", { kind: "area", factor: 1 }],
  ["mm2", { kind: "area", factor: 0.01 }],
  ["mm\xB2", { kind: "area", factor: 0.01 }],
  ["V", { kind: "potential", factor: 1 }],
  ["mV", { kind: "potential", factor: 1e-3 }]
];
var UNIT_PATTERNS = UNIT_TABLE.map(([pattern, def]) => ({
  re: new RegExp(`^(?:${pattern})(?![A-Za-z0-9\xB5\u03BC\xB2^/])`),
  def
}));
var NUMBER_RE = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*/;
function parseQuantity(text, allowed) {
  const t = text.trim().replace(/[\u2212]/g, "-");
  const num = NUMBER_RE.exec(t);
  if (!num) return void 0;
  const value = parseFloat(num[1]);
  if (!Number.isFinite(value)) return void 0;
  const after = t.slice(num[0].length);
  let best;
  for (const { re, def } of UNIT_PATTERNS) {
    if (allowed && !allowed.includes(def.kind)) continue;
    const m = re.exec(after);
    if (m && (!best || m[0].length > best.len)) best = { len: m[0].length, def };
  }
  if (!best) return void 0;
  return { value: value * best.def.factor, kind: best.def.kind, rest: after.slice(best.len).trim() };
}
function parseElectrons(text) {
  const t = text.trim();
  const m = /^n\s*=\s*(\d+(?:\.\d+)?)$/.exec(t);
  if (m) return parseFloat(m[1]);
  const q = parseQuantity(t, ["electrons"]);
  return q && !q.rest ? q.value : void 0;
}
function sig(value, sigFigs = 3) {
  if (!Number.isFinite(value)) return "\u2014";
  if (value === 0) return "0";
  const digits = Math.floor(Math.log10(Math.abs(value)));
  const decimals = Math.max(0, sigFigs - 1 - digits);
  if (decimals > 8) return value.toExponential(sigFigs - 1);
  const rounded = Number(value.toFixed(decimals));
  return rounded.toFixed(decimals);
}
function halfUp(value, decimals) {
  const f = 10 ** decimals;
  return (Math.round(value * f + Math.sign(value) * 1e-6) / f).toFixed(decimals);
}
function formatMolarMass(mw) {
  return halfUp(mw, 2);
}
function formatMass(grams) {
  const mg = grams * 1e3;
  if (mg >= 1e3) return `${sig(grams)} g`;
  if (mg >= 1) return `${sig(mg)} mg`;
  return `${sig(mg * 1e3)} \xB5g`;
}
function formatVolume(liters) {
  const mL = liters * 1e3;
  if (mL >= 1e3) return `${sig(liters)} L`;
  if (mL >= 1) return `${sig(mL)} mL`;
  return `${sig(mL * 1e3)} \xB5L`;
}
function formatAmount(mol) {
  const mmol = mol * 1e3;
  if (mmol >= 1e3) return `${sig(mol)} mol`;
  if (mmol >= 0.1) return `${sig(mmol)} mmol`;
  return `${sig(mmol * 1e3)} \xB5mol`;
}
function formatMmol(mol) {
  return sig(mol * 1e3);
}
function formatEquiv(equiv) {
  if (!Number.isFinite(equiv)) return "\u2014";
  if (equiv >= 100) return equiv.toFixed(0);
  if (equiv >= 0.1) return equiv.toFixed(2);
  return sig(equiv, 2);
}
function formatCharge(coulomb) {
  if (Math.abs(coulomb) >= 1) return `${sig(coulomb)} C`;
  return `${sig(coulomb * 1e3)} mC`;
}

// src/notes/template.ts
var YAML_RESERVED = /^(true|false|yes|no|on|off|null|~|y|n)$/i;
function yamlScalar(value) {
  if (value === "") return "";
  const safe = /^[A-Za-z0-9_][A-Za-z0-9 _.,()'+\-\/]*$/.test(value) && !YAML_RESERVED.test(value) && !/\s$/.test(value);
  return safe ? value : JSON.stringify(value);
}
function renderTemplate(template, vars) {
  const fill = (text, yaml) => text.replace(/\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g, (whole, name) => {
    const v = vars[name];
    if (v === void 0) return whole;
    return yaml ? yamlScalar(v) : v;
  });
  const fm = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/.exec(template);
  if (!fm) return fill(template, false);
  const head = fillFrontmatter(fm[1], vars, fill);
  return `---
${head}
---${fm[2]}` + fill(template.slice(fm[0].length), false);
}
function fillFrontmatter(head, vars, fill) {
  return head.split(/\r?\n/).map((line) => {
    const m = /^(\s*(?:-\s+|[A-Za-z0-9_ -]+:\s*))(.*)$/.exec(line);
    if (!m || !m[2].includes("{{")) return line;
    const value = m[2];
    if (/^\{\{\s*[A-Za-z_][A-Za-z0-9_]*\s*\}\}$/.test(value.trim())) return (m[1] + fill(value.trim(), true)).trimEnd();
    const raw = fill(value, false);
    if (raw === value) return line;
    return (m[1] + yamlScalar(raw.replace(/^"(.*)"$/, "$1"))).trimEnd();
  }).join("\n");
}
function safeFileName(name, maxLength = 80) {
  let s = name.replace(/[\\/:]/g, "-").replace(/[*?"<>|#^[\]]/g, "").replace(/\s+/g, " ").trim();
  if (s.length > maxLength) s = s.slice(0, maxLength).replace(/\s+\S*$/, "").trim() || s.slice(0, maxLength);
  s = s.replace(/[. ]+$/, "");
  return s || "Untitled";
}
function nextId(existing, prefix, digits) {
  const re = new RegExp(`^${escapeRegExp(prefix)}-(\\d+)\\b`);
  let max = 0;
  for (const id of existing) {
    const m = re.exec(id.trim());
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `${prefix}-${String(max + 1).padStart(digits, "0")}`;
}
function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function pad2(n) {
  return String(n).padStart(2, "0");
}
function isoDate(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function clockTime(d) {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function cleanDoi(input) {
  const m = /(10\.\d{4,9}\/\S+)/.exec(input.trim());
  if (!m) return void 0;
  return m[1].replace(/[.,;)\]]+$/, "");
}
function stripTags(s) {
  return s.replace(/<jats:title>[\s\S]*?<\/jats:title>/g, "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
}
function initials(given) {
  return given.split(/[\s]+/).filter(Boolean).map(
    (part) => part.split("-").map((p) => p ? p[0].toUpperCase() + "." : "").join("-")
  ).join(" ");
}
function crossrefVars(work) {
  const authors = (work.author ?? []).map((a) => ({
    family: a.family ?? a.name ?? "",
    given: a.given ?? ""
  }));
  const yearOf = (d) => d?.["date-parts"]?.[0]?.[0];
  const year = String(
    yearOf(work["published-print"]) ?? yearOf(work["journal-issue"]?.["published-print"]) ?? yearOf(work.issued) ?? yearOf(work.published) ?? ""
  );
  const title = stripTags(work.title?.[0] ?? "");
  const journal = stripTags(work["container-title"]?.[0] ?? "");
  const journalShort = stripTags(work["short-container-title"]?.[0] ?? journal);
  const pages = work.page ?? work["article-number"] ?? "";
  const acsAuthors = authors.map((a) => a.given ? `${a.family}, ${initials(a.given)}` : a.family).join("; ");
  const parts = [`${acsAuthors}${acsAuthors ? " " : ""}${title}.`, journalShort && `*${journalShort}*`];
  let citation = parts.filter(Boolean).join(" ");
  if (year) citation += ` **${year}**`;
  if (work.volume) citation += `, *${work.volume}*`;
  if (work.issue) citation += ` (${work.issue})`;
  if (pages) citation += `, ${pages}`;
  citation += ".";
  if (work.DOI) citation += ` https://doi.org/${work.DOI}`;
  return {
    doi: work.DOI ?? "",
    title,
    authors: authors.map((a) => [a.given, a.family].filter(Boolean).join(" ")).join(", "),
    first_author: authors[0]?.family ?? "",
    journal,
    journal_short: journalShort,
    year,
    volume: work.volume ?? "",
    issue: work.issue ?? "",
    pages,
    url: work.DOI ? `https://doi.org/${work.DOI}` : work.URL ?? "",
    citation,
    abstract: work.abstract ? stripTags(work.abstract) : ""
  };
}
function paperFileName(vars) {
  const words = (vars.title ?? "").split(/\s+/).slice(0, 8).join(" ");
  return safeFileName([vars.first_author, vars.year, words].filter(Boolean).join(" "));
}

// src/settings.ts
var import_obsidian = require("obsidian");
var DEFAULT_SETTINGS = {
  author: "",
  idPrefix: "EX",
  idDigits: 3,
  experimentsFolder: "Experiments",
  projectsFolder: "Projects",
  compoundsFolder: "Compounds",
  literatureFolder: "Literature",
  templatesFolder: "Templates",
  dataFolder: "Data",
  folderPerProject: false
};
var ChemNotebookSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    const s = this.plugin.settings;
    const save = () => this.plugin.saveSettings();
    new import_obsidian.Setting(containerEl).setName("Experiments").setHeading();
    new import_obsidian.Setting(containerEl).setName("Your name or initials").setDesc("Written into the author property of new notes.").addText((t) => t.setPlaceholder("e.g. A. Chemist").setValue(s.author).onChange(async (v) => {
      s.author = v.trim();
      await save();
    }));
    new import_obsidian.Setting(containerEl).setName("Experiment ID prefix").setDesc("IDs are PREFIX-001, PREFIX-002, \u2026 Your initials work well (e.g. AC gives AC-001). Changing it starts a new series.").addText((t) => t.setValue(s.idPrefix).onChange(async (v) => {
      s.idPrefix = v.trim().replace(/[^A-Za-z0-9.]/g, "") || "EX";
      await save();
    }));
    new import_obsidian.Setting(containerEl).setName("Digits in the number").addDropdown((d) => d.addOptions({ "3": "3 (001)", "4": "4 (0001)" }).setValue(String(s.idDigits)).onChange(async (v) => {
      s.idDigits = parseInt(v, 10);
      await save();
    }));
    new import_obsidian.Setting(containerEl).setName("Subfolder per project").setDesc("Put new experiments in Experiments/<project>/ instead of one folder.").addToggle((t) => t.setValue(s.folderPerProject).onChange(async (v) => {
      s.folderPerProject = v;
      await save();
    }));
    new import_obsidian.Setting(containerEl).setName("Folders").setHeading();
    const folder = (name, key) => new import_obsidian.Setting(containerEl).setName(name).addText(
      (t) => t.setValue(String(s[key])).onChange(async (v) => {
        s[key] = v.trim().replace(/^\/+|\/+$/g, "") || String(DEFAULT_SETTINGS[key]);
        await save();
      })
    );
    folder("Experiments", "experimentsFolder");
    folder("Projects", "projectsFolder");
    folder("Compounds", "compoundsFolder");
    folder("Literature", "literatureFolder");
    folder("Templates", "templatesFolder");
    folder("Instrument data", "dataFolder");
  }
};

// src/ui/modals.ts
var import_obsidian3 = require("obsidian");

// src/ui/dom.ts
var import_obsidian2 = require("obsidian");
function appendFormula(parent, formula) {
  const span = parent.createSpan({ cls: "chem-nb-formula" });
  for (const piece of formulaPieces(formula)) {
    if (piece.kind === "sub") span.createEl("sub", { text: piece.text });
    else if (piece.kind === "sup") span.createEl("sup", { text: piece.text });
    else span.appendText(piece.text);
  }
  return span;
}
function copyButton(parent, label, text) {
  const btn = parent.createEl("button", { cls: "chem-nb-copy", text: label });
  btn.addEventListener("click", async (evt) => {
    evt.preventDefault();
    evt.stopPropagation();
    try {
      await navigator.clipboard.writeText(text());
      new import_obsidian2.Notice("Copied");
    } catch {
      new import_obsidian2.Notice("Could not copy to the clipboard");
    }
  });
  return btn;
}
function errorBox(parent, messages) {
  if (messages.length === 0) return;
  const box = parent.createDiv({ cls: "chem-nb-errors" });
  for (const m of messages) richText(box.createDiv(), m);
}
function blockRoot(el, kind) {
  return el.createDiv({ cls: ["chem-nb-block", `chem-nb-${kind}`] });
}
function richText(parent, text) {
  const parts = text.split(/(`[^`]+`)/);
  for (const p of parts) {
    if (p.startsWith("`") && p.endsWith("`") && p.length > 1) parent.createEl("code", { text: p.slice(1, -1) });
    else if (p) parent.appendText(p);
  }
}

// src/ui/modals.ts
function submitOnEnter(modal, fn) {
  modal.contentEl.addEventListener("keydown", (evt) => {
    if (evt.key === "Enter" && !evt.isComposing && evt.target.tagName === "INPUT") {
      evt.preventDefault();
      fn();
    }
  });
}
var NewExperimentModal = class extends import_obsidian3.Modal {
  constructor(app, projects, templates, previewId, onSubmit, defaults = {}) {
    super(app);
    this.projects = projects;
    this.templates = templates;
    this.previewId = previewId;
    this.onSubmit = onSubmit;
    this.input = { title: "", project: defaults.project ?? "", template: defaults.template ?? templates[0] ?? "" };
  }
  onOpen() {
    const { contentEl } = this;
    this.setTitle(`New experiment ${this.previewId()}`);
    new import_obsidian3.Setting(contentEl).setName("Title").addText((t) => {
      t.setPlaceholder("e.g. Synthesis of [Cp*Ir(bpy)Cl]Cl").onChange((v) => this.input.title = v);
      window.setTimeout(() => t.inputEl.focus(), 0);
    });
    new import_obsidian3.Setting(contentEl).setName("Project").addDropdown((d) => {
      d.addOption("", "\u2014 none \u2014");
      for (const p of this.projects) d.addOption(p, p);
      d.setValue(this.input.project).onChange((v) => this.input.project = v);
    });
    new import_obsidian3.Setting(contentEl).setName("Template").setDesc("Add your own: a note in the Templates folder whose name starts with \u201CExperiment\u201D.").addDropdown((d) => {
      for (const t of this.templates) d.addOption(t, t.replace(/^Experiment\s*[-–—:]\s*/, ""));
      d.setValue(this.input.template).onChange((v) => this.input.template = v);
    });
    new import_obsidian3.Setting(contentEl).addButton((b) => b.setButtonText("Create").setCta().onClick(() => this.submit()));
    submitOnEnter(this, () => this.submit());
  }
  async submit() {
    if (!this.input.title.trim()) {
      new import_obsidian3.Notice("Give the experiment a title");
      return;
    }
    this.close();
    await this.onSubmit({ ...this.input, title: this.input.title.trim() });
  }
  onClose() {
    this.contentEl.empty();
  }
};
var FieldsModal = class extends import_obsidian3.Modal {
  constructor(app, heading, fields, action, onSubmit) {
    super(app);
    this.heading = heading;
    this.fields = fields;
    this.action = action;
    this.onSubmit = onSubmit;
    this.values = {};
  }
  onOpen() {
    this.setTitle(this.heading);
    let first = true;
    for (const f of this.fields) {
      this.values[f.key] = "";
      const setting = new import_obsidian3.Setting(this.contentEl).setName(f.name);
      if (f.desc) setting.setDesc(f.desc);
      const note = this.contentEl.createDiv({ cls: "chem-nb-modal-note" });
      setting.addText((t) => {
        t.setPlaceholder(f.placeholder ?? "").onChange((v) => {
          this.values[f.key] = v;
          if (f.onInput) {
            note.empty();
            f.onInput(v, note);
          }
        });
        if (first) window.setTimeout(() => t.inputEl.focus(), 0);
        first = false;
      });
    }
    new import_obsidian3.Setting(this.contentEl).addButton((b) => b.setButtonText(this.action).setCta().onClick(() => this.submit()));
    submitOnEnter(this, () => this.submit());
  }
  async submit() {
    for (const f of this.fields) {
      if (f.required && !this.values[f.key]?.trim()) {
        new import_obsidian3.Notice(`${f.name} is needed`);
        return;
      }
    }
    this.close();
    const trimmed = {};
    for (const [k, v] of Object.entries(this.values)) trimmed[k] = v.trim();
    await this.onSubmit(trimmed);
  }
  onClose() {
    this.contentEl.empty();
  }
};
function formulaPreview(value, note) {
  if (!value.trim()) return;
  const parsed = tryParseFormula(value);
  if (!parsed) {
    note.setText("Not a formula yet");
    return;
  }
  appendFormula(note, hillFormula(parsed.counts) + chargeLabel(parsed.charge));
  note.appendText(` \xB7 ${formatMolarMass(molarMass(parsed.counts))} g/mol`);
}
var MolarMassModal = class extends import_obsidian3.Modal {
  constructor(app, editor) {
    super(app);
    this.editor = editor;
    this.value = "";
  }
  onOpen() {
    this.setTitle("Molar mass");
    const out = this.contentEl.createDiv({ cls: "chem-nb-calc" });
    new import_obsidian3.Setting(this.contentEl).setName("Formula").setDesc("Abbreviations work: [Cp*IrCl2]2, Pd(PPh3)4, [nBu4N][PF6], CuSO4\xB75H2O.").addText((t) => {
      t.setPlaceholder("C10H8N2").onChange((v) => {
        this.value = v;
        this.show(out);
      });
      window.setTimeout(() => t.inputEl.focus(), 0);
    });
    this.contentEl.appendChild(out);
    const buttons = new import_obsidian3.Setting(this.contentEl);
    if (this.editor) {
      buttons.addButton(
        (b) => b.setButtonText("Insert molar mass").onClick(() => this.insert((f, mw) => `${f} (${mw} g/mol)`))
      );
      buttons.addButton(
        (b) => b.setButtonText("Insert formula block").setCta().onClick(() => this.insert((_f, _mw, raw) => "```formula\n" + raw + "\n```\n"))
      );
    }
  }
  show(out) {
    out.empty();
    const parsed = tryParseFormula(this.value);
    if (!this.value.trim()) return;
    if (!parsed) {
      out.setText("Not a formula yet");
      return;
    }
    const head = out.createDiv({ cls: "chem-nb-formula-head" });
    appendFormula(head, hillFormula(parsed.counts) + chargeLabel(parsed.charge));
    out.createDiv({ text: `${formatMolarMass(molarMass(parsed.counts))} g/mol \xB7 exact mass ${monoisotopicMass(parsed.counts).toFixed(4)}` });
    out.createDiv({
      cls: "chem-nb-muted",
      text: composition(parsed.counts).map((c) => `${c.element} ${c.percent.toFixed(2)}%`).join(", ")
    });
  }
  insert(make) {
    const parsed = tryParseFormula(this.value);
    if (!parsed || !this.editor) {
      new import_obsidian3.Notice("Type a formula first");
      return;
    }
    this.editor.replaceSelection(make(hillFormula(parsed.counts), formatMolarMass(molarMass(parsed.counts)), this.value.trim()));
    this.close();
  }
  onClose() {
    this.contentEl.empty();
  }
};
var ChoiceModal = class extends import_obsidian3.SuggestModal {
  constructor(app, choices, placeholder, onChoose) {
    super(app);
    this.choices = choices;
    this.onChoose = onChoose;
    this.setPlaceholder(placeholder);
  }
  getSuggestions(query) {
    const q = query.toLowerCase();
    return this.choices.filter((c) => c.toLowerCase().includes(q));
  }
  renderSuggestion(value, el) {
    el.setText(value);
  }
  onChooseSuggestion(item) {
    this.onChoose(item);
  }
};

// src/chem/hrms.ts
function parseIon(input) {
  let s = input.trim().replace(/[\u2212\u2013]/g, "-").replace(/\s+/g, "").replace(/[⁺]/g, "+").replace(/[⁻]/g, "-").replace(/[•·˙∙]/g, "");
  let inner;
  let charge;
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
  const terms = [];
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
  const label = "[" + (multiplier > 1 ? multiplier : "") + "M" + terms.map((t) => (t.sign > 0 ? "+" : "-") + (t.coef > 1 ? t.coef : "") + t.text).join("") + "]" + chargeLabel(charge);
  return { multiplier, terms, charge, label };
}
function computeHrms(formula, ion, found) {
  const parsed = parseFormula(formula);
  let spec;
  if (ion && ion.trim()) {
    spec = parseIon(ion);
  } else {
    if (parsed.charge === 0) throw new FormulaError(`add "ion:", e.g. ion: [M+H]+`);
    spec = { multiplier: 1, terms: [], charge: parsed.charge, label: "[M]" + chargeLabel(parsed.charge) };
  }
  const counts = {};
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
  const result = { ion: spec, ionFormula: hillFormula(counts), ionCounts: counts, mz };
  if (found !== void 0 && found.trim() !== "") {
    const f = parseFloat(found);
    if (!Number.isFinite(f)) throw new FormulaError(`"found" must be a number`);
    result.found = f;
    result.foundText = found.trim();
    result.ppm = (f - mz) / mz * 1e6;
    result.deltaMilli = (f - mz) * 1e3;
  }
  return result;
}
function hrmsSentence(r, method = "ESI") {
  const calcd = r.mz.toFixed(4);
  const head = `HRMS (${method}) m/z: ${r.ion.label} calcd for ${r.ionFormula}${chargeLabel(r.ion.charge)} ${calcd}`;
  return r.foundText ? `${head}; found ${r.foundText}.` : `${head}; found \u2014.`;
}

// src/ui/render-analysis.ts
function keyValues(source) {
  const out = {};
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.replace(/\s+#.*$/, "").trim();
    if (!line || line.startsWith("#")) continue;
    const m = /^([A-Za-z_][A-Za-z_ ]*?)\s*:\s*(.*)$/.exec(line);
    if (m && !/^[A-Z][a-z]?$/.test(m[1])) out[m[1].toLowerCase().replace(/\s+/g, "_")] = m[2].trim();
    else if (out._ === void 0) out._ = line;
  }
  return out;
}
function renderHrms(source, el) {
  const root = blockRoot(el, "hrms");
  const kv = keyValues(source);
  const formula = kv.formula ?? kv._;
  if (!formula) {
    errorBox(root, ["Add `formula: C25H19Cl2N3` (the neutral molecule M) and `ion: [M+H]+`."]);
    return;
  }
  try {
    const r = computeHrms(formula, kv.ion, kv.found);
    const method = kv.method ?? kv.source ?? "ESI";
    const grid = root.createDiv({ cls: "chem-nb-kv" });
    const row = (label, fill) => {
      grid.createDiv({ cls: "chem-nb-k", text: label });
      fill(grid.createDiv({ cls: "chem-nb-v" }));
    };
    row("Ion", (c) => {
      c.appendText(r.ion.label + " \xB7 ");
      appendFormula(c, r.ionFormula + chargeLabel(r.ion.charge));
    });
    row("Calcd m/z", (c) => c.createSpan({ cls: "chem-nb-strong", text: r.mz.toFixed(4) }));
    if (r.found !== void 0) {
      row("Found", (c) => c.appendText(r.foundText));
      row("Error", (c) => {
        const ppm = r.ppm;
        const span = c.createSpan({ text: `${ppm >= 0 ? "+" : ""}${ppm.toFixed(1)} ppm (${r.deltaMilli >= 0 ? "+" : ""}${r.deltaMilli.toFixed(1)} mDa)` });
        if (Math.abs(ppm) > 5) {
          span.addClass("chem-nb-flag");
          c.createSpan({ cls: "chem-nb-muted", text: "  \u26A0 more than 5 ppm" });
        }
      });
    }
    const sentence = hrmsSentence(r, method);
    const si = root.createDiv({ cls: "chem-nb-si" });
    si.createSpan({ text: sentence });
    copyButton(si, "Copy", () => sentence);
    if (r.ionCounts && Object.keys(r.ionCounts).some((el2) => ["Br", "Cl", "Ir", "Ru", "Pd", "Pt", "Mo", "W", "Sn", "Hg", "Os", "Ni", "Cu", "Zn", "Fe", "Se", "B"].includes(el2))) {
      root.createDiv({
        cls: "chem-nb-muted chem-nb-note",
        text: "Calcd uses the most abundant isotope of each element; with several Cl, Br or metals the tallest peak of the pattern can be a different isotopologue."
      });
    }
  } catch (e) {
    errorBox(root, [e.message]);
  }
}
function parseFound(text) {
  const found = {};
  const re = /([A-Z][a-z]?)\s*[,:=]?\s*(\d+(?:\.\d+)?)/g;
  let m;
  while (m = re.exec(text)) found[m[1]] = parseFloat(m[2]);
  return found;
}
var EA_ELEMENTS = ["C", "H", "N", "S"];
function renderFormula(source, el) {
  const root = blockRoot(el, "formula");
  const kv = keyValues(source);
  const text = kv.formula ?? kv._;
  if (!text) {
    errorBox(root, ["Write a formula on the first line, e.g. `C20H24Cl2IrN2\xB70.5CH2Cl2`, and optionally `found: C 42.10, H 4.31, N 4.85`."]);
    return;
  }
  try {
    const parsed = parseFormula(text);
    const hill = hillFormula(parsed.counts);
    const mw = molarMass(parsed.counts);
    const mono = monoisotopicMass(parsed.counts);
    const comp = composition(parsed.counts);
    const head = root.createDiv({ cls: "chem-nb-formula-head" });
    appendFormula(head, hill + chargeLabel(parsed.charge));
    if (kv.name) head.createSpan({ cls: "chem-nb-muted", text: `  ${kv.name}` });
    const grid = root.createDiv({ cls: "chem-nb-kv" });
    grid.createDiv({ cls: "chem-nb-k", text: "Molar mass" });
    grid.createDiv({ cls: "chem-nb-v chem-nb-strong", text: `${formatMolarMass(mw)} g/mol` });
    grid.createDiv({ cls: "chem-nb-k", text: "Exact mass" });
    grid.createDiv({ cls: "chem-nb-v", text: `${mono.toFixed(4)} (monoisotopic, neutral)` });
    grid.createDiv({ cls: "chem-nb-k", text: "Composition" });
    grid.createDiv({ cls: "chem-nb-v", text: comp.map((c) => `${c.element} ${halfUp(c.percent, 2)}%`).join(", ") });
    const ea = comp.filter((c) => EA_ELEMENTS.includes(c.element));
    if (ea.length > 0) {
      const calcd = `Anal. Calcd for ${hill}: ${ea.map((c) => `${c.element}, ${halfUp(c.percent, 2)}`).join("; ")}.`;
      let sentence = calcd;
      if (kv.found) {
        const found = parseFound(kv.found);
        const rows = ea.filter((c) => found[c.element] !== void 0);
        if (rows.length > 0) {
          sentence += ` Found: ${rows.map((c) => `${c.element}, ${found[c.element].toFixed(2)}`).join("; ")}.`;
          const table = root.createEl("table", { cls: "chem-nb-table chem-nb-ea" });
          const hr = table.createEl("thead").createEl("tr");
          for (const h of ["", "Calcd (%)", "Found (%)", "\u0394"]) hr.createEl("th", { text: h, cls: h ? "chem-nb-num" : "" });
          const tb = table.createEl("tbody");
          for (const c of rows) {
            const tr = tb.createEl("tr");
            tr.createEl("td", { text: c.element });
            tr.createEl("td", { cls: "chem-nb-num", text: halfUp(c.percent, 2) });
            tr.createEl("td", { cls: "chem-nb-num", text: found[c.element].toFixed(2) });
            const d = found[c.element] - c.percent;
            const cell = tr.createEl("td", { cls: "chem-nb-num", text: `${d >= 0 ? "+" : ""}${d.toFixed(2)}` });
            if (Math.abs(d) > 0.4) {
              cell.addClass("chem-nb-flag");
              cell.appendText(" \u26A0");
            }
          }
          if (rows.some((c) => Math.abs(found[c.element] - c.percent) > 0.4)) {
            root.createDiv({ cls: "chem-nb-muted chem-nb-note", text: "\u26A0 marks a difference above the usual \xB10.4% journal limit." });
          }
        }
      }
      const si = root.createDiv({ cls: "chem-nb-si" });
      si.createSpan({ text: sentence });
      copyButton(si, "Copy", () => sentence);
    }
  } catch (e) {
    errorBox(root, [`${text}: ${e.message}`]);
  }
}

// src/ui/render-cv.ts
var import_obsidian4 = require("obsidian");

// src/blocks/cv.ts
function parseCvOptions(source) {
  const opts = { traces: [], convention: "IUPAC", peaks: false, errors: [] };
  const defaults = {};
  let current;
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
        if (v === void 0) opts.errors.push(`fc: "${value}" should be a potential in V, e.g. fc: 0.452`);
        else opts.fc = v;
        break;
      }
      case "shift": {
        const v = parsePotential(value);
        if (v === void 0) opts.errors.push(`shift: "${value}" should be a potential in V`);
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
        const q = parseQuantity(value, ["area"]) ?? (/^[\d.]+$/.test(value) ? { value: parseFloat(value), kind: "area", rest: "" } : void 0);
        if (q && q.value > 0) opts.area = q.value;
        else opts.errors.push(`area: "${value}" should be in cm2`);
        break;
      }
      case "peaks": {
        const on = /^(true|yes|on|1)$/i.test(value);
        if (current) current.peaks = on;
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
function parsePotential(value) {
  const q = parseQuantity(value, ["potential"]);
  if (q) return q.value;
  if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(value.trim())) return parseFloat(value);
  return void 0;
}
function splitFields(line, delimiter) {
  if (delimiter === " ") return line.trim().split(/\s+/);
  return line.split(delimiter).map((f) => f.trim());
}
function toNumber(field, decimalComma) {
  if (field === void 0) return NaN;
  let f = field.trim();
  if (decimalComma) f = f.replace(",", ".");
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(f)) return NaN;
  return parseFloat(f);
}
function detectDelimiter(lines) {
  const numeric = lines.filter((l) => /\d/.test(l) && /^[\s\d.,;eE+\-]+$/.test(l));
  const sample = (numeric.length >= 2 ? numeric : lines.filter((l) => /\d/.test(l))).slice(-50);
  const score = (d) => {
    const counts = sample.map((l) => l.split(d).length - 1);
    const nonzero = counts.filter((c) => c > 0);
    if (nonzero.length < sample.length * 0.8) return 0;
    const mode = nonzero.sort((a, b) => a - b)[Math.floor(nonzero.length / 2)];
    return nonzero.filter((c) => c === mode).length;
  };
  let best = " ";
  let bestScore = 0;
  for (const d of ["	", ";", ","]) {
    const s = score(d);
    if (s > bestScore) {
      best = d;
      bestScore = s;
    }
  }
  return best;
}
function potentialFactor(text) {
  if (!text) return void 0;
  if (/(^|[^a-z])mV\b/.test(text)) return 1e-3;
  if (/(^|[\s/(\[])V\b/.test(text) || /^V$/.test(text.trim())) return 1;
  return void 0;
}
function currentFactor(text) {
  if (!text) return void 0;
  const t = text.trim();
  if (/(^|[^a-zA-Z])mA\b/.test(t)) return 1e-3;
  if (/(^|[^a-zA-Z])(µ|μ|u)A\b/.test(t)) return 1e-6;
  if (/(^|[^a-zA-Z])nA\b/.test(t)) return 1e-9;
  if (/(^|[\s/(\[])A\b/.test(t) || /^A$/.test(t)) return 1;
  return void 0;
}
function parseCvData(text, spec) {
  const warnings = [];
  const lines = text.split(/\r?\n/);
  const delimiter = detectDelimiter(lines);
  const rows = lines.map((l) => l.trim() ? splitFields(l.replace(/^\uFEFF/, ""), delimiter) : []);
  const decimalComma = delimiter !== "," && rows.some((r) => r.some((f) => /^[+-]?\d+,\d+([eE][+-]?\d+)?$/.test(f)));
  const isNumericRow = (r, cols) => cols.every((c) => Number.isFinite(toNumber(r[c], decimalComma)));
  const firstData = rows.findIndex((r) => r.filter((f) => Number.isFinite(toNumber(f, decimalComma))).length >= 2);
  if (firstData < 0) return { e: new Float64Array(), i: new Float64Array(), warnings: ["no numeric data found"] };
  const headerLines = rows.slice(Math.max(0, firstData - 6), firstData).reverse();
  const resolve = (want, fallback) => {
    if (want === void 0 || want === "") return { col: fallback };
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
  const numericCols = rows[firstData].map((f, idx) => Number.isFinite(toNumber(f, decimalComma)) ? idx : -1).filter((idx) => idx >= 0);
  const xr = resolve(spec.x, numericCols[0]);
  const yr = resolve(spec.y, numericCols[1] ?? numericCols[0] + 1);
  const headerFor = (col, found) => {
    if (found) return found;
    for (const h of headerLines) if (h.length > col && !Number.isFinite(toNumber(h[col], decimalComma)) && h[col]) return h[col];
    return void 0;
  };
  const xHeader = headerFor(xr.col, xr.header);
  const yHeader = headerFor(yr.col, yr.header);
  const xf = potentialFactor(spec.xUnit) ?? potentialFactor(xHeader) ?? 1;
  let yf = currentFactor(spec.yUnit) ?? currentFactor(yHeader);
  if (yf === void 0) {
    yf = 1;
    if (!spec.yUnit) warnings.push("current unit not in the header; assuming A (set y_unit: mA if needed)");
  }
  const e = [];
  const i = [];
  for (let r = firstData; r < rows.length; r++) {
    const row = rows[r];
    if (!isNumericRow(row, [xr.col, yr.col])) continue;
    e.push(toNumber(row[xr.col], decimalComma) * xf);
    i.push(toNumber(row[yr.col], decimalComma) * yf);
  }
  if (e.length < 2) warnings.push("fewer than two data points");
  return { e: Float64Array.from(e), i: Float64Array.from(i), xHeader, yHeader, warnings };
}
function findPeaks(e, i, convention) {
  if (e.length < 3) return void 0;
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
    dEp: Math.abs(e[a] - e[c])
  };
}
function referencing(opts) {
  if (opts.fc !== void 0) return { offset: -opts.fc + (opts.shift ?? 0), label: "Fc\u207A/Fc" };
  return { offset: opts.shift ?? 0, label: opts.reference ?? "ref." };
}
function niceTicks(min, max, target = 6) {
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
  const ticks = [];
  for (let v = start; v <= max + step * 1e-9; v += step) ticks.push(Math.abs(v) < step * 1e-9 ? 0 : Number(v.toPrecision(12)));
  return ticks;
}
function currentUnit(maxAbs, density) {
  const suffix = density ? "/cm\xB2" : "";
  if (maxAbs >= 0.1) return { factor: 1, label: `A${suffix}` };
  if (maxAbs >= 1e-4) return { factor: 1e3, label: `mA${suffix}` };
  if (maxAbs >= 1e-7) return { factor: 1e6, label: `\xB5A${suffix}` };
  return { factor: 1e9, label: `nA${suffix}` };
}
function decimate(n, max) {
  if (n <= max) return Array.from({ length: n }, (_, k) => k);
  const step = n / max;
  const idx = [];
  for (let k = 0; k < max; k++) idx.push(Math.floor(k * step));
  if (idx[idx.length - 1] !== n - 1) idx.push(n - 1);
  return idx;
}

// src/ui/render-cv.ts
var SVG_NS = "http://www.w3.org/2000/svg";
var W = 720;
var H = 400;
var M = { left: 72, right: 18, top: 14, bottom: 50 };
var MAX_POINTS = 4e3;
function svg(parent, tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  parent.appendChild(node);
  return node;
}
function decimalsFor(ticks) {
  if (ticks.length < 2) return 2;
  const step = Math.abs(ticks[1] - ticks[0]);
  let d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  if (Math.abs(Math.round(step * 10 ** d) - step * 10 ** d) > 1e-6) d += 1;
  return Math.min(d, 6);
}
function fmt(v, decimals) {
  const s = v.toFixed(decimals);
  return s.startsWith("-") ? "\u2212" + s.slice(1) : s;
}
async function loadTraces(app, opts, sourcePath, warnings) {
  const { offset } = referencing(opts);
  const raw = [];
  for (const spec of opts.traces) {
    const file = app.metadataCache.getFirstLinkpathDest(spec.file, sourcePath) ?? app.vault.getAbstractFileByPath(spec.file);
    if (!(file instanceof import_obsidian4.TFile)) {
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
      i: Array.from(data.i, (v) => v * scale)
    });
  }
  let maxAbs = 0;
  for (const t of raw) for (const v of t.i) maxAbs = Math.max(maxAbs, Math.abs(v));
  const unit = currentUnit(maxAbs, opts.area !== void 0);
  const traces = raw.map((t) => {
    const peaks = t.peaks ? findPeaks(t.e, t.i, opts.convention) : void 0;
    return { label: t.label, file: t.file, e: t.e, i: t.i.map((v) => v * unit.factor), peaks: peaks && { ...peaks, ipa: peaks.ipa * unit.factor, ipc: peaks.ipc * unit.factor } };
  });
  return { traces, unit: unit.label };
}
async function renderCv(app, source, el, sourcePath) {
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
  const density = opts.area !== void 0;
  if (opts.title) root.createDiv({ cls: "chem-nb-cv-title", text: opts.title });
  if (traces.length > 1) {
    const legend = root.createDiv({ cls: "chem-nb-legend" });
    traces.forEach((t, k) => {
      const item = legend.createSpan({ cls: "chem-nb-legend-item" });
      item.createSpan({ cls: `chem-nb-key chem-nb-s${k % 8 + 1}` });
      item.createSpan({ text: t.label });
    });
  }
  let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
  for (const t of traces) {
    for (const v of t.e) {
      if (v < xMin) xMin = v;
      if (v > xMax) xMax = v;
    }
    for (const v of t.i) {
      if (v < yMin) yMin = v;
      if (v > yMax) yMax = v;
    }
  }
  const yPad = (yMax - yMin) * 0.06 || 1;
  yMin -= yPad;
  yMax += yPad;
  const xTicks = niceTicks(xMin, xMax, 7);
  const yTicks = niceTicks(yMin, yMax, 6);
  const plotL = M.left, plotR = W - M.right, plotT = M.top, plotB = H - M.bottom;
  const reversed = opts.convention === "US";
  const sx = (v) => {
    const f = (v - xMin) / (xMax - xMin || 1);
    return reversed ? plotR - f * (plotR - plotL) : plotL + f * (plotR - plotL);
  };
  const sy = (v) => plotB - (v - yMin) / (yMax - yMin || 1) * (plotB - plotT);
  const box = root.createDiv({ cls: "chem-nb-cv-box" });
  const chart = svg(box, "svg", { viewBox: `0 0 ${W} ${H}`, class: "chem-nb-cv-svg", role: "img" });
  const yLabel = `${density ? "j" : "i"} (${unit})`;
  const xLabel = `E (V vs ${ref.label})`;
  svg(chart, "title", {}).textContent = `${opts.title ?? "Voltammogram"}: ${yLabel} against ${xLabel}`;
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
  const drawn = [];
  traces.forEach((t, k) => {
    const idx = decimate(t.e.length, MAX_POINTS);
    let d = "";
    for (const j of idx) {
      const x = sx(t.e[j]);
      const y = sy(t.i[j]);
      d += `${d ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
      drawn.push({ x, y, e: t.e[j], i: t.i[j], trace: k });
    }
    svg(chart, "path", { d, class: `chem-nb-line chem-nb-s${k % 8 + 1}` });
  });
  traces.forEach((t, k) => {
    if (!t.peaks) return;
    for (const [e, i] of [[t.peaks.epa, t.peaks.ipa], [t.peaks.epc, t.peaks.ipc]]) {
      svg(chart, "circle", { cx: sx(e), cy: sy(i), r: 4, class: `chem-nb-dot chem-nb-s${k % 8 + 1}` });
    }
  });
  const cursor = svg(chart, "circle", { r: 4, class: "chem-nb-dot chem-nb-cursor", visibility: "hidden" });
  const tip = box.createDiv({ cls: "chem-nb-tip" });
  tip.hide();
  const hit = svg(chart, "rect", { x: plotL, y: plotT, width: plotR - plotL, height: plotB - plotT, class: "chem-nb-hit" });
  hit.addEventListener("pointermove", (evt) => {
    const ctm = chart.getScreenCTM();
    if (!ctm) return;
    const p = new DOMPoint(evt.clientX, evt.clientY).matrixTransform(ctm.inverse());
    let best = -1;
    let bestD = Infinity;
    for (let k = 0; k < drawn.length; k++) {
      const dx = drawn[k].x - p.x;
      const dy = drawn[k].y - p.y;
      const dist = dx * dx + dy * dy;
      if (dist < bestD) {
        bestD = dist;
        best = k;
      }
    }
    if (best < 0) return;
    const pt = drawn[best];
    cursor.setAttribute("cx", String(pt.x));
    cursor.setAttribute("cy", String(pt.y));
    cursor.setAttribute("class", `chem-nb-dot chem-nb-cursor chem-nb-s${pt.trace % 8 + 1}`);
    cursor.setAttribute("visibility", "visible");
    tip.empty();
    const iv = tip.createDiv({ cls: "chem-nb-tip-value" });
    iv.setText(`${fmt(pt.i, Math.max(yd + 1, 2))} ${unit}`);
    tip.createDiv({ cls: "chem-nb-tip-sub", text: `${fmt(pt.e, 3)} V vs ${ref.label}` });
    if (traces.length > 1) {
      const lab = tip.createDiv({ cls: "chem-nb-tip-sub" });
      lab.createSpan({ cls: `chem-nb-key chem-nb-s${pt.trace % 8 + 1}` });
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
  if (traces.some((t) => t.peaks)) {
    const table = root.createEl("table", { cls: "chem-nb-table chem-nb-peaks" });
    const hr = table.createEl("thead").createEl("tr");
    for (const h of ["", "Epa (V)", "Epc (V)", "E\xBD (V)", "\u0394Ep (mV)", `ipa (${unit})`, `ipc (${unit})`]) hr.createEl("th", { text: h, cls: h ? "chem-nb-num" : "" });
    const tb = table.createEl("tbody");
    traces.forEach((t, k) => {
      if (!t.peaks) return;
      const tr = tb.createEl("tr");
      const name = tr.createEl("td");
      name.createSpan({ cls: `chem-nb-key chem-nb-s${k % 8 + 1}` });
      name.appendText(t.label);
      const p = t.peaks;
      for (const v of [fmt(p.epa, 3), fmt(p.epc, 3), fmt(p.eHalf, 3), (p.dEp * 1e3).toFixed(0), fmt(p.ipa, 2), fmt(p.ipc, 2)]) {
        tr.createEl("td", { cls: "chem-nb-num", text: v });
      }
    });
    root.createDiv({
      cls: "chem-nb-muted chem-nb-note",
      text: `Potentials vs ${ref.label}. Peaks are the largest anodic and cathodic currents of each file; E\xBD and \u0394Ep are meaningful for a single reversible wave.`
    });
  }
  const files = root.createDiv({ cls: "chem-nb-muted chem-nb-note" });
  files.setText(`Data: ${traces.map((t) => t.file).join(", ")}`);
  errorBox(root, warnings);
}

// src/blocks/faradaic.ts
function readProductCells(p, cells) {
  let volume;
  let molarity;
  for (const raw of cells) {
    const cell = raw.trim();
    if (!cell) continue;
    const n = parseElectrons(cell);
    if (n !== void 0) {
      p.electrons = n;
      continue;
    }
    const q = parseQuantity(cell, ["amount", "molarity", "volume"]);
    if (q) {
      if (q.kind === "amount") p.mol = q.value;
      else if (q.kind === "molarity") molarity = q.value;
      else volume = q.value;
      if (q.rest) p.notes.push(q.rest);
      continue;
    }
    p.notes.push(cell);
  }
  if (p.mol === void 0 && molarity !== void 0) {
    if (volume !== void 0) p.mol = molarity * volume;
    else p.errors.push("a concentration needs a volume too (e.g. 3.1 mM | 5 mL)");
  }
}
function parseFaradaic(source) {
  const result = { products: [], messages: [] };
  let current;
  let time;
  source.split(/\r?\n/).forEach((rawLine, i) => {
    const line = rawLine.replace(/\s+#.*$/, "").trim();
    if (!line || line.startsWith("#")) return;
    const kv = /^(charge|q|current|i|time|t|substrate)\s*[:=]\s*(.+)$/i.exec(line);
    if (kv) {
      const key = kv[1].toLowerCase();
      const value = kv[2];
      if (key === "charge" || key === "q") {
        const q = parseQuantity(value, ["charge"]);
        if (q) {
          result.charge = q.value;
          result.chargeFrom = "charge";
        } else result.messages.push(`charge "${value}" should be in C or mC`);
      } else if (key === "current" || key === "i") {
        const q = parseQuantity(value, ["current"]);
        if (q) current = q.value;
        else result.messages.push(`current "${value}" should be in A, mA or \xB5A`);
      } else if (key === "time" || key === "t") {
        const q = parseQuantity(value, ["time"]);
        if (q) time = q.value;
        else result.messages.push(`time "${value}" should be in s, min or h`);
      } else {
        const cells2 = value.split("|");
        const q = parseQuantity(cells2[0], ["amount"]);
        if (q) result.substrateMol = q.value;
        else result.messages.push(`substrate "${cells2[0].trim()}" should be an amount such as 100 \xB5mol`);
        for (const c of cells2.slice(1)) {
          const n = parseElectrons(c);
          if (n !== void 0) result.substrateElectrons = n;
        }
      }
      return;
    }
    const cells = line.split("|");
    const p = { line: i + 1, name: cells[0].trim(), notes: [], errors: [] };
    readProductCells(p, cells.slice(1));
    if (p.electrons === void 0) p.errors.push("add the electrons per molecule, e.g. 2 e");
    if (p.mol === void 0 && p.errors.length === 0) p.errors.push("add the amount formed, e.g. 45 \xB5mol");
    result.products.push(p);
  });
  if (result.charge === void 0 && current !== void 0 && time !== void 0) {
    result.charge = Math.abs(current) * time;
    result.chargeFrom = "current \xD7 time";
  }
  if (result.charge === void 0) {
    result.messages.push("Add `charge: 12.5 C` (or `current:` and `time:` for a constant-current run).");
    return result;
  }
  if (result.charge === 0) {
    result.messages.push("The charge must not be zero.");
    return result;
  }
  const Q = Math.abs(result.charge);
  result.electronsMol = Q / FARADAY;
  let total = 0;
  let any = false;
  for (const p of result.products) {
    if (p.electrons !== void 0 && p.mol !== void 0) {
      p.charge = p.electrons * FARADAY * p.mol;
      p.fe = 100 * p.charge / Q;
      total += p.fe;
      any = true;
    }
  }
  if (any) result.totalFe = total;
  if (result.substrateMol !== void 0 && result.substrateElectrons !== void 0) {
    result.chargeEquiv = Q / (result.substrateElectrons * FARADAY * result.substrateMol);
  }
  return result;
}

// src/ui/render-faradaic.ts
function renderFaradaic(source, el) {
  const root = blockRoot(el, "faradaic");
  const r = parseFaradaic(source);
  const head = root.createDiv({ cls: "chem-nb-foot" });
  const facts = [];
  if (r.charge !== void 0) facts.push(`Charge passed ${formatCharge(r.charge)}${r.chargeFrom === "current \xD7 time" ? " (current \xD7 time)" : ""}`);
  if (r.electronsMol !== void 0) facts.push(`${formatAmount(r.electronsMol)} e\u207B`);
  if (r.chargeEquiv !== void 0) facts.push(`${sig(r.chargeEquiv)}\xD7 the charge for full conversion of the substrate`);
  head.createSpan({ text: facts.join(" \xB7 ") });
  if (r.products.length > 0) {
    const table = root.createDiv({ cls: "chem-nb-table-wrap" }).createEl("table", { cls: "chem-nb-table" });
    const hr = table.createEl("thead").createEl("tr");
    for (const [h, num] of [["Product", false], ["n e\u207B", true], ["Amount", true], ["Charge", true], ["FE (%)", true]]) {
      hr.createEl("th", { text: h, cls: num ? "chem-nb-num" : "" });
    }
    const tb = table.createEl("tbody");
    for (const p of r.products) {
      const tr = tb.createEl("tr");
      const name = tr.createEl("td", { text: p.name });
      for (const e of p.errors) name.createDiv({ cls: "chem-nb-row-error", text: e });
      if (p.notes.length) name.createDiv({ cls: "chem-nb-sub", text: p.notes.join("; ") });
      tr.createEl("td", { cls: "chem-nb-num", text: p.electrons !== void 0 ? String(p.electrons) : "" });
      tr.createEl("td", { cls: "chem-nb-num", text: p.mol !== void 0 ? formatAmount(p.mol) : "" });
      tr.createEl("td", { cls: "chem-nb-num", text: p.charge !== void 0 ? formatCharge(p.charge) : "" });
      tr.createEl("td", { cls: "chem-nb-num chem-nb-strong", text: p.fe !== void 0 ? p.fe.toFixed(1) : "" });
    }
    if (r.totalFe !== void 0) {
      const tf = table.createEl("tfoot").createEl("tr");
      tf.createEl("td", { text: "Total" });
      tf.createEl("td");
      tf.createEl("td");
      tf.createEl("td");
      tf.createEl("td", { cls: "chem-nb-num chem-nb-strong", text: r.totalFe.toFixed(1) });
    }
    if (r.totalFe !== void 0 && r.totalFe > 105) {
      root.createDiv({ cls: "chem-nb-muted chem-nb-note", text: "\u26A0 Total above 100%: check the charge, the amounts and the electron counts." });
    }
    const md = () => [
      "| Product | n | Amount | Charge | FE (%) |",
      "|---|---:|---:|---:|---:|",
      ...r.products.map((p) => `| ${p.name} | ${p.electrons ?? ""} | ${p.mol !== void 0 ? formatAmount(p.mol) : ""} | ${p.charge !== void 0 ? formatCharge(p.charge) : ""} | ${p.fe !== void 0 ? p.fe.toFixed(1) : ""} |`),
      ...r.totalFe !== void 0 ? [`| Total | | | | ${r.totalFe.toFixed(1)} |`] : []
    ].join("\n");
    copyButton(head, "Copy table", md);
  }
  errorBox(root, r.messages);
}

// src/blocks/reagents.ts
var ROLES = [
  "limiting",
  "substrate",
  "reagent",
  "catalyst",
  "precatalyst",
  "ligand",
  "additive",
  "base",
  "acid",
  "oxidant",
  "reductant",
  "electrolyte",
  "standard",
  "solvent",
  "product"
];
var ROLE_ALIASES = {
  lr: "limiting",
  sm: "substrate",
  "starting material": "substrate",
  cat: "catalyst",
  "cat.": "catalyst",
  "internal standard": "standard",
  std: "standard",
  "int. std.": "standard",
  solv: "solvent",
  "co-solvent": "solvent",
  cosolvent: "solvent",
  prod: "product"
};
var REAGENT_KINDS = [
  "mass",
  "volume",
  "amount",
  "equiv",
  "molarity",
  "density",
  "molarMass",
  "fraction"
];
function roleOf(cell) {
  const c = cell.trim().toLowerCase();
  if (ROLES.includes(c)) return c;
  return ROLE_ALIASES[c];
}
function newRow(line, name) {
  return { line, name, role: "reagent", mwFromFormula: false, purity: 1, isSolution: false, notes: [], errors: [] };
}
function applyQuantity(row, q, cell) {
  switch (q.kind) {
    case "mass":
      row.givenMass = q.value;
      break;
    case "volume":
      row.givenVolume = q.value;
      break;
    case "amount":
      row.givenMol = q.value;
      break;
    case "equiv":
      row.givenEquiv = q.value;
      break;
    case "molarity":
      row.molarity = q.value;
      break;
    case "density":
      row.density = q.value;
      break;
    case "molarMass":
      row.mw = q.value;
      row.mwFromFormula = false;
      break;
    case "fraction":
      if (q.value <= 0 || q.value > 1) row.errors.push(`purity "${cell}" must be between 0 and 100%`);
      else row.purity = q.value;
      break;
  }
  if (q.rest) row.notes.push(q.rest);
}
function applyFormula(row, text) {
  try {
    const parsed = parseFormula(text);
    row.formula = hillFormula(parsed.counts);
    if (row.mw === void 0 || row.mwFromFormula) {
      row.mw = molarMass(parsed.counts);
      row.mwFromFormula = true;
    }
    return true;
  } catch (e) {
    row.errors.push(`formula "${text}": ${e.message}`);
    return false;
  }
}
var KEYED = {
  formula: "formula",
  mw: ["molarMass"],
  "molar mass": ["molarMass"],
  equiv: ["equiv"],
  eq: ["equiv"],
  density: ["density"],
  d: ["density"],
  conc: ["molarity"],
  concentration: ["molarity"],
  purity: ["fraction"],
  mass: ["mass"],
  volume: ["volume"],
  amount: ["amount", "mass", "volume"],
  role: "role",
  note: "note",
  notes: "note",
  name: "name"
};
function applyCell(row, raw) {
  const cell = raw.trim();
  if (!cell) return;
  const kv = /^([A-Za-z][A-Za-z ]*?)\s*[:=]\s*(.*)$/.exec(cell);
  if (kv && KEYED[kv[1].toLowerCase()]) {
    const key = KEYED[kv[1].toLowerCase()];
    const value = kv[2].trim();
    if (key === "formula") applyFormula(row, value);
    else if (key === "role") {
      const r = roleOf(value);
      if (r) row.role = r;
      else row.errors.push(`unknown role "${value}"`);
    } else if (key === "note") row.notes.push(value);
    else if (key === "name") row.name = value;
    else {
      const q2 = parseQuantity(value, key) ?? (/^[\d.]+$/.test(value) ? { value: parseFloat(value), kind: key[0], rest: "" } : void 0);
      if (q2) applyQuantity(row, q2, cell);
      else row.errors.push(`could not read "${cell}"`);
    }
    return;
  }
  const q = parseQuantity(cell, REAGENT_KINDS);
  if (q) {
    applyQuantity(row, q, cell);
    return;
  }
  const role = roleOf(cell);
  if (role) {
    row.role = role;
    return;
  }
  if (/^[A-Z([{]/.test(cell) && !/\s/.test(cell) && tryParseFormula(cell)) {
    applyFormula(row, cell);
    return;
  }
  row.notes.push(cell);
}
function nameAsFormula(row) {
  if (row.formula || row.mw !== void 0) return;
  const name = row.name.trim();
  if (!name || /\s/.test(name) || /^[A-Z]\d*$/.test(name)) return;
  const parsed = tryParseFormula(name);
  if (parsed) {
    row.formula = hillFormula(parsed.counts);
    row.mw = molarMass(parsed.counts);
    row.mwFromFormula = true;
  }
}
function molFromGiven(row) {
  if (row.givenMol !== void 0) return row.givenMol;
  if (row.givenVolume !== void 0 && row.molarity !== void 0) return row.givenVolume * row.molarity;
  if (row.givenMass !== void 0) {
    if (row.mw === void 0) {
      row.errors.push("needs a formula or g/mol to turn the mass into mmol");
      return void 0;
    }
    return row.givenMass * row.purity / row.mw;
  }
  if (row.givenVolume !== void 0) {
    if (row.density === void 0) {
      if (row.role !== "solvent") row.errors.push("needs a density (g/mL) or concentration (M) to turn the volume into mmol");
      return void 0;
    }
    if (row.mw === void 0) {
      row.errors.push("needs a formula or g/mol to turn the volume into mmol");
      return void 0;
    }
    return row.givenVolume * 1e3 * row.density * row.purity / row.mw;
  }
  return void 0;
}
function fillFromMol(row, mol) {
  row.mol = mol;
  if (row.molarity !== void 0) {
    row.isSolution = true;
    row.volume = row.givenVolume ?? mol / row.molarity;
    if (row.mw !== void 0) row.mass = mol * row.mw;
    return;
  }
  if (row.mw !== void 0) {
    row.mass = row.givenMass ?? mol * row.mw / row.purity;
    if (row.density !== void 0) row.volume = row.givenVolume ?? row.mass / row.density / 1e3;
  } else if (row.givenVolume !== void 0) {
    row.volume = row.givenVolume;
  }
}
function parseReagents(source) {
  const table = { rows: [], messages: [] };
  let scaleText;
  let volumeText2;
  const lines = source.split(/\r?\n/);
  lines.forEach((rawLine, i) => {
    const line = rawLine.replace(/\s+#.*$/, "").trim();
    if (!line || line.startsWith("#")) return;
    const trimmed = line.replace(/^\|/, "").replace(/\|$/, "").trim();
    if (/^[-:| ]+$/.test(trimmed)) return;
    const top = /^(scale|volume|total volume)\s*[:=]\s*(.+)$/i.exec(trimmed);
    if (top && !trimmed.includes("|")) {
      if (top[1].toLowerCase() === "scale") scaleText = top[2];
      else volumeText2 = top[2];
      return;
    }
    const cells = trimmed.split("|");
    const row = newRow(i + 1, cells[0].trim());
    for (const cell of cells.slice(1)) applyCell(row, cell);
    nameAsFormula(row);
    table.rows.push(row);
  });
  if (scaleText) {
    const q = parseQuantity(scaleText, ["amount"]);
    if (q) {
      table.scaleMol = q.value;
      table.scaleFrom = "scale line";
    } else table.messages.push(`scale "${scaleText}" should be an amount such as 0.50 mmol`);
  }
  const candidates = table.rows.filter((r) => r.role !== "solvent" && r.role !== "product");
  const givenMol = /* @__PURE__ */ new Map();
  for (const row of table.rows) givenMol.set(row, molFromGiven(row));
  let anchor;
  if (table.scaleMol === void 0) {
    const hasAmount = (r) => givenMol.get(r) !== void 0;
    const minor = ["catalyst", "precatalyst", "ligand", "additive", "standard", "electrolyte"];
    anchor = candidates.find((r) => r.role === "limiting" && hasAmount(r)) ?? candidates.find((r) => hasAmount(r) && !minor.includes(r.role) && (r.givenEquiv ?? 1) === 1) ?? candidates.find((r) => hasAmount(r) && r.givenEquiv !== void 0 && r.givenEquiv > 0);
    if (anchor) {
      table.scaleMol = givenMol.get(anchor) / (anchor.givenEquiv ?? 1);
      table.scaleFrom = anchor.name;
    }
  }
  for (const row of table.rows) {
    const mol = givenMol.get(row);
    if (row.role === "solvent") {
      if (row.givenVolume !== void 0) row.volume = row.givenVolume;
      if (row.givenMass !== void 0) row.mass = row.givenMass;
      if (mol !== void 0) row.mol = mol;
      continue;
    }
    if (row.role === "product") {
      const equiv = row.givenEquiv ?? 1;
      row.equiv = equiv;
      if (table.scaleMol !== void 0 && row.mw !== void 0) {
        const theoMol = table.scaleMol * equiv;
        row.theoreticalMass = theoMol * row.mw;
        if (mol !== void 0) {
          row.mol = mol;
          row.mass = row.givenMass;
          row.yieldPct = 100 * mol / theoMol;
        } else {
          row.mol = theoMol;
        }
      } else if (row.mw === void 0) {
        row.errors.push("needs a formula or g/mol for the theoretical yield");
      }
      continue;
    }
    if (mol !== void 0) {
      fillFromMol(row, mol);
      if (table.scaleMol !== void 0) row.equiv = mol / table.scaleMol;
      if (row.givenEquiv !== void 0 && row !== anchor && row.equiv !== void 0) {
        if (Math.abs(row.equiv - row.givenEquiv) / row.givenEquiv > 0.02) {
          row.notes.push(`amount is ${row.equiv.toFixed(2)} equiv, not ${row.givenEquiv}`);
        }
      }
    } else if (row.givenEquiv !== void 0) {
      row.equiv = row.givenEquiv;
      if (table.scaleMol !== void 0) fillFromMol(row, row.givenEquiv * table.scaleMol);
    } else if (row.mw !== void 0 || row.formula) {
    } else if (row.notes.length === 0 && row.errors.length === 0) {
      row.errors.push("give equiv, mol%, or an amount (mg, mL, mmol)");
    }
    if (row.mol !== void 0 && row.mw === void 0 && !row.isSolution && row.givenVolume === void 0) {
      row.errors.push("needs a formula or g/mol for the mass");
    }
  }
  if (table.scaleMol === void 0 && table.rows.some((r) => r.givenEquiv !== void 0)) {
    table.messages.push("Add a line `scale: 0.50 mmol`, or give the limiting reagent an amount (mg, mL or mmol).");
  }
  let solventVolume = 0;
  for (const r of table.rows) if (r.role === "solvent" && r.volume !== void 0) solventVolume += r.volume;
  if (volumeText2) {
    const q = parseQuantity(volumeText2, ["volume"]);
    if (q) solventVolume = q.value;
    else table.messages.push(`volume "${volumeText2}" should be a volume such as 5 mL`);
  }
  if (solventVolume > 0) {
    table.solventVolume = solventVolume;
    if (table.scaleMol !== void 0) table.concentration = table.scaleMol / solventVolume;
  }
  return table;
}

// src/ui/render-reagents.ts
var NO_EQUIV_ROLES = /* @__PURE__ */ new Set(["solvent", "product"]);
function mwText(r) {
  return r.mw === void 0 ? "" : formatMolarMass(r.mw);
}
function equivText(r) {
  return r.equiv === void 0 || NO_EQUIV_ROLES.has(r.role) ? "" : formatEquiv(r.equiv);
}
function mmolText(r) {
  return r.mol === void 0 || r.role === "solvent" ? "" : formatMmol(r.mol);
}
function massText(r) {
  if (r.role === "product") return r.mass !== void 0 ? formatMass(r.mass) : "";
  return r.mass === void 0 ? "" : formatMass(r.mass);
}
function volumeText(r) {
  return r.volume === void 0 ? "" : formatVolume(r.volume);
}
function noteText(r) {
  const notes = [...r.notes];
  if (r.purity < 1) notes.unshift(`${sig(r.purity * 100)} wt%`);
  if (r.molarity !== void 0) notes.unshift(`${sig(r.molarity)} M`);
  if (r.density !== void 0) notes.unshift(`${r.density} g/mL`);
  if (r.role === "product" && r.theoreticalMass !== void 0) {
    notes.unshift(`theor. ${formatMass(r.theoreticalMass)}`);
    if (r.yieldPct !== void 0) notes.unshift(`yield ${r.yieldPct.toFixed(0)}%`);
  }
  return notes.join("; ");
}
function reagentsMarkdown(t) {
  const head = "| Reagent | MW (g/mol) | equiv | mmol | Mass | Volume | Notes |\n|---|---:|---:|---:|---:|---:|---|";
  const rows = t.rows.map((r) => {
    const name = r.formula && r.formula !== r.name ? `${r.name} (${r.formula})` : r.name;
    return `| ${[name, mwText(r), equivText(r), mmolText(r), massText(r), volumeText(r), noteText(r)].map((c) => c.replace(/\|/g, "\\|")).join(" | ")} |`;
  });
  return [head, ...rows].join("\n");
}
function renderReagents(source, el) {
  const root = blockRoot(el, "reagents");
  const t = parseReagents(source);
  if (t.rows.length === 0) {
    errorBox(root, ["Add one line per reagent, e.g. `bpy | 1.05 equiv`, and a line `scale: 0.50 mmol`."]);
    return;
  }
  const wrap = root.createDiv({ cls: "chem-nb-table-wrap" });
  const table = wrap.createEl("table", { cls: "chem-nb-table" });
  const headRow = table.createEl("thead").createEl("tr");
  const heads = [
    ["Reagent", false],
    ["MW", true],
    ["equiv", true],
    ["mmol", true],
    ["Mass", true],
    ["Volume", true],
    ["Notes", false]
  ];
  for (const [h, num] of heads) headRow.createEl("th", { text: h, cls: num ? "chem-nb-num" : "" });
  const body = table.createEl("tbody");
  for (const r of t.rows) {
    const tr = body.createEl("tr", { cls: `chem-nb-role-${r.role}` });
    const nameCell = tr.createEl("td", { cls: "chem-nb-name" });
    nameCell.createSpan({ text: r.name });
    if (r.role !== "reagent") nameCell.createSpan({ cls: "chem-nb-chip", text: r.role });
    if (r.formula && r.formula !== r.name) {
      const f = nameCell.createDiv({ cls: "chem-nb-sub" });
      appendFormula(f, r.formula);
    }
    for (const e of r.errors) nameCell.createDiv({ cls: "chem-nb-row-error", text: e });
    tr.createEl("td", { cls: "chem-nb-num", text: mwText(r) });
    tr.createEl("td", { cls: "chem-nb-num", text: equivText(r) });
    tr.createEl("td", { cls: "chem-nb-num", text: mmolText(r) });
    const massCell = tr.createEl("td", { cls: "chem-nb-num", text: massText(r) });
    if (r.isSolution && r.mass !== void 0) {
      massCell.addClass("chem-nb-muted");
      massCell.setAttr("title", "Mass of the dissolved compound in that volume of solution");
    }
    tr.createEl("td", { cls: "chem-nb-num", text: volumeText(r) });
    tr.createEl("td", { cls: "chem-nb-notes", text: noteText(r) });
  }
  const foot = root.createDiv({ cls: "chem-nb-foot" });
  const facts = [];
  if (t.scaleMol !== void 0) facts.push(`Scale ${formatAmount(t.scaleMol)} (1.00 equiv${t.scaleFrom && t.scaleFrom !== "scale line" ? ` = ${t.scaleFrom}` : ""})`);
  if (t.concentration !== void 0) facts.push(`${sig(t.concentration)} M in ${formatVolume(t.solventVolume)}`);
  foot.createSpan({ text: facts.join(" \xB7 ") });
  copyButton(foot, "Copy table", () => reagentsMarkdown(t));
  errorBox(root, t.messages);
}

// src/main.ts
var STATUSES = ["planned", "running", "done", "failed", "on hold"];
var FALLBACK_TEMPLATES = {
  experiment: "---\ntype: experiment\nid: {{id}}\ntitle: {{title}}\ndate: {{date}}\nauthor: {{author}}\nproject: {{project}}\nstatus: planned\ntags:\n  - experiment\naliases:\n  - {{id}}\n---\n# {{id}} \xB7 {{title}}\n\n## Procedure\n\n## Results\n",
  project: "---\ntype: project\ncode: {{code}}\nstarted: {{date}}\nstatus: active\ntags:\n  - project\n---\n# {{title}}\n\n## Aim\n{{goal}}\n",
  compound: "---\ntype: compound\nname: {{title}}\nformula: {{formula}}\nmw: {{mw}}\ncas: {{cas}}\ntags:\n  - compound\n---\n# {{title}}\n",
  paper: "---\ntype: paper\ndoi: {{doi}}\ntitle: {{title}}\nauthors: {{authors}}\njournal: {{journal}}\nyear: {{year}}\ntags:\n  - paper\n---\n# {{title}}\n\n{{citation}}\n"
};
var SNIPPETS = {
  reagents: {
    name: "Insert reagent table",
    text: "```reagents\nscale: 0.50 mmol\nSubstrate | C10H8N2 | 1.0 equiv | limiting\nReagent | 1.2 equiv | 1.6 M\nSolvent | THF | 5 mL | solvent\nProduct | C10H8N2 | product\n```\n"
  },
  hrms: { name: "Insert HRMS calculation", text: "```hrms\nformula: C10H8N2\nion: [M+H]+\nfound: \n```\n" },
  formula: { name: "Insert formula / elemental analysis", text: "```formula\nC10H8N2\nfound: C 76.80, H 5.20, N 17.90\n```\n" },
  cv: {
    name: "Insert voltammogram",
    text: "```cv\nfile: Data/my-cv.csv\nlabel: 1 mM analyte\nfc: 0.000\npeaks: true\n```\n"
  },
  faradaic: {
    name: "Insert Faradaic efficiency",
    text: "```faradaic\ncharge: 10.0 C\nH2 | 2 e | 10 \xB5mol\nproduct | 2 e | 40 \xB5mol\n```\n"
  }
};
var ChemNotebookPlugin = class extends import_obsidian5.Plugin {
  constructor() {
    super(...arguments);
    this.settings = { ...DEFAULT_SETTINGS };
  }
  async onload() {
    await this.loadSettings();
    this.addSettingTab(new ChemNotebookSettingTab(this.app, this));
    this.registerMarkdownCodeBlockProcessor("reagents", (source, el) => renderReagents(source, el));
    this.registerMarkdownCodeBlockProcessor("hrms", (source, el) => renderHrms(source, el));
    this.registerMarkdownCodeBlockProcessor("formula", (source, el) => renderFormula(source, el));
    this.registerMarkdownCodeBlockProcessor("faradaic", (source, el) => renderFaradaic(source, el));
    this.registerMarkdownCodeBlockProcessor("cv", (source, el, ctx) => renderCv(this.app, source, el, ctx.sourcePath));
    this.addRibbonIcon("flask-conical", "New experiment", () => this.newExperiment());
    this.addCommand({ id: "new-experiment", name: "New experiment", callback: () => this.newExperiment() });
    this.addCommand({ id: "new-project", name: "New project", callback: () => this.newProject() });
    this.addCommand({ id: "new-compound", name: "New compound", callback: () => this.newCompound() });
    this.addCommand({ id: "new-paper", name: "New literature note from DOI", callback: () => this.newPaper() });
    this.addCommand({
      id: "molar-mass",
      name: "Molar mass calculator",
      callback: () => new MolarMassModal(this.app, this.app.workspace.getActiveViewOfType(import_obsidian5.MarkdownView)?.editor).open()
    });
    this.addCommand({
      id: "set-status",
      name: "Set experiment status",
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!file || file.extension !== "md") return false;
        if (!checking) {
          new ChoiceModal(this.app, STATUSES, "Status", async (status) => {
            await this.app.fileManager.processFrontMatter(file, (fm) => {
              fm.status = status;
              if (status === "done" && !fm.completed) fm.completed = isoDate(/* @__PURE__ */ new Date());
            });
            new import_obsidian5.Notice(`Status: ${status}`);
          }).open();
        }
        return true;
      }
    });
    for (const [id, s] of Object.entries(SNIPPETS)) {
      this.addCommand({ id: `insert-${id}`, name: s.name, editorCallback: (editor) => editor.replaceSelection(s.text) });
    }
  }
  async loadSettings() {
    this.settings = { ...DEFAULT_SETTINGS, ...await this.loadData() ?? {} };
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
  // ---- helpers -----------------------------------------------------------
  markdownIn(folder) {
    const prefix = (0, import_obsidian5.normalizePath)(folder) + "/";
    return this.app.vault.getMarkdownFiles().filter((f) => f.path.startsWith(prefix));
  }
  nextExperimentId() {
    const ids = [];
    for (const f of this.app.vault.getMarkdownFiles()) {
      ids.push(f.basename);
      const id = this.app.metadataCache.getFileCache(f)?.frontmatter?.id;
      if (typeof id === "string") ids.push(id);
    }
    return nextId(ids, this.settings.idPrefix, this.settings.idDigits);
  }
  async ensureFolder(path) {
    const p = (0, import_obsidian5.normalizePath)(path);
    if (!p || p === "/") return;
    const existing = this.app.vault.getAbstractFileByPath(p);
    if (existing instanceof import_obsidian5.TFolder) return;
    if (existing) throw new Error(`${p} is a file, not a folder`);
    await this.app.vault.createFolder(p);
  }
  async readTemplate(name, fallback) {
    const file = this.app.vault.getAbstractFileByPath((0, import_obsidian5.normalizePath)(`${this.settings.templatesFolder}/${name}.md`));
    if (file instanceof import_obsidian5.TFile) return this.app.vault.read(file);
    new import_obsidian5.Notice(`Template "${name}" not found in ${this.settings.templatesFolder}; using a minimal one`);
    return FALLBACK_TEMPLATES[fallback];
  }
  baseVars() {
    const now = /* @__PURE__ */ new Date();
    return { date: isoDate(now), time: clockTime(now), author: this.settings.author };
  }
  /** Creates a note from a template and opens it. */
  async createNote(folder, fileName, template, vars) {
    await this.ensureFolder(folder);
    let path = (0, import_obsidian5.normalizePath)(`${folder}/${fileName}.md`);
    for (let n = 2; this.app.vault.getAbstractFileByPath(path); n++) path = (0, import_obsidian5.normalizePath)(`${folder}/${fileName} ${n}.md`);
    const file = await this.app.vault.create(path, renderTemplate(template, vars));
    await this.app.workspace.getLeaf(false).openFile(file);
    return file;
  }
  projectNames() {
    return this.markdownIn(this.settings.projectsFolder).map((f) => f.basename).sort((a, b) => a.localeCompare(b));
  }
  experimentTemplates() {
    const names = this.markdownIn(this.settings.templatesFolder).map((f) => f.basename).filter((n) => /^experiment/i.test(n)).sort((a, b) => a.localeCompare(b));
    return names.length ? names : ["Experiment"];
  }
  // ---- commands ----------------------------------------------------------
  newExperiment() {
    const active = this.app.workspace.getActiveFile();
    let project = "";
    if (active) {
      const fm = this.app.metadataCache.getFileCache(active)?.frontmatter;
      if (fm?.type === "project") project = active.basename;
      else if (typeof fm?.project === "string") project = fm.project.replace(/^\[\[|\]\]$/g, "").split("|")[0];
    }
    const templates = this.experimentTemplates();
    const projects = this.projectNames();
    if (!projects.includes(project)) project = "";
    new NewExperimentModal(
      this.app,
      projects,
      templates,
      () => this.nextExperimentId(),
      async (input) => {
        try {
          const id = this.nextExperimentId();
          const template = await this.readTemplate(input.template, "experiment");
          const folder = this.settings.folderPerProject && input.project ? `${this.settings.experimentsFolder}/${safeFileName(input.project)}` : this.settings.experimentsFolder;
          const vars = {
            ...this.baseVars(),
            id,
            title: input.title,
            project: input.project ? `[[${input.project}]]` : "",
            project_name: input.project
          };
          await this.createNote(folder, safeFileName(`${id} ${input.title}`), template, vars);
        } catch (e) {
          new import_obsidian5.Notice(`Could not create the experiment: ${e.message}`);
        }
      },
      { project, template: templates.find((t) => /synthesis/i.test(t)) ?? templates[0] }
    ).open();
  }
  newProject() {
    new FieldsModal(
      this.app,
      "New project",
      [
        { key: "title", name: "Name", placeholder: "e.g. Electrocatalytic ketone hydrogenation", required: true },
        { key: "code", name: "Short code", placeholder: "e.g. ECH", desc: "Optional; handy in tables." },
        { key: "goal", name: "Aim", placeholder: "One sentence" }
      ],
      "Create",
      async (v) => {
        try {
          const template = await this.readTemplate("Project", "project");
          await this.createNote(this.settings.projectsFolder, safeFileName(v.title), template, { ...this.baseVars(), ...v });
        } catch (e) {
          new import_obsidian5.Notice(`Could not create the project: ${e.message}`);
        }
      }
    ).open();
  }
  newCompound() {
    new FieldsModal(
      this.app,
      "New compound",
      [
        { key: "title", name: "Name", placeholder: "e.g. [Cp*Ir(bpy)Cl]Cl", required: true },
        { key: "formula", name: "Formula", placeholder: "e.g. C20H23Cl2IrN2 or [Cp*Ir(bpy)Cl]Cl", onInput: formulaPreview },
        { key: "cas", name: "CAS number", placeholder: "optional" }
      ],
      "Create",
      async (v) => {
        try {
          const parsed = tryParseFormula(v.formula || v.title);
          const vars = {
            ...this.baseVars(),
            title: v.title,
            cas: v.cas,
            formula: parsed ? hillFormula(parsed.counts) : v.formula,
            formula_input: v.formula || (parsed ? v.title : ""),
            mw: parsed ? formatMolarMass(molarMass(parsed.counts)) : ""
          };
          const template = await this.readTemplate("Compound", "compound");
          await this.createNote(this.settings.compoundsFolder, safeFileName(v.title), template, vars);
        } catch (e) {
          new import_obsidian5.Notice(`Could not create the compound: ${e.message}`);
        }
      }
    ).open();
  }
  newPaper() {
    new FieldsModal(
      this.app,
      "Literature note from DOI",
      [{ key: "doi", name: "DOI or link", placeholder: "10.1021/jacs.... or https://doi.org/...", required: true }],
      "Look up",
      async (v) => {
        const doi = cleanDoi(v.doi);
        if (!doi) {
          new import_obsidian5.Notice("That doesn't look like a DOI (10.xxxx/...)");
          return;
        }
        let vars;
        try {
          const res = await (0, import_obsidian5.requestUrl)({ url: `https://api.crossref.org/works/${encodeURIComponent(doi)}`, throw: false });
          if (res.status !== 200) {
            new import_obsidian5.Notice(res.status === 404 ? `Crossref has no record of ${doi}` : `Crossref answered ${res.status}`);
            return;
          }
          vars = crossrefVars(res.json.message);
        } catch (e) {
          new import_obsidian5.Notice(`Could not reach Crossref: ${e.message}`);
          return;
        }
        const existing = this.markdownIn(this.settings.literatureFolder).find(
          (f) => String(this.app.metadataCache.getFileCache(f)?.frontmatter?.doi ?? "").toLowerCase() === doi.toLowerCase()
        );
        if (existing) {
          new import_obsidian5.Notice("You already have a note for this paper");
          await this.app.workspace.getLeaf(false).openFile(existing);
          return;
        }
        const template = await this.readTemplate("Paper", "paper");
        await this.createNote(this.settings.literatureFolder, paperFileName(vars), template, { ...this.baseVars(), ...vars });
      }
    ).open();
  }
};
