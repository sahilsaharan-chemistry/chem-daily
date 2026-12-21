---
type: project
code: "{{code}}"
started: "{{date}}"
status: active
tags:
  - project
---
# {{title}}

> [!abstract] Aim
> {{goal}}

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
- {{date}}: project started.
