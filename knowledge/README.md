# Chatbot knowledge

The chatbot starts with the public facts in `src/data/resume.js`. Additional approved
content goes into `documents.json`, which is loaded only by the server. Anything
imported can be quoted to visitors, so review each source before importing it.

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

Imported data is copied to `knowledge/documents.json`, a tracked file intended for
public chatbot knowledge. Raw downloads under `knowledge/sources/` stay gitignored.
Do not import the whole archive or store sensitive downloads under `public/`.

## Refresh and verify

Running the same import with the same title and source URL replaces that source's
records. Changing the title or URL creates a separate source. To remove an imported
source, remove its records from `documents.json`; IDs share a source prefix. Keep
`documents.json` as an array (use `[]` to remove all imported documents).

```bash
npm run knowledge:search -- "What AWS certification does Dheeraj have?"
npm test
npm run dev
```

Restart the dev server after imports. To update a deployed chatbot, include the
curated `documents.json` in the deployment and redeploy. Imported content does not
automatically update the portfolio's visible sections; those still use `resume.js`.
Resolve conflicting dates or claims in the underlying sources before publishing.
