---
type: experiment
kind: electrochemistry
id: EX-003
title: CPE of acetophenone with Ir-bpy-Cl
date: 2026-12-18
author: Example
project: "[[Example - Ir bipyridine complexes]]"
status: running
technique: CPE
analyte: "[[Ir-bpy-Cl]]"
solvent: MeCN
electrolyte: 0.1 M [nBu4N][PF6]
working_electrode: carbon cloth (1 cm2)
counter_electrode: Pt mesh (fritted compartment)
reference_electrode: Ag/AgNO3 (0.01 M in MeCN)
potential_v: -1.60
charge_c: 15.0
fe_percent: 61.7
tags:
  - experiment
  - electrochemistry
  - example
aliases:
  - EX-003
---
# EX-003 · CPE of acetophenone with Ir-bpy-Cl

> [!example] Example note: the conditions and numbers are illustrative, not a real record.

> [!abstract] Aim
> Test [[Ir-bpy-Cl]] (from [[EX-001]]) as a precatalyst for electrocatalytic hydrogenation of acetophenone, and see how much charge goes to H₂.

## Cell and solutions
| Item | Details |
| ---- | ------- |
| Cell | H-cell, glass frit, 10 mL per side |
| Working electrode | carbon cloth, 1 cm² geometric |
| Counter electrode | Pt mesh, 0.1 M [nBu4N][PF6] + 0.1 M Et₃N in MeCN |
| Atmosphere | N₂, headspace sampled by GC at the end |

```reagents
volume: 10 mL
Acetophenone | C8H8O | 100 µmol | 0.975 g/mL | limiting
[Cp*Ir(bpy)Cl]Cl | 2 mol% | catalyst
[nBu4N][PF6] | 0.10 M | 10 mL | electrolyte
Phenol | C6H6O | 10 equiv | acid
MeCN | 10 mL | solvent
1,3,5-trimethoxybenzene | C9H12O3 | 0.5 equiv | standard
```

## Controlled-potential electrolysis
- Potential: −1.60 V vs Ag/AgNO₃ = −1.69 V vs Fc⁺/Fc (Fc⁺/Fc at +0.090 V, [[EX-002]]), 3 h, stirred.
- Charge passed: 15.0 C.

```faradaic
charge: 15.0 C
substrate: 100 µmol | 2 e
1-phenylethanol | 2 e | 48.0 µmol
H2 | 2 e | 22.5 µmol
pinacol | 2 e | 3.0 µmol
```

## Product analysis
1-Phenylethanol and pinacol by ¹H NMR against 1,3,5-trimethoxybenzene; H₂ by GC of the headspace (calibration curve, example).

## Conclusion and next steps
- [ ] Repeat without catalyst (background reduction on carbon cloth)
- [ ] Repeat at −1.50 V to see if less H₂ forms
