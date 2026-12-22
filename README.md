# Deduplication App — Prototype

A standalone, client-side app for finding and removing duplicate rows in an
Excel/CSV file, with multi-column, prioritized matching.

## Requirements

- Node.js 18+
- npm (this project uses npm; no other package manager is assumed)

## Setup

```bash
npm install
npm run dev
```

This starts a local dev server (Vite), usually at `http://localhost:5174`.

## Other scripts

```bash
npm run build     # production build, output to dist/
npm run preview   # preview the production build locally
```

## How it works

1. **Upload** a `.xlsx`, `.xls`, or `.csv` file.
2. **Choose how to handle the sheets**, if the workbook has more than one —
   the app never silently defaults to the first sheet; it always asks.
   Three options (skipped entirely for single-sheet workbooks and `.csv`
   files):
   - **Use this sheet only** — the classic single-sheet flow below.
   - **Process all sheets independently** — the flow below repeats once per
     sheet, back to back, since sheets aren't assumed to share the same
     columns. Ends with one combined `.xlsx` download.
   - **Check for duplicates across sheets** — finds rows that duplicate
     each other *between* sheets (e.g. the same phone number listed once
     in each of two sheets). See below for how this path differs.

### Single sheet / process all sheets

3. **Confirm the header row** — the app suggests whether row 1 looks like a
   heading (based on a type-profile heuristic), but always asks you to
   confirm rather than guessing silently.
4. **Preview** the first 100 rows of your data.
5. **Choose columns for deduplication.** Pick one or more columns. If you
   pick more than one, order them by priority (drag order via the ↑/↓
   controls) — the first one is the **primary** column. For each column,
   choose whether to ignore spaces when matching (matching is always
   case-insensitive).
6. **Find duplicates.** Every selected column must match for two rows to be
   flagged as duplicates — e.g. two rows with the same phone number but
   different names will **not** be flagged, since the name column doesn't
   match. Blank values count as equal to each other on secondary/tertiary
   columns; the primary column is the exception (see below).
7. **Review the duplicate groups.** Every group is shown before anything is
   removed. Within each group, the **last occurrence is kept** and the rest
   are marked for removal — this is a fixed rule, not user-configurable
   per group, but nothing is deleted until you confirm.
8. **Export.** A single sheet exports as `.xlsx` or `.csv`. "All sheets"
   mode exports one combined `.xlsx` workbook — one worksheet per original
   sheet, each deduplicated independently under its original name; `.csv`
   isn't offered here since it can't hold more than one table.

### Check for duplicates across sheets

3. **Confirm the header row for every sheet**, one at a time (same as
   above) — the app collects each sheet's shape before moving on.
4. **Map matching fields.** Sheets aren't assumed to share column names, so
   instead of picking one column, you define a field (e.g. "Phone") and
   choose which column represents it *in each sheet* — a small table with
   one row per field, one column per sheet. Leaving a sheet's cell as
   "— not used —" excludes that sheet from that field. The first field is
   **Primary**: the only one where a blank value never counts as a match
   (the rest treat blank-vs-blank as equal, same as the single-sheet flow).
5. **Find duplicates.** Rows from every sheet are pooled into one matching
   pass; every mapped field must match. "Last occurrence" is decided by
   workbook sheet order, then row order within a sheet — so a later sheet's
   row can cause an earlier sheet's row to be the one removed.
6. **Review.** Same group-based review as the single-sheet flow, except
   each row is labeled with its source sheet, since that's the whole point
   of judging a cross-sheet match.
7. **Export.** One combined `.xlsx` — each sheet keeps its own original
   columns and structure; only the rows that lost a cross-sheet match are
   removed from wherever they originally lived. Nothing is merged into a
   single table, and the original uploaded file is never touched — this is
   always a fresh download.

## Project structure

```
src/
  utils/
    fileParser.js       Reads the uploaded file into a SheetJS workbook,
                          extracts a chosen sheet into a raw 2D array, and
                          shapes raw rows into { headers, rows } once the
                          header decision is known (shapeSheetRows)
    fileExporter.js      Writes rows back out to .xlsx/.csv, or several
                          sheets into one combined .xlsx (downloadWorkbook)
    headerDetection.js    Heuristic suggestion for whether row 1 is a header
    dedupe.js              Core matching + "keep last, remove rest" resolution
                          logic, both single-sheet and cross-sheet
  hooks/
    useFileData.js         Owns the uploaded workbook, sheet decision, header
                          decision, and shaped dataset (one active sheet)
    useDedupeConfig.js      Owns the ordered column configuration for
                          single-sheet matching
    useCrossSheetConfig.js  Owns the ordered "matching field" list for
                          cross-sheet matching, each mapped per sheet
  components/
    FileUpload/             Upload dropzone
    SheetSelect/             Sheet-picker modal — single sheet, all sheets
                          independently, or cross-sheet (only shown for
                          workbooks with more than one sheet)
    HeaderConfirm/           Header-row confirmation modal
    PreviewTable/             Reusable data preview table (used for both the
                              initial preview and the post-removal result)
    ColumnSelector/            Column picker + priority ordering + per-column
                              "ignore spaces" toggle (single-sheet flow)
    DuplicatePreview/          Shows every duplicate group with kept/removed
                              rows and context columns, before removal
                              (single-sheet flow)
    CrossSheetMapper/          Per-field, per-sheet column mapping table
                              (cross-sheet flow)
    CrossSheetDuplicatePreview/ Same review pattern as DuplicatePreview, with
                              a source-sheet label per row (cross-sheet flow)
    common/
      Modal.jsx                Minimal reusable modal (no external library)
      ExportPanel.jsx           Download buttons
  App.jsx                   Wires the full workflow together as a stage
                             machine (upload → sheet choice → one of three
                             flows → done), with the sheet choice branching
                             into single / all-independent / cross-sheet
  main.jsx                  Entry point
  styles/global.css          Design tokens (CSS custom properties) + shared
                              utility classes (.card, .btn, badges, etc.)
```

## Design notes / decisions made without explicit instruction

A few implementation details weren't fully specified and were decided using
best judgment — worth knowing about if you want to change them:

- **Matching is exact, not fuzzy.** After case-insensitive normalization and
  optional per-column space removal, values must match exactly. Phone
  numbers formatted differently in ways other than spacing (e.g. with
  dashes or a country code prefix) won't be caught. Fuzzy/similarity-based
  matching wasn't in scope for this version but could be added as a later
  operation if needed.
- **Blank primary-column values are never treated as duplicates of each
  other.** Two rows both missing a phone number, for example, won't be
  flagged as a duplicate pair — an empty match key isn't meaningful. On
  secondary/tertiary columns, blanks *do* count as equal to each other
  (two rows both missing a middle name doesn't break an otherwise-matching
  pair).
- **Header detection heuristic** compares how "numeric-looking" row 1 is
  against the rows below it, and checks for exact value repeats between
  row 1 and the data — it's a starting suggestion only; the app always asks
  you to confirm.
- **Tech stack**: plain React + Vite + SheetJS (`xlsx`) + plain CSS (CSS
  Modules for component-scoped styles, custom properties for design
  tokens). No UI library or alert library — this was intentionally kept
  dependency-light since none was requested for this project. If you want
  Mantine/SweetAlert2/SCSS consistency with the earlier cleaning-portal
  prototype, that's a straightforward swap — let me know.
- **Package manager**: npm, since yarn was specified for the earlier
  cleaning-portal project specifically, not as a general preference. Easy
  to switch if you'd rather standardize on yarn here too.
