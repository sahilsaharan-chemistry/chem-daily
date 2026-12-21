---
type: guide
---
# Chemistry lab notebook

An electronic lab notebook for synthetic and electrochemistry work, kept as plain Markdown files in this folder. It runs in [Obsidian](https://obsidian.md) with two plugins that ship with the vault: **Dataview** (tables of your notes) and **Chem Notebook** (the chemistry tools below).

> [!tip] First time
> 1. When Obsidian asks whether you trust this vault's author, choose **Trust author and enable plugins**.
> 2. Settings → **Chem Notebook**: enter your name and an ID prefix (your initials, e.g. `AC` gives experiments AC-001, AC-002, …).
> 3. Look through the example project, [[Example - Ir bipyridine complexes]], then delete it together with EX-001 to EX-003, the three compounds and the files in `Data/`.

## Daily use
| To… | Do this |
| --- | ------- |
| Start an experiment | Flask icon in the left ribbon, or Ctrl/Cmd+P → *New experiment*. It gets the next ID, a template (synthesis, electrochemistry, general) and a link to its project. |
| Start a project | Ctrl/Cmd+P → *New project* |
| Add a compound to the inventory | Ctrl/Cmd+P → *New compound* (the formula fills in the molar mass) |
| File a paper | Ctrl/Cmd+P → *New literature note from DOI* (title, authors and an ACS-style citation come from Crossref) |
| Change an experiment's status | Ctrl/Cmd+P → *Set experiment status* (planned, running, done, failed, on hold) |
| Weigh something | Ctrl/Cmd+P → *Molar mass calculator* |
| Keep a day log | Ctrl/Cmd+P → *Open today's daily note* (in `Journal/`) |
| See everything open | [[Lab dashboard]], [[Electrochemistry]], [[Compounds]], [[Yields and products]] |

## The chemistry blocks
Type these as fenced code blocks in any note (or Ctrl/Cmd+P → *Insert …*). They recalculate as you type.

### `reagents`: stoichiometry table
````
```reagents
4-bromoanisole | C7H7BrO | 187 mg | limiting
nBuLi | 1.1 equiv | 1.6 M in hexanes
B(OiPr)3 | 1.5 equiv | 0.815 g/mL
THF | 5 mL | solvent
4-methoxyphenylboronic acid | C7H9BO3 | product | 120 mg
```
````
One line per reagent: the name, then cells in any order separated by `|`:
- **Amount**: `1.2 equiv`, `5 mol%`, or a quantity you used (`187 mg`, `150 µL`, `0.50 mmol`).
- **Formula** (`C10H8N2`) or **molar mass** (`156.19 g/mol`). If the name is itself a formula (`bpy`, `MeOH`, `[Cp*IrCl2]2`), it is used.
- **Density** `0.726 g/mL` for neat liquids, **concentration** `1.6 M` for solutions, **purity** `60 wt%` (NaH in oil).
- **Role**: `limiting`, `catalyst`, `ligand`, `additive`, `base`, `acid`, `electrolyte`, `standard`, `solvent`, `product`.

The scale (1.00 equiv) is the `scale:` line, or else the reagent marked `limiting`, or else the first reagent with an amount. A `product` line with the mass you isolated gives the yield. Catalysts usually go in as `5 mol%`. Solvent volumes (or `volume: 10 mL`) give the concentration. **Copy table** gives a Markdown table for reports.

### `formula`: molar mass and elemental analysis
````
```formula
C20H24Cl2IrN2·0.5CH2Cl2
found: C 42.10, H 4.31, N 4.85
```
````
Molar mass, exact mass, composition and the "Anal. Calcd for … Found: …" sentence. Differences above ±0.4% are flagged.

### `hrms`: calculated m/z
````
```hrms
formula: C25H19Cl2N3
ion: [M+H]+
found: 432.1053
```
````
`formula` is the neutral molecule M (or write a charged formula such as `[Ru(bpy)3]2+` and leave out `ion`). Ions: `[M+H]+`, `[M+Na]+`, `[M+K]+`, `[M+NH4]+`, `[M-Cl]+`, `[M-H]-`, `[2M+Na]+`, `[M+2H]2+`, `M+`. The SI sentence and the ppm error are computed with the electron mass included.

### `cv`: voltammograms from potentiostat files
````
```cv
title: CV, 100 mV/s
file: Data/EX-010 blank.csv
label: electrolyte only
file: Data/EX-010 catalyst.csv
label: 1 mM catalyst
peaks: true
fc: 0.090
```
````
Export your scans as text into `Data/` (drag the file onto the Obsidian window). Reads CH Instruments `.txt`/`.csv`, BioLogic `.mpt` (pick columns with `x: Ewe/V` and `y: <I>/mA`), Gamry `.DTA` (`x: Vf`, `y: Im`) and any two-column CSV. Options:
- `fc: 0.090`: E½ of Fc⁺/Fc against your reference, so the axis reads vs Fc⁺/Fc. Or `reference: Ag/AgCl` to only label the axis, or `shift: -0.2` to offset.
- `convention: US` for cathodic-positive data (the potential axis is reversed).
- `area: 0.0707 cm2` plots current density.
- `peaks: true` lists Epa, Epc, E½ and ΔEp. Put it under a `file:` line to do this for that file only.
- `y_unit: mA` (or `µA`) when the file's header doesn't give the current unit.

### `faradaic`: Faradaic efficiency
````
```faradaic
charge: 15.0 C
substrate: 100 µmol | 2 e
1-phenylethanol | 2 e | 48.0 µmol
H2 | 2 e | 22.5 µmol
formate | 2 e | 3.1 mM | 5 mL
```
````
FE = n·F·amount / charge for each product, plus the total. For a constant-current run write `current: 2 mA` and `time: 90 min` instead of `charge`.

### Formulas the tools understand
Brackets, dimers, charges and solvates: `[Cp*IrCl2]2`, `[Ru(bpy)3]2+`, `CuSO4·5H2O`, `C20H24Cl2IrN2·0.5CH2Cl2`. Abbreviations: Me, Et, nPr, iPr, Bu, nBu, tBu, Cy, Ph, Bn, Mes, Dipp, Ad, Ac, Bz, Piv, Tf, Ts, Ms, Boc, Cbz, Fmoc, TMS, TES, TBS, TIPS, TBDPS, pin, Cp, Cp*, Ind, Tp, Tp*, cod, nbd, dba, acac, hfac, py, bpy, dtbbpy, phen, tpy, en, tmeda, dppm, dppe, dppp, dppf, dmpe, Xantphos, IMes, SIMes, IPr, SIPr, BArF, THF, DMF, DMSO, DME, DCM, TFA, DMAP, DBU, DIPEA, so `Pd(PPh3)4`, `PtBu3`, `Cu(OTf)2`, `[nBu4N][PF6]` and `HBpin` all work. Molar masses use IUPAC standard atomic weights; exact masses use the most abundant isotope of each element.

## How the notes are organized
| Folder | What's in it |
| ------ | ------------ |
| `Experiments/` | one note per experiment, named by ID |
| `Projects/` | one note per project; lists its experiments and open tasks |
| `Compounds/` | inventory and characterization, linked from the experiments that make or use them |
| `Literature/` | paper notes from DOIs |
| `Journal/` | daily notes |
| `Data/` | spectra, CV exports, photos, ChemDraw files (pasted images land here too) |
| `Templates/` | the note templates; edit them freely. A template whose name starts with "Experiment" appears in the New experiment dialog |
| `Dashboards/` | Dataview tables across the notebook |

Properties at the top of each note (`status`, `yield`, `product`, `nmr`, `hrms`, `e_half_vs_fc`, …) feed the dashboards. Link generously: `[[EX-001]]` works as well as the full file name, and links in properties (`product: "[[Ir-bpy-Cl]]"`) count.

## Good practice
- Write the procedure as you go, with times. Don't tidy afterwards; add a dated note instead.
- Keep raw instrument files in `Data/` with the experiment ID in the file name.
- Back up: keep the vault in a synced folder (OneDrive, Dropbox, iCloud), use Obsidian Sync, or a private git repository. Check what your institution requires for notebooks (retention, witnessing). Export a note with *Export to PDF* when you need a fixed copy.
