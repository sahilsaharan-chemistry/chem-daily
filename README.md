# Chem Daily

A free website that refreshes itself every day with:

- **Papers:** new articles from 136 chemistry journals (ACS, Wiley, Nature, RSC, Elsevier, Cell, Science, Thieme, ChemRxiv, bioRxiv and more), with abstracts, graphical abstracts, journal filters and search.
- **New drugs:** FDA novel approvals (last 12 months) and newly posted industry drug trials from ClinicalTrials.gov, with code-named candidates highlighted.
- **Jobs:** chemistry-related openings from company career boards (Greenhouse, Lever, Ashby, SmartRecruiters) plus Science Careers, Nature Careers, the Chronicle and Chemistry World job boards.
- **My field:** postdocs, industry jobs and faculty openings in electrochemistry & organometallics, matched on each posting's description (edit `sources/my_field.json` to change the field).
- **Internships & fellowships:** chemistry industry internships, with postings that require US citizenship, a "US person" or a security clearance flagged for international (F-1) students; and a hand-checked list of US fellowships open to international PhD students (`sources/fellowships.json`).

Everything comes straight from the original public sources, so the site doesn't depend on any other aggregator.
A GitHub Action runs twice a day, collects the new items, commits them to `docs/data/` and republishes the site on GitHub Pages.

## One-time setup (about 5 minutes)

1. **Repository:** this code lives in a **public** GitHub repository (GitHub Pages is free for public repos).
2. **Turn on Pages:** in the repository go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. **Run it the first time:** open the **Actions** tab, enable workflows if GitHub asks, click **Daily update → Run workflow**.
   The first run takes about 5–10 minutes.
4. **Open your site:** `https://<your-github-username>.github.io/<repository-name>/`. Bookmark it. It updates itself from then on.

## Optional: more jobs and internships from Adzuna and Jooble

Adzuna and Jooble collect postings from thousands of company career sites, including large chemical, pharma and
semiconductor companies whose own career sites can't be read automatically. Both have free developer keys.

1. **Adzuna:** sign up at <https://developer.adzuna.com/>, create an app, and copy its **Application ID** and **Application Key**.
2. **Jooble:** request a key at <https://jooble.org/api/about>.
3. In the repository: **Settings → Secrets and variables → Actions → New repository secret**, and add
   `ADZUNA_APP_ID`, `ADZUNA_APP_KEY` and `JOOBLE_API_KEY` (either service works on its own).
4. Run **Actions → Daily update → Run workflow**. The searches used are in `sources/job_apis.json`.

## How it stays up to date

- `.github/workflows/update.yml` runs at 05:23 and 17:23 UTC every day (GitHub may start scheduled runs a few minutes late).
- Each run commits the new data, which also keeps the repository "active". GitHub pauses scheduled workflows in repositories with no activity for 60 days, and the daily commit prevents that.
- If one journal or job board fails, the rest still update. The **Source status** link at the bottom of the site shows what worked.
- Papers are filed by the day they first appeared, and the site keeps the last 45 days. Your browser remembers your last visit and marks what's new.
- Graphical abstracts are copied once, shrunk to ~20 KB and served from the site (`docs/thumbs`, kept between runs in the Actions cache, not in git).

## Customizing

- `sources/journals.json`: journals (RSS feed URL, or `"kind": "crossref"` with an ISSN). Add or remove entries freely.
- `sources/companies.json`: company career boards (`greenhouse`, `lever`, `ashby`, `smartrecruiters` plus the board's slug).
- `sources/job_feeds.json`: job-board RSS feeds.
- `sources/my_field.json`: the terms that define "My field" and the extra academic-board searches.
- `sources/fellowships.json`: the fellowship list (check eligibility and dates once a year).
- `sources/job_apis.json`: the searches sent to Adzuna and Jooble.
- Job relevance rules are the `INCLUDE`/`EXCLUDE` patterns at the top of `collector/jobs.py`.

## Running it on your own computer

```bash
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
python -m collector.build            # or: python -m collector.build papers jobs
python -m http.server -d docs 8000   # then open http://localhost:8000
```

## Lab notebook for Obsidian

[`lab-notebook/`](lab-notebook) is an electronic lab notebook for synthetic and electrochemistry work, kept as
Markdown files and opened in [Obsidian](https://obsidian.md) (free). Open the folder as a vault and choose
**Trust author and enable plugins**; then read `Start here`.

- **Experiments** get the next ID (EX-001, EX-002, … or your initials) and a template: synthesis, electrochemistry or general.
- **Reagent tables** compute mmol, mass and volume from equivalents, mol%, density, molarity and purity, and the yield of the product.
- **Formulas** with ligand abbreviations (`[Cp*IrCl2]2`, `Pd(PPh3)4`, `[nBu4N][PF6]`, solvates) give the molar mass, exact mass and "Anal. Calcd" text.
- **HRMS** blocks give the calculated m/z for `[M+H]+`, `[M-Cl]+`, `[M]2+` and so on, the ppm error, and the SI sentence.
- **Voltammograms** are plotted straight from CH Instruments, BioLogic, Gamry or CSV exports, referenced to Fc⁺/Fc, with Epa, Epc, E½ and ΔEp.
- **Faradaic efficiencies** of each electrolysis product, from the charge passed.
- **Dashboards** (Dataview) list running experiments, the characterization still to do, yields by project, electrochemistry runs and the compound inventory.
- **Literature notes** from a DOI, with an ACS-style citation from Crossref.

The vault ships with Dataview (MIT, © Michael Brenan) and the notebook's own plugin, whose source and tests are in
[`notebook-plugin/`](notebook-plugin). An example project with three experiments shows how it all fits together;
its data are made up or simulated, so delete it when you start.
