// יצירת דף הפעילות כ-PDF: node sheet.js
const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.join(__dirname, 'mystery-box-sheet.html')); await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: path.join(__dirname, '..', 'files', 'mystery-box.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
  await b.close(); })();
