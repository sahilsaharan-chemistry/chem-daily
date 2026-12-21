import { test } from "node:test";
import assert from "node:assert/strict";
import { parseReagents } from "../src/blocks/reagents.ts";
import { parseFaradaic } from "../src/blocks/faradaic.ts";
import { decimate, findPeaks, niceTicks, parseCvData, parseCvOptions, referencing } from "../src/blocks/cv.ts";
import { cleanDoi, crossrefVars, nextId, paperFileName, renderTemplate, safeFileName, yamlScalar } from "../src/notes/template.ts";

const close = (actual: number | undefined, expected: number, tol: number, msg?: string) =>
  assert.ok(actual !== undefined && Math.abs(actual - expected) <= tol, `${msg ?? ""} expected ${expected}, got ${actual}`);

test("reagent table from equivalents and an explicit scale", () => {
  const t = parseReagents(`
scale: 0.50 mmol
[Cp*IrCl2]2 | 0.5 equiv
bpy | 1.05 equiv
MeOH | 10 mL | solvent
[Cp*Ir(bpy)Cl]Cl | product | 230 mg
`);
  assert.deepEqual(t.messages, []);
  close(t.scaleMol, 0.0005, 1e-12);
  const [dimer, bpy, meoh, prod] = t.rows;
  assert.equal(dimer.formula, "C20H30Cl4Ir2");
  close(dimer.mol, 0.00025, 1e-12);
  close(dimer.mass, 0.19917, 1e-5);
  close(bpy.mass, 0.0820, 1e-4);
  assert.equal(meoh.role, "solvent");
  close(meoh.volume, 0.01, 1e-12);
  assert.equal(meoh.equiv, undefined);
  assert.equal(prod.role, "product");
  close(prod.theoreticalMass, 0.27727, 1e-5);
  close(prod.yieldPct, 82.95, 0.01);
  close(t.concentration, 0.05, 1e-9);
  for (const r of t.rows) assert.deepEqual(r.errors, [], r.name);
});

test("scale from the limiting reagent's mass; mol%, liquids, solutions, purity", () => {
  const t = parseReagents(`
4-bromoanisole | C7H7BrO | 187 mg | limiting
Pd(PPh3)4 | 5 mol% | catalyst
Et3N | 2.0 equiv | 0.726 g/mL
nBuLi | 1.1 equiv | 1.6 M in hexanes
NaH | 60 wt% | 1.2 equiv
THF | 5 mL | solvent
`);
  close(t.scaleMol, 0.187 / 187.036, 1e-9);
  assert.equal(t.scaleFrom, "4-bromoanisole");
  const [arBr, pd, et3n, buli, nah] = t.rows;
  close(arBr.equiv, 1, 1e-9);
  close(pd.equiv, 0.05, 1e-12);
  close(pd.mass, 0.05 * t.scaleMol! * 1155.59, 2e-5);
  close(et3n.volume, (2 * t.scaleMol! * 101.193) / 0.726 / 1e3, 1e-9);
  assert.equal(buli.formula, "C4H9Li");
  assert.equal(buli.isSolution, true);
  close(buli.volume, (1.1 * t.scaleMol!) / 1.6, 1e-9);
  assert.deepEqual(buli.notes, ["in hexanes"]);
  close(nah.mass, (1.2 * t.scaleMol! * 23.998) / 0.6, 1e-6);
  close(t.concentration, t.scaleMol! / 0.005, 1e-9);
});

test("first reagent with an amount sets the scale; mismatched equiv is noted", () => {
  const t = parseReagents(`
substrate | C6H5Br | 1.00 mmol
B2pin2 | 1.5 equiv | 381 mg
KOAc | 3 equiv | 200 mg
`);
  const [, b2pin2, koac] = t.rows;
  assert.equal(t.scaleFrom, "substrate");
  close(t.scaleMol, 0.001, 1e-12);
  close(b2pin2.equiv, 0.381 / 253.94 / 0.001, 1e-9);
  assert.deepEqual(b2pin2.notes, []);
  close(koac.equiv, 0.2 / 98.1423 / 0.001, 1e-4);
  assert.match(koac.notes.join(" "), /2\.04 equiv, not 3/);
  // with only amount + equiv rows, that row anchors the scale
  const u = parseReagents(`B2pin2 | 1.5 equiv | 381 mg\nArBr | 1 equiv`);
  close(u.scaleMol, 0.381 / 253.94 / 1.5, 1e-12);
});

test("markdown-table input and key: value cells", () => {
  const t = parseReagents(`
| reagent | formula | equiv |
| --- | --- | --- |
| Ligand | formula: C10H8N2 | equiv: 1.1 |
scale: 1 mmol
`);
  const lig = t.rows.find((r) => r.name === "Ligand")!;
  close(lig.mass, 0.0011 * 156.188, 1e-6);
});

test("reagent table explains what is missing", () => {
  const t = parseReagents(`
Substrate | 1.0 equiv
Reagent X | 2 equiv
`);
  assert.equal(t.scaleMol, undefined);
  assert.match(t.messages.join(" "), /scale/);
  const u = parseReagents(`
scale: 1 mmol
Mystery solid | 1.2 equiv
Mystery liquid | 150 µL
`);
  assert.match(u.rows[0].errors.join(" "), /g\/mol/);
  assert.match(u.rows[1].errors.join(" "), /density/);
  // a one-letter label is not read as an element
  const v = parseReagents(`scale: 1 mmol\nB | 1 equiv`);
  assert.equal(v.rows[0].formula, undefined);
});

test("Faradaic efficiency", () => {
  const r = parseFaradaic(`
charge: 12.5 C
substrate: 100 µmol | 2 e
cyclohexanol | 2 e | 45.2 µmol
H2 | 2e- | 10.1 µmol
formate | n = 2 | 3.1 mM | 5 mL
`);
  assert.deepEqual(r.messages, []);
  close(r.products[0].fe, 69.78, 0.01);
  close(r.products[1].fe, (2 * 96485.33212 * 10.1e-6 * 100) / 12.5, 1e-9);
  close(r.products[2].mol, 15.5e-6, 1e-12);
  close(r.totalFe, r.products.reduce((s, p) => s + p.fe!, 0), 1e-9);
  close(r.chargeEquiv, 12.5 / (2 * 96485.33212 * 100e-6), 1e-9);
  const cc = parseFaradaic(`current: 2 mA\ntime: 90 min\nH2 | 2 e | 50 µmol`);
  close(cc.charge, 10.8, 1e-9);
  assert.equal(cc.chargeFrom, "current × time");
  const negative = parseFaradaic(`charge: -12.5 C\ncyclohexanol | 2 e | 45.2 µmol`);
  close(negative.products[0].fe, 69.78, 0.01);
  const missing = parseFaradaic(`H2 | 2 e | 50 µmol`);
  assert.match(missing.messages.join(" "), /charge/);
  const bad = parseFaradaic(`charge: 1 C\nH2 | 50 µmol`);
  assert.match(bad.products[0].errors.join(" "), /electrons/);
});

test("CV options", () => {
  const o = parseCvOptions(`
title: Ferrocene in MeCN
file: Data/fc.csv
label: 1 mM Fc
file: [[Data/blank.csv]]
label: blank
fc: 0.452 V
convention: US
area: 0.0707 cm2
peaks: yes
y_unit: mA
`);
  assert.deepEqual(o.errors, []);
  assert.equal(o.traces.length, 2);
  assert.equal(o.traces[1].file, "Data/blank.csv");
  assert.equal(o.traces[0].label, "1 mM Fc");
  assert.equal(o.fc, 0.452);
  assert.equal(o.convention, "US");
  assert.equal(o.area, 0.0707);
  assert.equal(o.peaks, false); // "peaks: yes" came after a file: line
  assert.equal(o.traces[1].peaks, true);
  assert.deepEqual(referencing(o), { offset: -0.452, label: "Fc⁺/Fc" });
  const per = parseCvOptions("file: a.csv\nfile: b.csv\npeaks: true");
  assert.equal(per.peaks, false);
  assert.equal(per.traces[0].peaks, undefined);
  assert.equal(per.traces[1].peaks, true);
  assert.match(parseCvOptions("bogus: 1").errors.join(" "), /unknown option/);
  assert.match(parseCvOptions("").errors.join(" "), /file/);
});

test("reads a CH Instruments text export", () => {
  const chi = `Dec. 21, 2026   10:15:32
Cyclic Voltammetry
File: fc_1mM
Init E (V) = -0.2
High E (V) = 0.8
Scan Rate (V/s) = 0.1

Potential/V, Current/A

-0.200, 1.000e-7
-0.100, 2.000e-7
0.000, -3.500e-6
`;
  const d = parseCvData(chi, { file: "x" });
  assert.deepEqual(Array.from(d.e), [-0.2, -0.1, 0]);
  assert.deepEqual(Array.from(d.i), [1e-7, 2e-7, -3.5e-6]);
  assert.equal(d.xHeader, "Potential/V");
  assert.equal(d.yHeader, "Current/A");
  assert.deepEqual(d.warnings, []);
});

test("reads BioLogic-style columns by name with decimal commas and mA", () => {
  const mpt = `EC-Lab ASCII FILE
Nb header lines : 3
mode\tox/red\tEwe/V\t<I>/mA\tcycle number
2\t1\t0,100\t1,5E-03\t1
2\t1\t0,200\t2,5E-03\t1
`;
  const d = parseCvData(mpt, { file: "x", x: "Ewe/V", y: "<I>/mA" });
  assert.deepEqual(Array.from(d.e), [0.1, 0.2]);
  close(d.i[0], 1.5e-6, 1e-15);
  close(d.i[1], 2.5e-6, 1e-15);
});

test("reads plain two-column data and Gamry curve tables", () => {
  const plain = "0.1 1e-6\n0.2 2e-6\n0.3 3e-6\n";
  const p = parseCvData(plain, { file: "x", yUnit: "A" });
  assert.equal(p.e.length, 3);
  const gamry = `EXPLAIN
CURVE1\tTABLE
\tPt\tT\tVf\tIm\tVu\tOver
\t#\ts\tV vs. Ref.\tA\tV\tbits
\t0\t0.1\t0.500\t1.0E-06\t0\t..........
\t1\t0.2\t0.490\t1.2E-06\t0\t..........
CURVE2\tTABLE
\tPt\tT\tVf\tIm\tVu\tOver
\t#\ts\tV vs. Ref.\tA\tV\tbits
\t0\t0.3\t0.480\t1.4E-06\t0\t..........
`;
  const g = parseCvData(gamry, { file: "x", x: "Vf", y: "Im" });
  assert.deepEqual(Array.from(g.e), [0.5, 0.49, 0.48]);
  close(g.i[2], 1.4e-6, 1e-15);
});

test("peaks, ticks and decimation", () => {
  const e = [0, 0.2, 0.4, 0.6, 0.4, 0.2, 0];
  const i = [0, 1, 3, 2, -2, -3.5, 0];
  const p = findPeaks(e, i, "IUPAC")!;
  assert.equal(p.epa, 0.4);
  assert.equal(p.epc, 0.2);
  close(p.eHalf, 0.3, 1e-12);
  close(p.dEp, 0.2, 1e-12);
  const us = findPeaks(e, i, "US")!;
  assert.equal(us.epa, 0.2);
  assert.deepEqual(niceTicks(-0.43, 0.52), [-0.4, -0.2, 0, 0.2, 0.4]);
  assert.deepEqual(niceTicks(0, 10, 6), [0, 2, 4, 6, 8, 10]);
  assert.deepEqual(niceTicks(-23, 29, 6), [-20, -10, 0, 10, 20]);
  assert.deepEqual(niceTicks(-0.3, 0.5, 7), [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4, 0.5]);
  assert.equal(decimate(10, 20).length, 10);
  const d = decimate(10000, 1000);
  assert.ok(d.length <= 1001 && d[0] === 0 && d[d.length - 1] === 9999);
});

test("YAML scalars and template filling", () => {
  assert.equal(yamlScalar("EX-001"), "EX-001");
  assert.equal(yamlScalar("2026-12-21"), "2026-12-21");
  assert.equal(yamlScalar("156.19"), "156.19");
  assert.equal(yamlScalar("Synthesis of Cp*Ir(bpy)Cl"), '"Synthesis of Cp*Ir(bpy)Cl"');
  assert.equal(yamlScalar("[[Hydrogenation]]"), '"[[Hydrogenation]]"');
  assert.equal(yamlScalar("yes"), '"yes"');
  assert.equal(yamlScalar('Title: "quoted"'), '"Title: \\"quoted\\""');
  const out = renderTemplate(
    `---
id: {{id}}
title: {{title}}
project: {{project}}
note: started {{date}} by {{author}}
aliases:
  - {{id}}
other: {{unknown}}
---
# {{id}} · {{title}}
Project: {{project}}
`,
    { id: "EX-004", title: "Cp*Ir(bpy)Cl: take 2", project: "[[Hydrogenation]]", date: "2026-12-21", author: "SS" },
  );
  assert.equal(
    out,
    `---
id: EX-004
title: "Cp*Ir(bpy)Cl: take 2"
project: "[[Hydrogenation]]"
note: started 2026-12-21 by SS
aliases:
  - EX-004
other: {{unknown}}
---
# EX-004 · Cp*Ir(bpy)Cl: take 2
Project: [[Hydrogenation]]
`,
  );
  assert.equal(renderTemplate("no frontmatter {{x}}", { x: "y" }), "no frontmatter y");
  assert.equal(renderTemplate("---\ncas: {{cas}}\n---\n", { cas: "" }), "---\ncas:\n---\n");
  // quoted placeholders (templates stay valid YAML) are re-quoted only when needed
  assert.equal(
    renderTemplate('---\nid: "{{id}}"\ntitle: "{{title}}"\nproject: "{{project}}"\nauthor: "{{author}}"\naliases:\n  - "{{id}}"\n---\n', {
      id: "EX-004",
      title: 'Ir "dimer": take 2',
      project: "[[P]]",
      author: "",
    }),
    '---\nid: EX-004\ntitle: "Ir \\"dimer\\": take 2"\nproject: "[[P]]"\nauthor:\naliases:\n  - EX-004\n---\n',
  );
});

test("IDs and file names", () => {
  assert.equal(nextId(["EX-001", "EX-012 Something", "XY-099", "EX-7"], "EX", 3), "EX-013");
  assert.equal(nextId([], "SS", 4), "SS-0001");
  assert.equal(nextId(["A.B-002"], "A.B", 3), "A.B-003");
  assert.equal(safeFileName("EX-004 Cp*Ir(bpy)Cl: synthesis?"), "EX-004 CpIr(bpy)Cl- synthesis");
  assert.equal(safeFileName("  ...  "), "Untitled");
  assert.ok(safeFileName("a ".repeat(100)).length <= 80);
});

test("DOI and Crossref metadata", () => {
  assert.equal(cleanDoi("https://doi.org/10.1021/jacs.4c01234."), "10.1021/jacs.4c01234");
  assert.equal(cleanDoi("doi:10.1002/anie.202400001"), "10.1002/anie.202400001");
  assert.equal(cleanDoi("not a doi"), undefined);
  const v = crossrefVars({
    DOI: "10.1021/jacs.4c01234",
    title: ["Electrocatalytic <i>hydrogenation</i> of ketones"],
    "container-title": ["Journal of the American Chemical Society"],
    "short-container-title": ["J. Am. Chem. Soc."],
    author: [
      { given: "Ana-Maria", family: "Lopez" },
      { given: "J. K.", family: "Smith" },
    ],
    issued: { "date-parts": [[2023, 12]] },
    "published-print": { "date-parts": [[2024, 5]] },
    volume: "146",
    issue: "20",
    page: "13900-13910",
    abstract: "<jats:title>Abstract</jats:title><jats:p>We report &amp; show.</jats:p>",
  });
  assert.equal(v.title, "Electrocatalytic hydrogenation of ketones");
  assert.equal(v.year, "2024");
  assert.equal(v.first_author, "Lopez");
  assert.equal(v.abstract, "We report & show.");
  assert.equal(
    v.citation,
    "Lopez, A.-M.; Smith, J. K. Electrocatalytic hydrogenation of ketones. *J. Am. Chem. Soc.* **2024**, *146* (20), 13900-13910. https://doi.org/10.1021/jacs.4c01234",
  );
  assert.equal(paperFileName(v), "Lopez 2024 Electrocatalytic hydrogenation of ketones");
});
