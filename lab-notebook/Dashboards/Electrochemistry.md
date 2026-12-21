---
type: dashboard
---
# Electrochemistry

## All measurements
```dataview
TABLE WITHOUT ID link(file.path, id) AS "ID", technique AS "Technique", analyte AS "Analyte", electrolyte AS "Electrolyte", solvent AS "Solvent", e_half_vs_fc AS "E½ (V vs Fc⁺/Fc)", status AS "Status"
FROM "Experiments"
WHERE type = "experiment" AND kind = "electrochemistry"
SORT id DESC
```

## Electrolyses
```dataview
TABLE WITHOUT ID link(file.path, id) AS "ID", analyte AS "Catalyst / analyte", potential_v AS "E applied (V vs ref.)", charge_c AS "Charge (C)", fe_percent AS "FE main product (%)", working_electrode AS "Working electrode"
FROM "Experiments"
WHERE type = "experiment" AND kind = "electrochemistry" AND (technique = "CPE" OR technique = "CPC" OR charge_c)
SORT id DESC
```

## Reference electrode checks
Ferrocene measurements, newest first: watch for drift in the reference.
```dataview
TABLE WITHOUT ID link(file.path, id) AS "ID", date AS "Date", reference_electrode AS "Reference electrode"
FROM "Experiments"
WHERE type = "experiment" AND kind = "electrochemistry" AND contains(lower(string(analyte)), "ferrocene")
SORT date DESC
```
