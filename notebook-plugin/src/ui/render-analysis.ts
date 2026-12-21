import { chargeLabel, composition, hillFormula, molarMass, monoisotopicMass, parseFormula } from "../chem/formula.ts";
import { computeHrms, hrmsSentence } from "../chem/hrms.ts";
import { formatMolarMass, halfUp } from "../chem/units.ts";
import { appendFormula, blockRoot, copyButton, errorBox } from "./dom.ts";

/** Reads `key: value` lines; a first line without a key is returned as `_`. */
export function keyValues(source: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.replace(/\s+#.*$/, "").trim();
    if (!line || line.startsWith("#")) continue;
    const m = /^([A-Za-z_][A-Za-z_ ]*?)\s*:\s*(.*)$/.exec(line);
    if (m && !/^[A-Z][a-z]?$/.test(m[1])) out[m[1].toLowerCase().replace(/\s+/g, "_")] = m[2].trim();
    else if (out._ === undefined) out._ = line;
  }
  return out;
}

/** ```hrms``` — calculated m/z for an ion, ppm error, and the SI sentence. */
export function renderHrms(source: string, el: HTMLElement): void {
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
    const row = (label: string, fill: (cell: HTMLElement) => void) => {
      grid.createDiv({ cls: "chem-nb-k", text: label });
      fill(grid.createDiv({ cls: "chem-nb-v" }));
    };
    row("Ion", (c) => {
      c.appendText(r.ion.label + " · ");
      appendFormula(c, r.ionFormula + chargeLabel(r.ion.charge));
    });
    row("Calcd m/z", (c) => c.createSpan({ cls: "chem-nb-strong", text: r.mz.toFixed(4) }));
    if (r.found !== undefined) {
      row("Found", (c) => c.appendText(r.foundText!));
      row("Error", (c) => {
        const ppm = r.ppm!;
        const span = c.createSpan({ text: `${ppm >= 0 ? "+" : ""}${ppm.toFixed(1)} ppm (${r.deltaMilli! >= 0 ? "+" : ""}${r.deltaMilli!.toFixed(1)} mDa)` });
        if (Math.abs(ppm) > 5) {
          span.addClass("chem-nb-flag");
          c.createSpan({ cls: "chem-nb-muted", text: "  ⚠ more than 5 ppm" });
        }
      });
    }
    const sentence = hrmsSentence(r, method);
    const si = root.createDiv({ cls: "chem-nb-si" });
    si.createSpan({ text: sentence });
    copyButton(si, "Copy", () => sentence);
    if (r.ionCounts && Object.keys(r.ionCounts).some((el) => ["Br", "Cl", "Ir", "Ru", "Pd", "Pt", "Mo", "W", "Sn", "Hg", "Os", "Ni", "Cu", "Zn", "Fe", "Se", "B"].includes(el))) {
      root.createDiv({
        cls: "chem-nb-muted chem-nb-note",
        text: "Calcd uses the most abundant isotope of each element; with several Cl, Br or metals the tallest peak of the pattern can be a different isotopologue.",
      });
    }
  } catch (e) {
    errorBox(root, [(e as Error).message]);
  }
}

function parseFound(text: string): Record<string, number> {
  const found: Record<string, number> = {};
  const re = /([A-Z][a-z]?)\s*[,:=]?\s*(\d+(?:\.\d+)?)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) found[m[1]] = parseFloat(m[2]);
  return found;
}

const EA_ELEMENTS = ["C", "H", "N", "S"];

/** ```formula``` — molar mass, exact mass, composition and elemental analysis. */
export function renderFormula(source: string, el: HTMLElement): void {
  const root = blockRoot(el, "formula");
  const kv = keyValues(source);
  const text = kv.formula ?? kv._;
  if (!text) {
    errorBox(root, ["Write a formula on the first line, e.g. `C20H24Cl2IrN2·0.5CH2Cl2`, and optionally `found: C 42.10, H 4.31, N 4.85`."]);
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
        const rows = ea.filter((c) => found[c.element] !== undefined);
        if (rows.length > 0) {
          sentence += ` Found: ${rows.map((c) => `${c.element}, ${found[c.element].toFixed(2)}`).join("; ")}.`;
          const table = root.createEl("table", { cls: "chem-nb-table chem-nb-ea" });
          const hr = table.createEl("thead").createEl("tr");
          for (const h of ["", "Calcd (%)", "Found (%)", "Δ"]) hr.createEl("th", { text: h, cls: h ? "chem-nb-num" : "" });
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
              cell.appendText(" ⚠");
            }
          }
          if (rows.some((c) => Math.abs(found[c.element] - c.percent) > 0.4)) {
            root.createDiv({ cls: "chem-nb-muted chem-nb-note", text: "⚠ marks a difference above the usual ±0.4% journal limit." });
          }
        }
      }
      const si = root.createDiv({ cls: "chem-nb-si" });
      si.createSpan({ text: sentence });
      copyButton(si, "Copy", () => sentence);
    }
  } catch (e) {
    errorBox(root, [`${text}: ${(e as Error).message}`]);
  }
}
