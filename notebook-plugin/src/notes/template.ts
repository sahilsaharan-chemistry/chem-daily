/** Note creation helpers: template filling, experiment IDs, file names, DOI metadata. Pure logic. */

export type Vars = Record<string, string | undefined>;

const YAML_RESERVED = /^(true|false|yes|no|on|off|null|~|y|n)$/i;

/** A YAML scalar for a frontmatter value: bare when safe, otherwise a JSON (= YAML) double-quoted string. */
export function yamlScalar(value: string): string {
  if (value === "") return "";
  const safe =
    /^[A-Za-z0-9_][A-Za-z0-9 _.,()'+\-\/]*$/.test(value) &&
    !YAML_RESERVED.test(value) &&
    !/\s$/.test(value);
  return safe ? value : JSON.stringify(value);
}

/**
 * Replaces {{name}} placeholders. In the frontmatter values are written as YAML
 * scalars, so titles with colons, quotes or [[links]] stay valid; in the body they go in as typed.
 * Unknown placeholders are left in place.
 */
export function renderTemplate(template: string, vars: Vars): string {
  const fill = (text: string, yaml: boolean) =>
    text.replace(/\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g, (whole, name: string) => {
      const v = vars[name];
      if (v === undefined) return whole;
      return yaml ? yamlScalar(v) : v;
    });
  const fm = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/.exec(template);
  if (!fm) return fill(template, false);
  const head = fillFrontmatter(fm[1], vars, fill);
  return `---\n${head}\n---${fm[2]}` + fill(template.slice(fm[0].length), false);
}

/** In frontmatter, a placeholder that is the whole value gets YAML quoting; inside a longer value it is quoted as part of it. */
function fillFrontmatter(head: string, vars: Vars, fill: (t: string, yaml: boolean) => string): string {
  return head
    .split(/\r?\n/)
    .map((line) => {
      const m = /^(\s*(?:-\s+|[A-Za-z0-9_ -]+:\s*))(.*)$/.exec(line);
      if (!m || !m[2].includes("{{")) return line;
      const value = m[2];
      if (/^\{\{\s*[A-Za-z_][A-Za-z0-9_]*\s*\}\}$/.test(value.trim())) return (m[1] + fill(value.trim(), true)).trimEnd();
      // mixed text: fill raw, then quote the whole value
      const raw = fill(value, false);
      if (raw === value) return line;
      return (m[1] + yamlScalar(raw.replace(/^"(.*)"$/, "$1"))).trimEnd();
    })
    .join("\n");
}

/** Characters that break file names on Windows/macOS or Obsidian links. */
export function safeFileName(name: string, maxLength = 80): string {
  let s = name
    .replace(/[\\/:]/g, "-")
    .replace(/[*?"<>|#^[\]]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (s.length > maxLength) s = s.slice(0, maxLength).replace(/\s+\S*$/, "").trim() || s.slice(0, maxLength);
  s = s.replace(/[. ]+$/, "");
  return s || "Untitled";
}

/** Next experiment ID after the highest one in use: "EX-007" after EX-001..EX-006. */
export function nextId(existing: Iterable<string>, prefix: string, digits: number): string {
  const re = new RegExp(`^${escapeRegExp(prefix)}-(\\d+)\\b`);
  let max = 0;
  for (const id of existing) {
    const m = re.exec(id.trim());
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `${prefix}-${String(max + 1).padStart(digits, "0")}`;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function clockTime(d: Date): string {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** Normalizes "https://doi.org/10.1021/...", "doi:10.1021/..." to "10.1021/...". */
export function cleanDoi(input: string): string | undefined {
  const m = /(10\.\d{4,9}\/\S+)/.exec(input.trim());
  if (!m) return undefined;
  return m[1].replace(/[.,;)\]]+$/, "");
}

interface CrossrefAuthor {
  given?: string;
  family?: string;
  name?: string;
}

interface CrossrefWork {
  DOI?: string;
  title?: string[];
  "container-title"?: string[];
  "short-container-title"?: string[];
  author?: CrossrefAuthor[];
  issued?: { "date-parts"?: number[][] };
  published?: { "date-parts"?: number[][] };
  "published-print"?: { "date-parts"?: number[][] };
  "journal-issue"?: { "published-print"?: { "date-parts"?: number[][] } };
  volume?: string;
  issue?: string;
  page?: string;
  "article-number"?: string;
  URL?: string;
  abstract?: string;
  type?: string;
}

function stripTags(s: string): string {
  return s
    .replace(/<jats:title>[\s\S]*?<\/jats:title>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function initials(given: string): string {
  return given
    .split(/[\s]+/)
    .filter(Boolean)
    .map((part) =>
      part
        .split("-")
        .map((p) => (p ? p[0].toUpperCase() + "." : ""))
        .join("-"),
    )
    .join(" ");
}

/** Template variables for a literature note, from a Crossref /works response message. */
export function crossrefVars(work: CrossrefWork): Vars {
  const authors = (work.author ?? []).map((a) => ({
    family: a.family ?? a.name ?? "",
    given: a.given ?? "",
  }));
  // the year of the printed issue, as journals cite it; the online date for papers not yet in an issue
  const yearOf = (d?: { "date-parts"?: number[][] }) => d?.["date-parts"]?.[0]?.[0];
  const year = String(
    yearOf(work["published-print"]) ?? yearOf(work["journal-issue"]?.["published-print"]) ?? yearOf(work.issued) ?? yearOf(work.published) ?? "",
  );
  const title = stripTags(work.title?.[0] ?? "");
  const journal = stripTags(work["container-title"]?.[0] ?? "");
  const journalShort = stripTags(work["short-container-title"]?.[0] ?? journal);
  const pages = work.page ?? work["article-number"] ?? "";
  const acsAuthors = authors.map((a) => (a.given ? `${a.family}, ${initials(a.given)}` : a.family)).join("; ");
  const parts = [`${acsAuthors}${acsAuthors ? " " : ""}${title}.`, journalShort && `*${journalShort}*`];
  let citation = parts.filter(Boolean).join(" ");
  if (year) citation += ` **${year}**`;
  if (work.volume) citation += `, *${work.volume}*`;
  if (work.issue) citation += ` (${work.issue})`;
  if (pages) citation += `, ${pages}`;
  citation += ".";
  if (work.DOI) citation += ` https://doi.org/${work.DOI}`;
  return {
    doi: work.DOI ?? "",
    title,
    authors: authors.map((a) => [a.given, a.family].filter(Boolean).join(" ")).join(", "),
    first_author: authors[0]?.family ?? "",
    journal,
    journal_short: journalShort,
    year,
    volume: work.volume ?? "",
    issue: work.issue ?? "",
    pages,
    url: work.DOI ? `https://doi.org/${work.DOI}` : work.URL ?? "",
    citation,
    abstract: work.abstract ? stripTags(work.abstract) : "",
  };
}

/** "Smith 2024 Electrochemical hydrogenation of ketones ..." */
export function paperFileName(vars: Vars): string {
  const words = (vars.title ?? "").split(/\s+/).slice(0, 8).join(" ");
  return safeFileName([vars.first_author, vars.year, words].filter(Boolean).join(" "));
}
