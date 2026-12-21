---
type: experiment
kind: electrochemistry
id: "{{id}}"
title: "{{title}}"
date: "{{date}}"
author: "{{author}}"
project: "{{project}}"
status: planned
technique: CV
analyte:
solvent: MeCN
electrolyte: 0.1 M [nBu4N][PF6]
working_electrode: glassy carbon (3 mm)
counter_electrode: Pt wire
reference_electrode: Ag/AgNO3 (0.01 M in MeCN)
e_half_vs_fc:
potential_v:
charge_c:
fe_percent:
tags:
  - experiment
  - electrochemistry
aliases:
  - "{{id}}"
---
# {{id}} · {{title}}

> [!abstract] Aim
> What this measurement should tell you.

## Cell and solutions
| Item | Details |
| ---- | ------- |
| Cell | single compartment / H-cell (frit) — volume |
| Working electrode | polishing (alumina 0.05 µm), area |
| Counter electrode |  |
| Reference electrode | filling solution, last checked |
| Atmosphere | N2 / Ar sparge, glovebox |
| iR compensation | % / Ru = Ω |

```reagents
volume: 5 mL
[nBu4N][PF6] | 0.10 M | 5 mL | electrolyte
Analyte | C10H8N2 | 1.0 mM | 5 mL
Ferrocene | FeCp2 | 1.0 mM | 5 mL | standard
MeCN | 5 mL | solvent
```

## Referencing
Record a CV of ferrocene in the same electrolyte (or add it at the end) and put its E½ vs. your reference in `fc:` below; the plot then reads vs Fc⁺/Fc.

## Cyclic voltammetry
Export each scan from the potentiostat as text/CSV into `Data/` and list it here (one `file:` line per trace).

```cv
title: CV, 100 mV/s
file: Data/{{id}} blank.csv
label: electrolyte only
file: Data/{{id}} analyte.csv
label: 1 mM analyte
fc: 0.000
peaks: true
```

| Scan rate (mV/s) | File | Notes |
| ---------------- | ---- | ----- |
| 100 |  |  |

## Controlled-potential electrolysis
- Potential: — V vs Fc⁺/Fc, time: —, stirring:
- Charge passed (from the potentiostat):

```faradaic
charge: 10.0 C
substrate: 100 µmol | 2 e
H2 | 2 e | 0 µmol
Product | 2 e | 0 µmol
```

## Product analysis
GC/NMR quantification, internal standard, calibration file:

## Conclusion and next steps
- [ ] 
