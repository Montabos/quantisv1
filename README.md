# Quantis V5

Workspace containing the Quantis financial intelligence platform (web app), the technical report, and the Python data-mapper tool.

## Contents

- **Quantis-v2---Copie/** — Main Next.js web application (dashboard, file upload, analysis pipeline, CFO assistant, PDF export). See [Quantis-v2---Copie/README.md](Quantis-v2---Copie/README.md) for setup and details.
- **Quantis v4/** — Python data-mapper (Excel/CSV to standardized financial schema). See [Quantis v4/README.md](Quantis%20v4/README.md).
- **Technical report** — `Quantis-Technical-Report.html` and the script to generate the PDF overview of the project.

## Quick start

### Run the web app

```bash
cd Quantis-v2---Copie
npm install
cp .env.example .env
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Generate the technical report PDF

From the repository root:

```bash
npm install
npm run generate-report-pdf
```

The PDF is written as `Quantis-Technical-Report.pdf`. The report uses the screenshots in the `images/` folder.

## License

Private. See project documentation for terms.
