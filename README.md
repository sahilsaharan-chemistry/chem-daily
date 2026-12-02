# Chem Daily

A free website that refreshes itself every day with:

- **Papers:** new articles from 136 chemistry journals (ACS, Wiley, Nature, RSC, Elsevier, Cell, Science, Thieme, ChemRxiv, bioRxiv and more), with abstracts, graphical abstracts, journal filters and search.
- **New drugs:** FDA novel approvals (last 12 months) and newly posted industry drug trials from ClinicalTrials.gov, with code-named candidates highlighted.
- **Jobs:** chemistry-related openings from company career boards (Greenhouse, Lever, Ashby, SmartRecruiters, Workday) plus Science Careers, Nature Careers, the Chronicle and Chemistry World job boards.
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

## How it stays up to date

- `.github/workflows/update.yml` runs at 05:23 and 17:23 UTC every day (GitHub may start scheduled runs a few minutes late).
- Each run commits the new data, which also keeps the repository "active". GitHub pauses scheduled workflows in repositories with no activity for 60 days, and the daily commit prevents that.
- If one journal or job board fails, the rest still update. The **Source status** link at the bottom of the site shows what worked.
- Papers are filed by the day they first appeared, and the site keeps the last 45 days. Your browser remembers your last visit and marks what's new.

## Customizing

- `sources/journals.json`: journals (RSS feed URL, or `"kind": "crossref"` with an ISSN). Add or remove entries freely.
- `sources/companies.json`: company career boards (`greenhouse`, `lever`, `ashby`, `smartrecruiters` plus the board's slug, or `workday`).
- `sources/job_feeds.json`: job-board RSS feeds.
- `sources/my_field.json`: the terms that define "My field" and the extra academic-board searches.
- `sources/fellowships.json`: the fellowship list (check eligibility and dates once a year).
- Workday companies in `companies.json` need `host`, `tenant` and `site` (from the company's myworkdayjobs.com URL).
- Job relevance rules are the `INCLUDE`/`EXCLUDE` patterns at the top of `collector/jobs.py`.

## Running it on your own computer

```bash
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
python -m collector.build            # or: python -m collector.build papers jobs
python -m http.server -d docs 8000   # then open http://localhost:8000
```
