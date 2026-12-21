---
type: project
code: IRB
started: 2026-12-14
status: active
tags:
  - project
  - example
---
# Example - Ir bipyridine complexes

> [!example] Example project
> This project and its notes (EX-001 to EX-003, the compounds and the files in `Data/`) show how the notebook fits together. All numbers in them are made up or simulated. Delete them when you start your own work.

> [!abstract] Aim
> Make [Cp*Ir(bpy)Cl]Cl, reference the electrochemistry to ferrocene, and test it as a precatalyst for electrocatalytic ketone hydrogenation.

## Background
Key papers (make them with *Chem Notebook: New literature note from DOI*):
- 

## Experiments
```dataview
TABLE WITHOUT ID link(file.path, id) AS "ID", title AS "Experiment", kind AS "Kind", status AS "Status", product AS "Product", yield AS "Yield (%)", date AS "Date"
FROM [[]]
WHERE type = "experiment"
SORT id ASC
```

## Open tasks
```dataview
TASK
FROM [[]]
WHERE !completed
GROUP BY file.link
```

## Notes and decisions
- 2026-12-14: project started.
- 2026-12-17: Fc⁺/Fc sits at +0.090 V vs our Ag/AgNO₃ reference ([[EX-002]]); all potentials from now on are reported vs Fc⁺/Fc.
