---
type: dashboard
---
# Yields and products

Every finished synthesis, sorted by project: a quick substrate-scope or optimization table.

```dataview
TABLE WITHOUT ID project AS "Project", link(file.path, id) AS "ID", title AS "Experiment", product AS "Product", scale_mmol AS "Scale (mmol)", yield AS "Yield (%)", date AS "Date"
FROM "Experiments"
WHERE type = "experiment" AND kind = "synthesis" AND status = "done"
SORT string(project) ASC, id ASC
```

## Failed or abandoned
```dataview
TABLE WITHOUT ID link(file.path, id) AS "ID", title AS "Experiment", project AS "Project", date AS "Date"
FROM "Experiments"
WHERE type = "experiment" AND status = "failed"
SORT id DESC
```
