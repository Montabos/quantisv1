/**
 * Generates Quantis-Technical-Report.pdf from Quantis-Technical-Report.html
 * Loads the HTML via file:// so local images in ./images/ are displayed.
 * Requires: npm install puppeteer
 * Run: node generate-technical-report-pdf.cjs
 */

const path = require('path');
const { pathToFileURL } = require('url');

const HTML_PATH = path.join(__dirname, 'Quantis-Technical-Report.html');
const PDF_PATH = path.join(__dirname, 'Quantis-Technical-Report.pdf');

async function main() {
  let puppeteer;
  try {
    puppeteer = require('puppeteer');
  } catch (e) {
    console.error('Puppeteer not found. Run: npm install puppeteer');
    process.exit(1);
  }

  const fileUrl = pathToFileURL(HTML_PATH).href;

  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();

  await page.goto(fileUrl, {
    waitUntil: 'networkidle0',
    timeout: 20000,
  });

  await page.emulateMediaType('print');
  await page.pdf({
    path: PDF_PATH,
    format: 'A4',
    printBackground: true,
    margin: { top: '12mm', right: '12mm', bottom: '12mm', left: '12mm' },
  });

  await browser.close();
  console.log('PDF written:', PDF_PATH);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
