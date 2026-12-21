---
type: dashboard
---
# Compounds

New compound: command palette → *Chem Notebook: New compound* (the formula fills in the molar mass).

## Inventory
```dataview
TABLE WITHOUT ID file.link AS "Compound", formula AS "Formula", mw AS "MW", amount AS "Amount", storage AS "Storage", location AS "Location", cas AS "CAS"
FROM "Compounds"
WHERE type = "compound"
SORT file.name ASC
```

## In the glovebox
```dataview
LIST amount
FROM "Compounds"
WHERE type = "compound" AND storage = "glovebox"
SORT file.name ASC
```

## With hazards recorded
```dataview
TABLE WITHOUT ID file.link AS "Compound", hazards AS "Hazards"
FROM "Compounds"
WHERE type = "compound" AND length(hazards) > 0
SORT file.name ASC
```
