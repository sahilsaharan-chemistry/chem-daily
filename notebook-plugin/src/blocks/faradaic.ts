/**
 * The ```faradaic``` block: Faradaic efficiency of each product of an electrolysis.
 *
 *   charge: 12.5 C              (or: current: 2.0 mA  and  time: 90 min)
 *   substrate: 100 µmol | 2 e   (optional: electrons passed per substrate)
 *   H2 | 2 e | 10.1 µmol
 *   cyclohexanol | 2 e | 45.2 µmol
 *   formate | 2 e | 3.1 mM | 5 mL
 *
 * FE = n · F · amount / |Q| (potentiostats often report reductive charge as negative).
 * Pure logic, no Obsidian imports.
 */
import { FARADAY } from "../chem/elements.ts";
import { parseElectrons, parseQuantity } from "../chem/units.ts";

export interface FaradaicProduct {
  line: number;
  name: string;
  electrons?: number;
  mol?: number;
  /** Charge that went into this product, C. */
  charge?: number;
  fe?: number;
  notes: string[];
  errors: string[];
}

export interface FaradaicResult {
  charge?: number;
  chargeFrom?: string;
  /** mol of electrons passed. */
  electronsMol?: number;
  substrateMol?: number;
  substrateElectrons?: number;
  /** Charge passed relative to full conversion of the substrate (1 = theoretical). */
  chargeEquiv?: number;
  products: FaradaicProduct[];
  totalFe?: number;
  messages: string[];
}

function readProductCells(p: FaradaicProduct, cells: string[]): void {
  let volume: number | undefined;
  let molarity: number | undefined;
  for (const raw of cells) {
    const cell = raw.trim();
    if (!cell) continue;
    const n = parseElectrons(cell);
    if (n !== undefined) {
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
  if (p.mol === undefined && molarity !== undefined) {
    if (volume !== undefined) p.mol = molarity * volume;
    else p.errors.push("a concentration needs a volume too (e.g. 3.1 mM | 5 mL)");
  }
}

export function parseFaradaic(source: string): FaradaicResult {
  const result: FaradaicResult = { products: [], messages: [] };
  let current: number | undefined;
  let time: number | undefined;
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
        else result.messages.push(`current "${value}" should be in A, mA or µA`);
      } else if (key === "time" || key === "t") {
        const q = parseQuantity(value, ["time"]);
        if (q) time = q.value;
        else result.messages.push(`time "${value}" should be in s, min or h`);
      } else {
        const cells = value.split("|");
        const q = parseQuantity(cells[0], ["amount"]);
        if (q) result.substrateMol = q.value;
        else result.messages.push(`substrate "${cells[0].trim()}" should be an amount such as 100 µmol`);
        for (const c of cells.slice(1)) {
          const n = parseElectrons(c);
          if (n !== undefined) result.substrateElectrons = n;
        }
      }
      return;
    }
    const cells = line.split("|");
    const p: FaradaicProduct = { line: i + 1, name: cells[0].trim(), notes: [], errors: [] };
    readProductCells(p, cells.slice(1));
    if (p.electrons === undefined) p.errors.push("add the electrons per molecule, e.g. 2 e");
    if (p.mol === undefined && p.errors.length === 0) p.errors.push("add the amount formed, e.g. 45 µmol");
    result.products.push(p);
  });

  if (result.charge === undefined && current !== undefined && time !== undefined) {
    result.charge = Math.abs(current) * time;
    result.chargeFrom = "current × time";
  }
  if (result.charge === undefined) {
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
    if (p.electrons !== undefined && p.mol !== undefined) {
      p.charge = p.electrons * FARADAY * p.mol;
      p.fe = (100 * p.charge) / Q;
      total += p.fe;
      any = true;
    }
  }
  if (any) result.totalFe = total;
  if (result.substrateMol !== undefined && result.substrateElectrons !== undefined) {
    result.chargeEquiv = Q / (result.substrateElectrons * FARADAY * result.substrateMol);
  }
  return result;
}
