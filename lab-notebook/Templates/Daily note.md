---
type: journal
tags:
  - journal
---
# {{date:dddd, D MMMM YYYY}}

## Plan
- [ ] 

## Instrument time / samples submitted
- 

## Experiments touched today
```dataview
TABLE WITHOUT ID link(file.path, id) AS "ID", title AS "Experiment", status AS "Status"
FROM "Experiments"
WHERE file.mday = this.file.day OR date = this.file.day
SORT id ASC
```

## Notes
