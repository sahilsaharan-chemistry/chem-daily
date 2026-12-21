import { parseFaradaic } from "../blocks/faradaic.ts";
import { formatAmount, formatCharge, sig } from "../chem/units.ts";
import { blockRoot, copyButton, errorBox } from "./dom.ts";

export function renderFaradaic(source: string, el: HTMLElement): void {
  const root = blockRoot(el, "faradaic");
  const r = parseFaradaic(source);
  const head = root.createDiv({ cls: "chem-nb-foot" });
  const facts: string[] = [];
  if (r.charge !== undefined) facts.push(`Charge passed ${formatCharge(r.charge)}${r.chargeFrom === "current × time" ? " (current × time)" : ""}`);
  if (r.electronsMol !== undefined) facts.push(`${formatAmount(r.electronsMol)} e⁻`);
  if (r.chargeEquiv !== undefined) facts.push(`${sig(r.chargeEquiv)}× the charge for full conversion of the substrate`);
  head.createSpan({ text: facts.join(" · ") });

  if (r.products.length > 0) {
    const table = root.createDiv({ cls: "chem-nb-table-wrap" }).createEl("table", { cls: "chem-nb-table" });
    const hr = table.createEl("thead").createEl("tr");
    for (const [h, num] of [["Product", false], ["n e⁻", true], ["Amount", true], ["Charge", true], ["FE (%)", true]] as [string, boolean][]) {
      hr.createEl("th", { text: h, cls: num ? "chem-nb-num" : "" });
    }
    const tb = table.createEl("tbody");
    for (const p of r.products) {
      const tr = tb.createEl("tr");
      const name = tr.createEl("td", { text: p.name });
      for (const e of p.errors) name.createDiv({ cls: "chem-nb-row-error", text: e });
      if (p.notes.length) name.createDiv({ cls: "chem-nb-sub", text: p.notes.join("; ") });
      tr.createEl("td", { cls: "chem-nb-num", text: p.electrons !== undefined ? String(p.electrons) : "" });
      tr.createEl("td", { cls: "chem-nb-num", text: p.mol !== undefined ? formatAmount(p.mol) : "" });
      tr.createEl("td", { cls: "chem-nb-num", text: p.charge !== undefined ? formatCharge(p.charge) : "" });
      tr.createEl("td", { cls: "chem-nb-num chem-nb-strong", text: p.fe !== undefined ? p.fe.toFixed(1) : "" });
    }
    if (r.totalFe !== undefined) {
      const tf = table.createEl("tfoot").createEl("tr");
      tf.createEl("td", { text: "Total" });
      tf.createEl("td");
      tf.createEl("td");
      tf.createEl("td");
      tf.createEl("td", { cls: "chem-nb-num chem-nb-strong", text: r.totalFe.toFixed(1) });
    }
    if (r.totalFe !== undefined && r.totalFe > 105) {
      root.createDiv({ cls: "chem-nb-muted chem-nb-note", text: "⚠ Total above 100%: check the charge, the amounts and the electron counts." });
    }
    const md = () =>
      [
        "| Product | n | Amount | Charge | FE (%) |",
        "|---|---:|---:|---:|---:|",
        ...r.products.map((p) => `| ${p.name} | ${p.electrons ?? ""} | ${p.mol !== undefined ? formatAmount(p.mol) : ""} | ${p.charge !== undefined ? formatCharge(p.charge) : ""} | ${p.fe !== undefined ? p.fe.toFixed(1) : ""} |`),
        ...(r.totalFe !== undefined ? [`| Total | | | | ${r.totalFe.toFixed(1)} |`] : []),
      ].join("\n");
    copyButton(head, "Copy table", md);
  }
  errorBox(root, r.messages);
}
