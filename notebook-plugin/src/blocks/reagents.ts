/**
 * The ```reagents``` block: a stoichiometry table computed from one line per reagent.
 *
 *   scale: 0.50 mmol
 *   [Cp*IrCl2]2 | 0.5 equiv
 *   bpy | 1.05 equiv
 *   MeOH | 10 mL | solvent
 *   [Cp*Ir(bpy)Cl]Cl | product | 230 mg
 *
 * Cells after the name may come in any order. Each is read as `key: value`, a number
 * with a unit (equiv, mol%, g/mol, g/mL, M, wt%, mg, mL, mmol ...), a role word
 * (limiting, catalyst, solvent, product ...), a molecular formula, or else a note.
 * Pure logic, no Obsidian imports, so it can be unit-tested.
 */
import { hillFormula, molarMass, parseFormula, tryParseFormula } from "../chem/formula.ts";
import { parseQuantity, type Quantity, type QuantityKind } from "../chem/units.ts";

export const ROLES = [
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
  "product",
] as const;
export type Role = (typeof ROLES)[number];

const ROLE_ALIASES: Record<string, Role> = {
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
  prod: "product",
};

const REAGENT_KINDS: QuantityKind[] = [
  "mass",
  "volume",
  "amount",
  "equiv",
  "molarity",
  "density",
  "molarMass",
  "fraction",
];

export interface ReagentRow {
  line: number;
  name: string;
  role: Role;
  /** Hill formula, when known. */
  formula?: string;
  mw?: number;
  mwFromFormula: boolean;
  /** Purity / weight fraction, 1 if not given. */
  purity: number;
  density?: number;
  molarity?: number;
  /** Amounts given in the line. */
  givenMass?: number;
  givenVolume?: number;
  givenMol?: number;
  givenEquiv?: number;
  /** Results. */
  mol?: number;
  equiv?: number;
  mass?: number;
  volume?: number;
  /** True when the reagent is dosed as a solution (mass column shows solute only). */
  isSolution: boolean;
  theoreticalMass?: number;
  yieldPct?: number;
  notes: string[];
  errors: string[];
}

export interface ReagentTable {
  rows: ReagentRow[];
  /** mol of the reagent at 1.00 equiv. */
  scaleMol?: number;
  scaleFrom?: string;
  /** Total solvent volume, L. */
  solventVolume?: number;
  /** Concentration of the limiting reagent in the solvent, mol/L. */
  concentration?: number;
  messages: string[];
}

function roleOf(cell: string): Role | undefined {
  const c = cell.trim().toLowerCase();
  if ((ROLES as readonly string[]).includes(c)) return c as Role;
  return ROLE_ALIASES[c];
}

function newRow(line: number, name: string): ReagentRow {
  return { line, name, role: "reagent", mwFromFormula: false, purity: 1, isSolution: false, notes: [], errors: [] };
}

function applyQuantity(row: ReagentRow, q: Quantity, cell: string): void {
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

function applyFormula(row: ReagentRow, text: string): boolean {
  try {
    const parsed = parseFormula(text);
    row.formula = hillFormula(parsed.counts);
    if (row.mw === undefined || row.mwFromFormula) {
      row.mw = molarMass(parsed.counts);
      row.mwFromFormula = true;
    }
    return true;
  } catch (e) {
    row.errors.push(`formula "${text}": ${(e as Error).message}`);
    return false;
  }
}

const KEYED: Record<string, QuantityKind[] | "formula" | "role" | "note" | "name"> = {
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
  name: "name",
};

/** Parses one cell into the row. */
function applyCell(row: ReagentRow, raw: string): void {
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
      // "mw: 156.18" without unit is fine
      const q = parseQuantity(value, key) ?? (/^[\d.]+$/.test(value) ? { value: parseFloat(value), kind: key[0], rest: "" } : undefined);
      if (q) applyQuantity(row, q, cell);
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

/** A name is used as the formula when it parses and is not a one-letter label like "B" or "S1". */
function nameAsFormula(row: ReagentRow): void {
  if (row.formula || row.mw !== undefined) return;
  const name = row.name.trim();
  if (!name || /\s/.test(name) || /^[A-Z]\d*$/.test(name)) return;
  const parsed = tryParseFormula(name);
  if (parsed) {
    row.formula = hillFormula(parsed.counts);
    row.mw = molarMass(parsed.counts);
    row.mwFromFormula = true;
  }
}

/** mol of a row from the amount written in it, if any. */
function molFromGiven(row: ReagentRow): number | undefined {
  if (row.givenMol !== undefined) return row.givenMol;
  if (row.givenVolume !== undefined && row.molarity !== undefined) return row.givenVolume * row.molarity;
  if (row.givenMass !== undefined) {
    if (row.mw === undefined) {
      row.errors.push("needs a formula or g/mol to turn the mass into mmol");
      return undefined;
    }
    return (row.givenMass * row.purity) / row.mw;
  }
  if (row.givenVolume !== undefined) {
    if (row.density === undefined) {
      if (row.role !== "solvent") row.errors.push("needs a density (g/mL) or concentration (M) to turn the volume into mmol");
      return undefined;
    }
    if (row.mw === undefined) {
      row.errors.push("needs a formula or g/mol to turn the volume into mmol");
      return undefined;
    }
    return (row.givenVolume * 1e3 * row.density * row.purity) / row.mw;
  }
  return undefined;
}

/** Fills in mass and volume from mol. */
function fillFromMol(row: ReagentRow, mol: number): void {
  row.mol = mol;
  if (row.molarity !== undefined) {
    row.isSolution = true;
    row.volume = row.givenVolume ?? mol / row.molarity;
    if (row.mw !== undefined) row.mass = mol * row.mw; // solute
    return;
  }
  if (row.mw !== undefined) {
    row.mass = row.givenMass ?? (mol * row.mw) / row.purity;
    if (row.density !== undefined) row.volume = row.givenVolume ?? row.mass / row.density / 1e3;
  } else if (row.givenVolume !== undefined) {
    row.volume = row.givenVolume;
  }
}

export function parseReagents(source: string): ReagentTable {
  const table: ReagentTable = { rows: [], messages: [] };
  let scaleText: string | undefined;
  let volumeText: string | undefined;
  const lines = source.split(/\r?\n/);
  lines.forEach((rawLine, i) => {
    const line = rawLine.replace(/\s+#.*$/, "").trim();
    if (!line || line.startsWith("#")) return;
    // markdown-table style input: strip outer pipes and skip --- separator rows
    const trimmed = line.replace(/^\|/, "").replace(/\|$/, "").trim();
    if (/^[-:| ]+$/.test(trimmed)) return;
    const top = /^(scale|volume|total volume)\s*[:=]\s*(.+)$/i.exec(trimmed);
    if (top && !trimmed.includes("|")) {
      if (top[1].toLowerCase() === "scale") scaleText = top[2];
      else volumeText = top[2];
      return;
    }
    const cells = trimmed.split("|");
    const row = newRow(i + 1, cells[0].trim());
    for (const cell of cells.slice(1)) applyCell(row, cell);
    nameAsFormula(row);
    table.rows.push(row);
  });

  // scale: explicit line, else the limiting reagent, else the first row with an amount
  if (scaleText) {
    const q = parseQuantity(scaleText, ["amount"]);
    if (q) {
      table.scaleMol = q.value;
      table.scaleFrom = "scale line";
    } else table.messages.push(`scale "${scaleText}" should be an amount such as 0.50 mmol`);
  }
  const candidates = table.rows.filter((r) => r.role !== "solvent" && r.role !== "product");
  const givenMol = new Map<ReagentRow, number | undefined>();
  for (const row of table.rows) givenMol.set(row, molFromGiven(row));
  let anchor: ReagentRow | undefined;
  if (table.scaleMol === undefined) {
    const hasAmount = (r: ReagentRow) => givenMol.get(r) !== undefined;
    const minor: Role[] = ["catalyst", "precatalyst", "ligand", "additive", "standard", "electrolyte"];
    anchor =
      candidates.find((r) => r.role === "limiting" && hasAmount(r)) ??
      candidates.find((r) => hasAmount(r) && !minor.includes(r.role) && (r.givenEquiv ?? 1) === 1) ??
      candidates.find((r) => hasAmount(r) && r.givenEquiv !== undefined && r.givenEquiv > 0);
    if (anchor) {
      table.scaleMol = givenMol.get(anchor)! / (anchor.givenEquiv ?? 1);
      table.scaleFrom = anchor.name;
    }
  }

  for (const row of table.rows) {
    const mol = givenMol.get(row);
    if (row.role === "solvent") {
      if (row.givenVolume !== undefined) row.volume = row.givenVolume;
      if (row.givenMass !== undefined) row.mass = row.givenMass;
      if (mol !== undefined) row.mol = mol;
      continue;
    }
    if (row.role === "product") {
      const equiv = row.givenEquiv ?? 1;
      row.equiv = equiv;
      if (table.scaleMol !== undefined && row.mw !== undefined) {
        const theoMol = table.scaleMol * equiv;
        row.theoreticalMass = theoMol * row.mw;
        if (mol !== undefined) {
          row.mol = mol;
          row.mass = row.givenMass;
          row.yieldPct = (100 * mol) / theoMol;
        } else {
          row.mol = theoMol;
        }
      } else if (row.mw === undefined) {
        row.errors.push("needs a formula or g/mol for the theoretical yield");
      }
      continue;
    }
    if (mol !== undefined) {
      fillFromMol(row, mol);
      if (table.scaleMol !== undefined) row.equiv = mol / table.scaleMol;
      if (row.givenEquiv !== undefined && row !== anchor && row.equiv !== undefined) {
        if (Math.abs(row.equiv - row.givenEquiv) / row.givenEquiv > 0.02) {
          row.notes.push(`amount is ${row.equiv.toFixed(2)} equiv, not ${row.givenEquiv}`);
        }
      }
    } else if (row.givenEquiv !== undefined) {
      row.equiv = row.givenEquiv;
      if (table.scaleMol !== undefined) fillFromMol(row, row.givenEquiv * table.scaleMol);
    } else if (row.mw !== undefined || row.formula) {
      // MW only
    } else if (row.notes.length === 0 && row.errors.length === 0) {
      row.errors.push("give equiv, mol%, or an amount (mg, mL, mmol)");
    }
    if (row.mol !== undefined && row.mw === undefined && !row.isSolution && row.givenVolume === undefined) {
      row.errors.push("needs a formula or g/mol for the mass");
    }
  }

  if (table.scaleMol === undefined && table.rows.some((r) => r.givenEquiv !== undefined)) {
    table.messages.push("Add a line `scale: 0.50 mmol`, or give the limiting reagent an amount (mg, mL or mmol).");
  }

  // concentration of the limiting reagent
  let solventVolume = 0;
  for (const r of table.rows) if (r.role === "solvent" && r.volume !== undefined) solventVolume += r.volume;
  if (volumeText) {
    const q = parseQuantity(volumeText, ["volume"]);
    if (q) solventVolume = q.value;
    else table.messages.push(`volume "${volumeText}" should be a volume such as 5 mL`);
  }
  if (solventVolume > 0) {
    table.solventVolume = solventVolume;
    if (table.scaleMol !== undefined) table.concentration = table.scaleMol / solventVolume;
  }
  return table;
}
