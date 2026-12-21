---
type: experiment
kind: electrochemistry
id: EX-002
title: Ferrocene CV for referencing
date: 2026-12-17
author: Example
project: "[[Example - Ir bipyridine complexes]]"
status: done
completed: 2026-12-17
technique: CV
analyte: "[[Ferrocene]]"
solvent: MeCN
electrolyte: 0.1 M [nBu4N][PF6]
working_electrode: glassy carbon (3 mm)
counter_electrode: Pt wire
reference_electrode: Ag/AgNO3 (0.01 M in MeCN)
e_half_vs_fc: 0
tags:
  - experiment
  - electrochemistry
  - example
aliases:
  - EX-002
---
# EX-002 · Ferrocene CV for referencing

> [!example] Example note: the voltammograms are **simulated** (see the header of each file in `Data/`), not measurements.

> [!abstract] Aim
> Find E½ of Fc⁺/Fc against our Ag/AgNO₃ reference so later potentials can be reported vs Fc⁺/Fc.

## Cell and solutions
| Item | Details |
| ---- | ------- |
| Cell | single compartment, 5 mL |
| Working electrode | 3 mm glassy carbon, polished with 0.05 µm alumina |
| Counter electrode | Pt wire |
| Reference electrode | Ag/AgNO₃ (0.01 M in MeCN with 0.1 M [nBu4N][PF6]) |
| Atmosphere | N₂ sparge, 5 min |

```reagents
volume: 5 mL
[nBu4N][PF6] | 0.10 M | 5 mL | electrolyte
Ferrocene | FeCp2 | 1.0 mM | 5 mL
MeCN | 5 mL | solvent
```

## Cyclic voltammetry
```cv
title: Example: simulated CV of ferrocene, 100 mV/s
file: Data/EX-002 ferrocene (simulated).csv
label: 1 mM ferrocene (simulated)
peaks: true
file: Data/EX-002 blank (simulated).csv
label: electrolyte only (simulated)
reference: Ag/AgNO3
```

## Result
E½(Fc⁺/Fc) = +0.090 V vs Ag/AgNO₃, ΔEp = 71 mV (reversible, close to the 59 mV ideal once uncompensated resistance is included). Use `fc: 0.090` in later `cv` blocks.

## Conclusion and next steps
- [ ] Re-check the reference against ferrocene every week
