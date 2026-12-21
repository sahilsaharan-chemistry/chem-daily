---
type: compound
name: "{{title}}"
formula: "{{formula}}"
mw: "{{mw}}"
cas: "{{cas}}"
smiles:
state: solid
storage: glovebox
location:
amount:
supplier:
hazards: []
tags:
  - compound
---
# {{title}}

```formula
{{formula_input}}
found:
```

## Structure
Drop a structure image here, or link a ChemDraw file.

## Handling
- Air / moisture / light sensitivity:
- Stability and decomposition notes:

## Characterization
- ¹H NMR:
- ¹³C{¹H} NMR:
- HRMS / EA:
- E½ (V vs Fc⁺/Fc):

## Made or used in
```dataview
TABLE WITHOUT ID link(file.path, id) AS "ID", title AS "Experiment", status AS "Status", yield AS "Yield (%)"
FROM [[]]
WHERE type = "experiment"
SORT id DESC
```
