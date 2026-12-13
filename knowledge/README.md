# Chatbot knowledge

The chatbot retrieves all its factual context from one editable master document:
[dheeraj-kiran-enna.md](dheeraj-kiran-enna.md). It consolidates the existing portfolio,
About section, and downloadable resume, and records source differences and gaps.
Anything in its indexed sections can be quoted to visitors.

## Edit the master document

Write professional facts under `##` topic headings such as `Education`, `Projects`,
`Publications`, and `Certifications`. Use `###` headings for individual items. Put
`Source: https://...` or a portfolio path such as `Source: /#about` under a heading
to attach a citation link. Subsections inherit their parent's source until they
provide their own. Without a source URL, chat displays a plain source title.

The introduction before the first `##` heading is for editorial context and is not
indexed. Keep missing-information notes with the relevant facts as well. Each
section is retrieved independently; long sections are split into overlapping chunks.
The document is loaded by the server, with no generated index to rebuild.

Update this document when new information arrives and reconcile conflicting dates,
contact details, and claims. The website's visible sections still use `resume.js`;
changes to either source do not automatically rewrite the other.

## Add GitHub project notes or paper text

Save a README, project description, or extracted paper text as `.md` or `.txt`.
Include your specific contribution to team projects and papers; do not infer it from
the repository owner or author list. Files are limited to 2 MB each.

```bash
npm run knowledge:import -- --file knowledge/sources/project.md --title "My project — README" --url https://github.com/USERNAME/REPOSITORY
npm run knowledge:import -- --file knowledge/sources/paper.txt --title "My paper — full text" --url https://doi.org/YOUR_DOI
```

Replace the example paths, titles, and URLs. The optional URL becomes the source link
in chat. Without a URL, chat displays the document title as a plain source reference.
PDFs need text extraction before import; the importer does not download links or parse PDFs.

## Add the LinkedIn archive when it arrives

Extract the archive outside the repository, or put selected files in the gitignored
`knowledge/sources/` directory. Review the content, then import only the profile files
you want visitors to ask about. For example:

```bash
npm run knowledge:import -- --file knowledge/sources/Certifications.csv --title "LinkedIn — certifications" --url https://www.linkedin.com/in/dheerajkiran
npm run knowledge:import -- --file knowledge/sources/Skills.csv --title "LinkedIn — skills" --url https://www.linkedin.com/in/dheerajkiran
npm run knowledge:import -- --file knowledge/sources/Positions.csv --title "LinkedIn — experience" --url https://www.linkedin.com/in/dheerajkiran
```

Supported CSV filenames (case insensitive): `Profile.csv`, `Skills.csv`,
`Certifications.csv`, `Positions.csv`, `Education.csv`, `Projects.csv`,
`Publications.csv`, `Languages.csv`, `Courses.csv`, and `Honors.csv`.
Availability and columns depend on your export. Each row becomes a searchable record,
including nonempty fields such as issuer, dates, description, and credential URL.
Messages, contacts, and other archive categories are rejected by the CSV importer.

The importer adds readable sections to the master document, a tracked file intended
for public chatbot knowledge. Raw downloads under `knowledge/sources/` stay gitignored.
Do not import the whole archive or store sensitive downloads under `public/`.

## Refresh and verify

Running the same import with the same title and source URL replaces that source's
imported section, preserving the other sections. Changing the title or URL creates
a separate source. Imported sections have `imported-source` start/end comments;
keep those comments intact for reimporting. To remove a source, delete its entire
block including both comments. Reimporting overwrites manual edits inside that
source's block, so put additional curated notes in a separate section.

```bash
npm run knowledge:search -- "What AWS certification does Dheeraj have?"
npm test
npm run dev
```

Restart the dev server after imports. To update a deployed chatbot, include the
master document in the deployment and redeploy. Imported content does not
automatically update the portfolio's visible sections; those still use `resume.js`.
Resolve conflicting dates or claims in the underlying sources before publishing.
