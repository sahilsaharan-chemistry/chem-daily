import { test } from "node:test";
import assert from "node:assert/strict";
import {
  composition,
  formulaPieces,
  hillFormula,
  molarMass,
  monoisotopicMass,
  parseFormula,
  ABBREVIATIONS,
} from "../src/chem/formula.ts";
import { computeHrms, hrmsSentence, parseIon } from "../src/chem/hrms.ts";
import { formatAmount, formatEquiv, formatMass, formatMolarMass, formatVolume, parseQuantity, sig } from "../src/chem/units.ts";

const hill = (f: string) => hillFormula(parseFormula(f).counts);
const close = (actual: number, expected: number, tol: number, msg?: string) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${msg ?? ""} expected ${expected}, got ${actual}`);

test("element formulas in Hill order", () => {
  assert.equal(hill("C20H24Cl2IrN2"), "C20H24Cl2IrN2");
  assert.equal(hill("H2O"), "H2O");
  assert.equal(hill("NaCl"), "ClNa"); // no carbon: alphabetical
  assert.equal(hill("CuSO4"), "CuO4S");
  assert.equal(hill("CH3CH2OH"), "C2H6O");
  assert.equal(hill("Co"), "Co");
  assert.equal(hill("CO"), "CO");
  assert.equal(hill("CDCl3"), "CCl3D");
});

test("brackets, dimers and charges", () => {
  assert.equal(hill("Fe(C5H5)2"), "C10H10Fe");
  assert.equal(hill("Mn(CO)5Br"), "C5BrMnO5");
  assert.equal(hill("{[Cu(NH3)4]}SO4"), "CuH12N4O4S");
  const ru = parseFormula("[Ru(bpy)3]2+");
  assert.equal(hillFormula(ru.counts), "C30H24N6Ru");
  assert.equal(ru.charge, 2);
  const ion = parseFormula("C25H20Cl2N3+");
  assert.equal(hillFormula(ion.counts), "C25H20Cl2N3");
  assert.equal(ion.charge, 1);
  assert.equal(parseFormula("[PF6]-").charge, -1);
  assert.equal(parseFormula("SO4^2-").charge, -2);
  assert.equal(parseFormula("Fe³⁺").charge, 3);
  assert.equal(parseFormula("C₆H₁₂O₆").counts.C, 6);
});

test("ligand and group abbreviations", () => {
  assert.equal(hill("[Cp*IrCl2]2"), "C20H30Cl4Ir2");
  assert.equal(hill("[Cp*Ir(bpy)Cl]Cl"), "C20H23Cl2IrN2");
  assert.equal(hill("FeCp2"), "C10H10Fe");
  assert.equal(hill("Pd(PPh3)4"), "C72H60P4Pd");
  assert.equal(hill("Ni(cod)2"), "C16H24Ni");
  assert.equal(hill("Pd2(dba)3"), "C51H42O3Pd2");
  assert.equal(hill("[nBu4N][PF6]"), "C16H36F6NP");
  assert.equal(hill("NBu4PF6"), "C16H36F6NP");
  assert.equal(hill("NaBArF4"), "C32H12BF24Na");
  assert.equal(hill("Cu(OTf)2"), "C2CuF6O6S2");
  assert.equal(hill("LiNTf2"), "C2F6LiNO4S2");
  assert.equal(hill("HBpin"), "C6H13BO2");
  assert.equal(hill("MeCN"), "C2H3N");
  assert.equal(hill("Et2O"), "C4H10O");
  assert.equal(hill("AcOH"), "C2H4O2");
  assert.equal(hill("Pd(OAc)2"), "C4H6O4Pd");
  assert.equal(hill("TsCl"), "C7H7ClO2S");
  assert.equal(hill("SnBu3Cl"), "C12H27ClSn");
  assert.equal(hill("Ru(bpy)3Cl2"), "C30H24Cl2N6Ru");
  assert.equal(hill("Cp2ZrCl2"), "C10H10Cl2Zr");
});

test("tBu / iPr after an element symbol", () => {
  assert.equal(hill("PtBu3"), "C12H27P"); // P(tBu)3, not Pt + Bu3
  assert.equal(hill("Pd(PtBu3)2"), "C24H54P2Pd");
  assert.equal(hill("LiNiPr2"), "C6H14LiN"); // LDA
  assert.equal(hill("Ni(cod)2"), "C16H24Ni"); // Ni unaffected
  assert.equal(hill("Pt(PPh3)4"), "C72H60P4Pt"); // Pt unaffected
  assert.equal(hill("SiiPr3Cl"), "C9H21ClSi");
});

test("hydrates and solvates", () => {
  assert.equal(hill("CuSO4·5H2O"), "CuH10O9S");
  assert.equal(hill("CuSO4.5H2O"), "CuH10O9S");
  assert.equal(hill("CuSO4*5H2O"), "CuH10O9S");
  assert.equal(hill("C20H24Cl2IrN2·0.5CH2Cl2"), "C20.5H25Cl3IrN2");
  assert.equal(hill("C20H24Cl2IrN2 · 0.5 CH2Cl2"), "C20.5H25Cl3IrN2");
  assert.equal(hill("2H2O"), "H4O2");
});

test("every abbreviation expands to known elements", () => {
  for (const key of Object.keys(ABBREVIATIONS)) {
    const counts = parseFormula(key).counts;
    assert.ok(Object.keys(counts).length > 0, key);
  }
});

test("errors are explained", () => {
  assert.throws(() => parseFormula("Xx2"), /unknown element|unexpected/);
  assert.throws(() => parseFormula("C6H6)"), /unmatched/);
  assert.throws(() => parseFormula("(C6H5"), /missing/);
  assert.throws(() => parseFormula("c6h6"), /capital/);
  assert.throws(() => parseFormula(""), /empty/);
  assert.throws(() => parseFormula("H0"), /count of 0/);
});

test("molar masses use IUPAC standard atomic weights", () => {
  close(molarMass(parseFormula("C10H8N2").counts), 156.188, 0.001, "bpy");
  close(molarMass(parseFormula("[Cp*IrCl2]2").counts), 796.694, 0.001, "dimer");
  close(molarMass(parseFormula("FeCp2").counts), 186.035, 0.001, "ferrocene");
  close(molarMass(parseFormula("H2O").counts), 18.015, 0.001, "water");
});

test("monoisotopic masses match molmass", () => {
  close(monoisotopicMass(parseFormula("C25H20Cl2N3").counts), 432.103428, 2e-6);
  close(monoisotopicMass(parseFormula("C20H23ClIrN2").counts), 519.1179, 1e-4);
  close(monoisotopicMass(parseFormula("C6H12O6").counts), 180.063388, 2e-6);
  close(monoisotopicMass(parseFormula("C10H10Fe").counts), 186.013186, 2e-6);
  close(monoisotopicMass(parseFormula("C72H60P4Pd").counts), 1154.26803, 2e-5);
});

test("composition for elemental analysis", () => {
  const comp = composition(parseFormula("C10H8N2").counts);
  assert.deepEqual(
    comp.map((c) => c.element),
    ["C", "H", "N"],
  );
  close(comp[0].percent, 76.9, 0.01);
  close(comp[1].percent, 5.16, 0.01);
  close(comp[2].percent, 17.94, 0.01);
});

test("formula display pieces", () => {
  assert.deepEqual(formulaPieces("C20H24IrN2+"), [
    { text: "C", kind: "text" },
    { text: "20", kind: "sub" },
    { text: "H", kind: "text" },
    { text: "24", kind: "sub" },
    { text: "IrN", kind: "text" },
    { text: "2", kind: "sub" },
    { text: "+", kind: "sup" },
  ]);
  const solvate = formulaPieces("CuSO4·5H2O");
  assert.deepEqual(
    solvate.map((p) => p.kind),
    ["text", "sub", "text", "text", "text", "sub", "text"],
  );
});

test("ion descriptions", () => {
  assert.equal(parseIon("[M+H]+").label, "[M+H]+");
  assert.equal(parseIon("[M + Na]+").label, "[M+Na]+");
  assert.equal(parseIon("[2M+Na]+").multiplier, 2);
  assert.equal(parseIon("[M+2H]2+").charge, 2);
  assert.equal(parseIon("[M-H]-").charge, -1);
  assert.equal(parseIon("[M−Cl]⁺").label, "[M-Cl]+");
  assert.equal(parseIon("M+").label, "[M]+");
  assert.equal(parseIon("M+•").label, "[M]+");
  assert.equal(parseIon("M+H+").label, "[M+H]+");
  assert.throws(() => parseIon("[M+H]"), /charge/);
  assert.throws(() => parseIon("[X+H]+"), /start with M/);
});

test("HRMS calculated m/z", () => {
  const h = computeHrms("C25H19Cl2N3", "[M+H]+", "432.1053");
  assert.equal(h.ionFormula, "C25H20Cl2N3");
  assert.equal(h.mz.toFixed(4), "432.1029");
  close(h.ppm!, 5.58, 0.05);
  assert.equal(
    hrmsSentence(h),
    "HRMS (ESI) m/z: [M+H]+ calcd for C25H20Cl2N3+ 432.1029; found 432.1053.",
  );
  assert.equal(computeHrms("C6H12O6", "[M+Na]+").mz.toFixed(4), "203.0526");
  assert.equal(computeHrms("C6H12O6", "[M-H]-").mz.toFixed(4), "179.0561");
  const ir = computeHrms("[Cp*Ir(bpy)Cl]Cl", "[M-Cl]+");
  assert.equal(ir.ionFormula, "C20H23ClIrN2");
  close(ir.mz, 519.117352, 2e-5);
  const ru = computeHrms("[Ru(bpy)3]2+");
  assert.equal(ru.ion.label, "[M]2+");
  close(ru.mz, 285.054744, 2e-6);
  assert.throws(() => computeHrms("C6H6", "[M-Cl]+"), /too few Cl/);
  assert.throws(() => computeHrms("C6H6"), /ion/);
});

test("quantities", () => {
  assert.deepEqual(parseQuantity("12.5 mg"), { value: 0.0125, kind: "mass", rest: "" });
  assert.equal(parseQuantity("250 µL")!.value, 250e-6);
  assert.equal(parseQuantity("250 uL")!.value, 250e-6);
  assert.equal(parseQuantity("1.6 M in hexanes")!.rest, "in hexanes");
  assert.equal(parseQuantity("5 mol%")!.value, 0.05);
  assert.equal(parseQuantity("5 mol %")!.kind, "equiv");
  assert.equal(parseQuantity("1.2 equiv")!.value, 1.2);
  assert.equal(parseQuantity("1.2 eq.")!.value, 1.2);
  assert.equal(parseQuantity("0.789 g/mL")!.kind, "density");
  assert.equal(parseQuantity("60 wt%")!.value, 0.6);
  assert.equal(parseQuantity("2 mmol")!.value, 0.002);
  assert.equal(parseQuantity("25 C", ["mass", "volume"]), undefined);
  assert.equal(parseQuantity("hello"), undefined);
  assert.equal(parseQuantity("5 Mx"), undefined);
});

test("number formatting", () => {
  assert.equal(sig(0.5), "0.500");
  assert.equal(sig(199.17), "199");
  assert.equal(sig(82.0), "82.0");
  assert.equal(formatMass(0.19917), "199 mg");
  assert.equal(formatMass(1.2345), "1.23 g");
  assert.equal(formatMass(0.00085), "850 µg");
  assert.equal(formatVolume(0.000344), "344 µL");
  assert.equal(formatVolume(0.01), "10.0 mL");
  assert.equal(formatAmount(0.0005), "0.500 mmol");
  assert.equal(formatAmount(0.0000452), "45.2 µmol");
  assert.equal(formatEquiv(1.05), "1.05");
  assert.equal(formatEquiv(0.05), "0.050");
  assert.equal(formatEquiv(10), "10.00");
  assert.equal(formatMolarMass(molarMass(parseFormula("[Cp*Ir(bpy)Cl]Cl").counts)), "554.54");
  assert.equal(formatMolarMass(molarMass(parseFormula("FeCp2").counts)), "186.04");
  assert.equal(formatMolarMass(156.188), "156.19");
});
