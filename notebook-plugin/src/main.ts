import { Editor, MarkdownView, normalizePath, Notice, Plugin, requestUrl, TFile, TFolder } from "obsidian";
import { hillFormula, molarMass, tryParseFormula } from "./chem/formula.ts";
import { formatMolarMass } from "./chem/units.ts";
import { cleanDoi, clockTime, crossrefVars, isoDate, nextId, paperFileName, renderTemplate, safeFileName, type Vars } from "./notes/template.ts";
import { ChemNotebookSettingTab, type ChemNotebookSettings, DEFAULT_SETTINGS } from "./settings.ts";
import { ChoiceModal, FieldsModal, formulaPreview, MolarMassModal, NewExperimentModal } from "./ui/modals.ts";
import { renderFormula, renderHrms } from "./ui/render-analysis.ts";
import { renderCv } from "./ui/render-cv.ts";
import { renderFaradaic } from "./ui/render-faradaic.ts";
import { renderReagents } from "./ui/render-reagents.ts";

const STATUSES = ["planned", "running", "done", "failed", "on hold"];

/** Used when a template note is missing. */
const FALLBACK_TEMPLATES: Record<string, string> = {
  experiment: "---\ntype: experiment\nid: {{id}}\ntitle: {{title}}\ndate: {{date}}\nauthor: {{author}}\nproject: {{project}}\nstatus: planned\ntags:\n  - experiment\naliases:\n  - {{id}}\n---\n# {{id}} · {{title}}\n\n## Procedure\n\n## Results\n",
  project: "---\ntype: project\ncode: {{code}}\nstarted: {{date}}\nstatus: active\ntags:\n  - project\n---\n# {{title}}\n\n## Aim\n{{goal}}\n",
  compound: "---\ntype: compound\nname: {{title}}\nformula: {{formula}}\nmw: {{mw}}\ncas: {{cas}}\ntags:\n  - compound\n---\n# {{title}}\n",
  paper: "---\ntype: paper\ndoi: {{doi}}\ntitle: {{title}}\nauthors: {{authors}}\njournal: {{journal}}\nyear: {{year}}\ntags:\n  - paper\n---\n# {{title}}\n\n{{citation}}\n",
};

const SNIPPETS: Record<string, { name: string; text: string }> = {
  reagents: {
    name: "Insert reagent table",
    text: "```reagents\nscale: 0.50 mmol\nSubstrate | C10H8N2 | 1.0 equiv | limiting\nReagent | 1.2 equiv | 1.6 M\nSolvent | THF | 5 mL | solvent\nProduct | C10H8N2 | product\n```\n",
  },
  hrms: { name: "Insert HRMS calculation", text: "```hrms\nformula: C10H8N2\nion: [M+H]+\nfound: \n```\n" },
  formula: { name: "Insert formula / elemental analysis", text: "```formula\nC10H8N2\nfound: C 76.80, H 5.20, N 17.90\n```\n" },
  cv: {
    name: "Insert voltammogram",
    text: "```cv\nfile: Data/my-cv.csv\nlabel: 1 mM analyte\nfc: 0.000\npeaks: true\n```\n",
  },
  faradaic: {
    name: "Insert Faradaic efficiency",
    text: "```faradaic\ncharge: 10.0 C\nH2 | 2 e | 10 µmol\nproduct | 2 e | 40 µmol\n```\n",
  },
};

export default class ChemNotebookPlugin extends Plugin {
  settings: ChemNotebookSettings = { ...DEFAULT_SETTINGS };

  async onload(): Promise<void> {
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
      callback: () => new MolarMassModal(this.app, this.app.workspace.getActiveViewOfType(MarkdownView)?.editor).open(),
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
              if (status === "done" && !fm.completed) fm.completed = isoDate(new Date());
            });
            new Notice(`Status: ${status}`);
          }).open();
        }
        return true;
      },
    });
    for (const [id, s] of Object.entries(SNIPPETS)) {
      this.addCommand({ id: `insert-${id}`, name: s.name, editorCallback: (editor: Editor) => editor.replaceSelection(s.text) });
    }
  }

  async loadSettings(): Promise<void> {
    this.settings = { ...DEFAULT_SETTINGS, ...((await this.loadData()) ?? {}) };
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  // ---- helpers -----------------------------------------------------------

  private markdownIn(folder: string): TFile[] {
    const prefix = normalizePath(folder) + "/";
    return this.app.vault.getMarkdownFiles().filter((f) => f.path.startsWith(prefix));
  }

  private nextExperimentId(): string {
    const ids: string[] = [];
    for (const f of this.app.vault.getMarkdownFiles()) {
      ids.push(f.basename);
      const id = this.app.metadataCache.getFileCache(f)?.frontmatter?.id;
      if (typeof id === "string") ids.push(id);
    }
    return nextId(ids, this.settings.idPrefix, this.settings.idDigits);
  }

  private async ensureFolder(path: string): Promise<void> {
    const p = normalizePath(path);
    if (!p || p === "/") return;
    const existing = this.app.vault.getAbstractFileByPath(p);
    if (existing instanceof TFolder) return;
    if (existing) throw new Error(`${p} is a file, not a folder`);
    await this.app.vault.createFolder(p);
  }

  private async readTemplate(name: string, fallback: string): Promise<string> {
    const file = this.app.vault.getAbstractFileByPath(normalizePath(`${this.settings.templatesFolder}/${name}.md`));
    if (file instanceof TFile) return this.app.vault.read(file);
    new Notice(`Template "${name}" not found in ${this.settings.templatesFolder}; using a minimal one`);
    return FALLBACK_TEMPLATES[fallback];
  }

  private baseVars(): Vars {
    const now = new Date();
    return { date: isoDate(now), time: clockTime(now), author: this.settings.author };
  }

  /** Creates a note from a template and opens it. */
  private async createNote(folder: string, fileName: string, template: string, vars: Vars): Promise<TFile> {
    await this.ensureFolder(folder);
    let path = normalizePath(`${folder}/${fileName}.md`);
    for (let n = 2; this.app.vault.getAbstractFileByPath(path); n++) path = normalizePath(`${folder}/${fileName} ${n}.md`);
    const file = await this.app.vault.create(path, renderTemplate(template, vars));
    await this.app.workspace.getLeaf(false).openFile(file);
    return file;
  }

  private projectNames(): string[] {
    return this.markdownIn(this.settings.projectsFolder)
      .map((f) => f.basename)
      .sort((a, b) => a.localeCompare(b));
  }

  private experimentTemplates(): string[] {
    const names = this.markdownIn(this.settings.templatesFolder)
      .map((f) => f.basename)
      .filter((n) => /^experiment/i.test(n))
      .sort((a, b) => a.localeCompare(b));
    return names.length ? names : ["Experiment"];
  }

  // ---- commands ----------------------------------------------------------

  newExperiment(): void {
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
          const folder = this.settings.folderPerProject && input.project
            ? `${this.settings.experimentsFolder}/${safeFileName(input.project)}`
            : this.settings.experimentsFolder;
          const vars: Vars = {
            ...this.baseVars(),
            id,
            title: input.title,
            project: input.project ? `[[${input.project}]]` : "",
            project_name: input.project,
          };
          await this.createNote(folder, safeFileName(`${id} ${input.title}`), template, vars);
        } catch (e) {
          new Notice(`Could not create the experiment: ${(e as Error).message}`);
        }
      },
      { project, template: templates.find((t) => /synthesis/i.test(t)) ?? templates[0] },
    ).open();
  }

  newProject(): void {
    new FieldsModal(
      this.app,
      "New project",
      [
        { key: "title", name: "Name", placeholder: "e.g. Electrocatalytic ketone hydrogenation", required: true },
        { key: "code", name: "Short code", placeholder: "e.g. ECH", desc: "Optional; handy in tables." },
        { key: "goal", name: "Aim", placeholder: "One sentence" },
      ],
      "Create",
      async (v) => {
        try {
          const template = await this.readTemplate("Project", "project");
          await this.createNote(this.settings.projectsFolder, safeFileName(v.title), template, { ...this.baseVars(), ...v });
        } catch (e) {
          new Notice(`Could not create the project: ${(e as Error).message}`);
        }
      },
    ).open();
  }

  newCompound(): void {
    new FieldsModal(
      this.app,
      "New compound",
      [
        { key: "title", name: "Name", placeholder: "e.g. [Cp*Ir(bpy)Cl]Cl", required: true },
        { key: "formula", name: "Formula", placeholder: "e.g. C20H23Cl2IrN2 or [Cp*Ir(bpy)Cl]Cl", onInput: formulaPreview },
        { key: "cas", name: "CAS number", placeholder: "optional" },
      ],
      "Create",
      async (v) => {
        try {
          const parsed = tryParseFormula(v.formula || v.title);
          const vars: Vars = {
            ...this.baseVars(),
            title: v.title,
            cas: v.cas,
            formula: parsed ? hillFormula(parsed.counts) : v.formula,
            formula_input: v.formula || (parsed ? v.title : ""),
            mw: parsed ? formatMolarMass(molarMass(parsed.counts)) : "",
          };
          const template = await this.readTemplate("Compound", "compound");
          await this.createNote(this.settings.compoundsFolder, safeFileName(v.title), template, vars);
        } catch (e) {
          new Notice(`Could not create the compound: ${(e as Error).message}`);
        }
      },
    ).open();
  }

  newPaper(): void {
    new FieldsModal(
      this.app,
      "Literature note from DOI",
      [{ key: "doi", name: "DOI or link", placeholder: "10.1021/jacs.... or https://doi.org/...", required: true }],
      "Look up",
      async (v) => {
        const doi = cleanDoi(v.doi);
        if (!doi) {
          new Notice("That doesn't look like a DOI (10.xxxx/...)");
          return;
        }
        let vars: Vars;
        try {
          const res = await requestUrl({ url: `https://api.crossref.org/works/${encodeURIComponent(doi)}`, throw: false });
          if (res.status !== 200) {
            new Notice(res.status === 404 ? `Crossref has no record of ${doi}` : `Crossref answered ${res.status}`);
            return;
          }
          vars = crossrefVars(res.json.message);
        } catch (e) {
          new Notice(`Could not reach Crossref: ${(e as Error).message}`);
          return;
        }
        const existing = this.markdownIn(this.settings.literatureFolder).find(
          (f) => String(this.app.metadataCache.getFileCache(f)?.frontmatter?.doi ?? "").toLowerCase() === doi.toLowerCase(),
        );
        if (existing) {
          new Notice("You already have a note for this paper");
          await this.app.workspace.getLeaf(false).openFile(existing);
          return;
        }
        const template = await this.readTemplate("Paper", "paper");
        await this.createNote(this.settings.literatureFolder, paperFileName(vars), template, { ...this.baseVars(), ...vars });
      },
    ).open();
  }
}
