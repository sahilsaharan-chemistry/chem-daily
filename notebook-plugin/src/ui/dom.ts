import { Notice } from "obsidian";
import { formulaPieces } from "../chem/formula.ts";

/** Appends a formula with subscript counts and superscript charge. */
export function appendFormula(parent: HTMLElement, formula: string): HTMLElement {
  const span = parent.createSpan({ cls: "chem-nb-formula" });
  for (const piece of formulaPieces(formula)) {
    if (piece.kind === "sub") span.createEl("sub", { text: piece.text });
    else if (piece.kind === "sup") span.createEl("sup", { text: piece.text });
    else span.appendText(piece.text);
  }
  return span;
}

/** A small "Copy" button that puts `text()` on the clipboard. */
export function copyButton(parent: HTMLElement, label: string, text: () => string): HTMLButtonElement {
  const btn = parent.createEl("button", { cls: "chem-nb-copy", text: label });
  btn.addEventListener("click", async (evt) => {
    evt.preventDefault();
    evt.stopPropagation();
    try {
      await navigator.clipboard.writeText(text());
      new Notice("Copied");
    } catch {
      new Notice("Could not copy to the clipboard");
    }
  });
  return btn;
}

/** A box listing problems with the block's input. */
export function errorBox(parent: HTMLElement, messages: string[]): void {
  if (messages.length === 0) return;
  const box = parent.createDiv({ cls: "chem-nb-errors" });
  for (const m of messages) richText(box.createDiv(), m);
}

/** Root element for a rendered block. */
export function blockRoot(el: HTMLElement, kind: string): HTMLElement {
  return el.createDiv({ cls: ["chem-nb-block", `chem-nb-${kind}`] });
}

/** Turns `code` spans inside a message into <code>. */
export function richText(parent: HTMLElement, text: string): void {
  const parts = text.split(/(`[^`]+`)/);
  for (const p of parts) {
    if (p.startsWith("`") && p.endsWith("`") && p.length > 1) parent.createEl("code", { text: p.slice(1, -1) });
    else if (p) parent.appendText(p);
  }
}
