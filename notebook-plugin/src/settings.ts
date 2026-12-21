import { App, PluginSettingTab, Setting } from "obsidian";
import type ChemNotebookPlugin from "./main.ts";

export interface ChemNotebookSettings {
  author: string;
  idPrefix: string;
  idDigits: number;
  experimentsFolder: string;
  projectsFolder: string;
  compoundsFolder: string;
  literatureFolder: string;
  templatesFolder: string;
  dataFolder: string;
  folderPerProject: boolean;
}

export const DEFAULT_SETTINGS: ChemNotebookSettings = {
  author: "",
  idPrefix: "EX",
  idDigits: 3,
  experimentsFolder: "Experiments",
  projectsFolder: "Projects",
  compoundsFolder: "Compounds",
  literatureFolder: "Literature",
  templatesFolder: "Templates",
  dataFolder: "Data",
  folderPerProject: false,
};

export class ChemNotebookSettingTab extends PluginSettingTab {
  plugin: ChemNotebookPlugin;

  constructor(app: App, plugin: ChemNotebookPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    const s = this.plugin.settings;
    const save = () => this.plugin.saveSettings();

    new Setting(containerEl).setName("Experiments").setHeading();
    new Setting(containerEl)
      .setName("Your name or initials")
      .setDesc("Written into the author property of new notes.")
      .addText((t) => t.setPlaceholder("e.g. A. Chemist").setValue(s.author).onChange(async (v) => { s.author = v.trim(); await save(); }));
    new Setting(containerEl)
      .setName("Experiment ID prefix")
      .setDesc("IDs are PREFIX-001, PREFIX-002, … Your initials work well (e.g. AC gives AC-001). Changing it starts a new series.")
      .addText((t) => t.setValue(s.idPrefix).onChange(async (v) => { s.idPrefix = v.trim().replace(/[^A-Za-z0-9.]/g, "") || "EX"; await save(); }));
    new Setting(containerEl)
      .setName("Digits in the number")
      .addDropdown((d) => d.addOptions({ "3": "3 (001)", "4": "4 (0001)" }).setValue(String(s.idDigits)).onChange(async (v) => { s.idDigits = parseInt(v, 10); await save(); }));
    new Setting(containerEl)
      .setName("Subfolder per project")
      .setDesc("Put new experiments in Experiments/<project>/ instead of one folder.")
      .addToggle((t) => t.setValue(s.folderPerProject).onChange(async (v) => { s.folderPerProject = v; await save(); }));

    new Setting(containerEl).setName("Folders").setHeading();
    const folder = (name: string, key: keyof ChemNotebookSettings) =>
      new Setting(containerEl).setName(name).addText((t) =>
        t.setValue(String(s[key])).onChange(async (v) => {
          (s as unknown as Record<string, string>)[key] = v.trim().replace(/^\/+|\/+$/g, "") || String(DEFAULT_SETTINGS[key]);
          await save();
        }),
      );
    folder("Experiments", "experimentsFolder");
    folder("Projects", "projectsFolder");
    folder("Compounds", "compoundsFolder");
    folder("Literature", "literatureFolder");
    folder("Templates", "templatesFolder");
    folder("Instrument data", "dataFolder");
  }
}
