import { parseReagents, type ReagentRow, type ReagentTable } from "../blocks/reagents.ts";
import { formatAmount, formatEquiv, formatMass, formatMmol, formatMolarMass, formatVolume, sig } from "../chem/units.ts";
import { appendFormula, blockRoot, copyButton, errorBox } from "./dom.ts";

const NO_EQUIV_ROLES = new Set(["solvent", "product"]);

function mwText(r: ReagentRow): string {
  return r.mw === undefined ? "" : formatMolarMass(r.mw);
}
function equivText(r: ReagentRow): string {
  return r.equiv === undefined || NO_EQUIV_ROLES.has(r.role) ? "" : formatEquiv(r.equiv);
}
function mmolText(r: ReagentRow): string {
  return r.mol === undefined || r.role === "solvent" ? "" : formatMmol(r.mol);
}
function massText(r: ReagentRow): string {
  if (r.role === "product") return r.mass !== undefined ? formatMass(r.mass) : "";
  return r.mass === undefined ? "" : formatMass(r.mass);
}
function volumeText(r: ReagentRow): string {
  return r.volume === undefined ? "" : formatVolume(r.volume);
}
function noteText(r: ReagentRow): string {
  const notes = [...r.notes];
  if (r.purity < 1) notes.unshift(`${sig(r.purity * 100)} wt%`);
  if (r.molarity !== undefined) notes.unshift(`${sig(r.molarity)} M`);
  if (r.density !== undefined) notes.unshift(`${r.density} g/mL`);
  if (r.role === "product" && r.theoreticalMass !== undefined) {
    notes.unshift(`theor. ${formatMass(r.theoreticalMass)}`);
    if (r.yieldPct !== undefined) notes.unshift(`yield ${r.yieldPct.toFixed(0)}%`);
  }
  return notes.join("; ");
}

/** Markdown version of the table for reports and SI. */
export function reagentsMarkdown(t: ReagentTable): string {
  const head = "| Reagent | MW (g/mol) | equiv | mmol | Mass | Volume | Notes |\n|---|---:|---:|---:|---:|---:|---|";
  const rows = t.rows.map((r) => {
    const name = r.formula && r.formula !== r.name ? `${r.name} (${r.formula})` : r.name;
    return `| ${[name, mwText(r), equivText(r), mmolText(r), massText(r), volumeText(r), noteText(r)].map((c) => c.replace(/\|/g, "\\|")).join(" | ")} |`;
  });
  return [head, ...rows].join("\n");
}

export function renderReagents(source: string, el: HTMLElement): void {
  const root = blockRoot(el, "reagents");
  const t = parseReagents(source);
  if (t.rows.length === 0) {
    errorBox(root, ["Add one line per reagent, e.g. `bpy | 1.05 equiv`, and a line `scale: 0.50 mmol`."]);
    return;
  }
  const wrap = root.createDiv({ cls: "chem-nb-table-wrap" });
  const table = wrap.createEl("table", { cls: "chem-nb-table" });
  const headRow = table.createEl("thead").createEl("tr");
  const heads: [string, boolean][] = [
    ["Reagent", false],
    ["MW", true],
    ["equiv", true],
    ["mmol", true],
    ["Mass", true],
    ["Volume", true],
    ["Notes", false],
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
    if (r.isSolution && r.mass !== undefined) {
      massCell.addClass("chem-nb-muted");
      massCell.setAttr("title", "Mass of the dissolved compound in that volume of solution");
    }
    tr.createEl("td", { cls: "chem-nb-num", text: volumeText(r) });
    tr.createEl("td", { cls: "chem-nb-notes", text: noteText(r) });
  }

  const foot = root.createDiv({ cls: "chem-nb-foot" });
  const facts: string[] = [];
  if (t.scaleMol !== undefined) facts.push(`Scale ${formatAmount(t.scaleMol)} (1.00 equiv${t.scaleFrom && t.scaleFrom !== "scale line" ? ` = ${t.scaleFrom}` : ""})`);
  if (t.concentration !== undefined) facts.push(`${sig(t.concentration)} M in ${formatVolume(t.solventVolume!)}`);
  foot.createSpan({ text: facts.join(" · ") });
  copyButton(foot, "Copy table", () => reagentsMarkdown(t));
  errorBox(root, t.messages);
}
