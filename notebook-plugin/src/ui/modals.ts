import { App, type Editor, Modal, Notice, Setting, SuggestModal } from "obsidian";
import { chargeLabel, composition, hillFormula, molarMass, monoisotopicMass, tryParseFormula } from "../chem/formula.ts";
import { formatMolarMass } from "../chem/units.ts";
import { appendFormula } from "./dom.ts";

/** Runs `fn` when Enter is pressed in any input of the modal. */
function submitOnEnter(modal: Modal, fn: () => void): void {
  modal.contentEl.addEventListener("keydown", (evt) => {
    if (evt.key === "Enter" && !evt.isComposing && (evt.target as HTMLElement).tagName === "INPUT") {
      evt.preventDefault();
      fn();
    }
  });
}

export interface NewExperimentInput {
  title: string;
  project: string; // project note basename, "" for none
  template: string; // template basename
}

export class NewExperimentModal extends Modal {
  private input: NewExperimentInput;

  constructor(
    app: App,
    private projects: string[],
    private templates: string[],
    private previewId: () => string,
    private onSubmit: (input: NewExperimentInput) => Promise<void>,
    defaults: Partial<NewExperimentInput> = {},
  ) {
    super(app);
    this.input = { title: "", project: defaults.project ?? "", template: defaults.template ?? templates[0] ?? "" };
  }

  onOpen(): void {
    const { contentEl } = this;
    this.setTitle(`New experiment ${this.previewId()}`);
    new Setting(contentEl).setName("Title").addText((t) => {
      t.setPlaceholder("e.g. Synthesis of [Cp*Ir(bpy)Cl]Cl").onChange((v) => (this.input.title = v));
      window.setTimeout(() => t.inputEl.focus(), 0);
    });
    new Setting(contentEl).setName("Project").addDropdown((d) => {
      d.addOption("", "— none —");
      for (const p of this.projects) d.addOption(p, p);
      d.setValue(this.input.project).onChange((v) => (this.input.project = v));
    });
    new Setting(contentEl)
      .setName("Template")
      .setDesc("Add your own: a note in the Templates folder whose name starts with “Experiment”.")
      .addDropdown((d) => {
        for (const t of this.templates) d.addOption(t, t.replace(/^Experiment\s*[-–—:]\s*/, ""));
        d.setValue(this.input.template).onChange((v) => (this.input.template = v));
      });
    new Setting(contentEl).addButton((b) => b.setButtonText("Create").setCta().onClick(() => this.submit()));
    submitOnEnter(this, () => this.submit());
  }

  private async submit(): Promise<void> {
    if (!this.input.title.trim()) {
      new Notice("Give the experiment a title");
      return;
    }
    this.close();
    await this.onSubmit({ ...this.input, title: this.input.title.trim() });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

/** A modal with a few named text fields and one action. */
export class FieldsModal extends Modal {
  private values: Record<string, string> = {};

  constructor(
    app: App,
    private heading: string,
    private fields: { key: string; name: string; placeholder?: string; desc?: string; required?: boolean; onInput?: (v: string, note: HTMLElement) => void }[],
    private action: string,
    private onSubmit: (values: Record<string, string>) => Promise<void>,
  ) {
    super(app);
  }

  onOpen(): void {
    this.setTitle(this.heading);
    let first = true;
    for (const f of this.fields) {
      this.values[f.key] = "";
      const setting = new Setting(this.contentEl).setName(f.name);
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
    new Setting(this.contentEl).addButton((b) => b.setButtonText(this.action).setCta().onClick(() => this.submit()));
    submitOnEnter(this, () => this.submit());
  }

  private async submit(): Promise<void> {
    for (const f of this.fields) {
      if (f.required && !this.values[f.key]?.trim()) {
        new Notice(`${f.name} is needed`);
        return;
      }
    }
    this.close();
    const trimmed: Record<string, string> = {};
    for (const [k, v] of Object.entries(this.values)) trimmed[k] = v.trim();
    await this.onSubmit(trimmed);
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

/** Live molar-mass preview under a formula field. */
export function formulaPreview(value: string, note: HTMLElement): void {
  if (!value.trim()) return;
  const parsed = tryParseFormula(value);
  if (!parsed) {
    note.setText("Not a formula yet");
    return;
  }
  appendFormula(note, hillFormula(parsed.counts) + chargeLabel(parsed.charge));
  note.appendText(` · ${formatMolarMass(molarMass(parsed.counts))} g/mol`);
}

export class MolarMassModal extends Modal {
  private value = "";

  constructor(app: App, private editor: Editor | undefined) {
    super(app);
  }

  onOpen(): void {
    this.setTitle("Molar mass");
    const out = this.contentEl.createDiv({ cls: "chem-nb-calc" });
    new Setting(this.contentEl)
      .setName("Formula")
      .setDesc("Abbreviations work: [Cp*IrCl2]2, Pd(PPh3)4, [nBu4N][PF6], CuSO4·5H2O.")
      .addText((t) => {
        t.setPlaceholder("C10H8N2").onChange((v) => {
          this.value = v;
          this.show(out);
        });
        window.setTimeout(() => t.inputEl.focus(), 0);
      });
    this.contentEl.appendChild(out);
    const buttons = new Setting(this.contentEl);
    if (this.editor) {
      buttons.addButton((b) =>
        b.setButtonText("Insert molar mass").onClick(() => this.insert((f, mw) => `${f} (${mw} g/mol)`)),
      );
      buttons.addButton((b) =>
        b
          .setButtonText("Insert formula block")
          .setCta()
          .onClick(() => this.insert((_f, _mw, raw) => "```formula\n" + raw + "\n```\n")),
      );
    }
  }

  private show(out: HTMLElement): void {
    out.empty();
    const parsed = tryParseFormula(this.value);
    if (!this.value.trim()) return;
    if (!parsed) {
      out.setText("Not a formula yet");
      return;
    }
    const head = out.createDiv({ cls: "chem-nb-formula-head" });
    appendFormula(head, hillFormula(parsed.counts) + chargeLabel(parsed.charge));
    out.createDiv({ text: `${formatMolarMass(molarMass(parsed.counts))} g/mol · exact mass ${monoisotopicMass(parsed.counts).toFixed(4)}` });
    out.createDiv({
      cls: "chem-nb-muted",
      text: composition(parsed.counts)
        .map((c) => `${c.element} ${c.percent.toFixed(2)}%`)
        .join(", "),
    });
  }

  private insert(make: (hill: string, mw: string, raw: string) => string): void {
    const parsed = tryParseFormula(this.value);
    if (!parsed || !this.editor) {
      new Notice("Type a formula first");
      return;
    }
    this.editor.replaceSelection(make(hillFormula(parsed.counts), formatMolarMass(molarMass(parsed.counts)), this.value.trim()));
    this.close();
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

export class ChoiceModal extends SuggestModal<string> {
  constructor(app: App, private choices: string[], placeholder: string, private onChoose: (choice: string) => void) {
    super(app);
    this.setPlaceholder(placeholder);
  }
  getSuggestions(query: string): string[] {
    const q = query.toLowerCase();
    return this.choices.filter((c) => c.toLowerCase().includes(q));
  }
  renderSuggestion(value: string, el: HTMLElement): void {
    el.setText(value);
  }
  onChooseSuggestion(item: string): void {
    this.onChoose(item);
  }
}
