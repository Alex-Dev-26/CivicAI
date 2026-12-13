// Rebuilds src/data/ztd-page-text.json from the PDF: node scripts/law-pages.mjs
import fs from "node:fs";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const doc = await getDocument({ data: new Uint8Array(fs.readFileSync("public/law/ztd.pdf")) }).promise;
const { articles } = JSON.parse(fs.readFileSync("src/data/ztd-articles.json", "utf8"));
const pages = [...new Set(articles.flatMap((a) => [0, 1, 2, 3].map((i) => a.page + i)))].sort((a, b) => a - b);
const out = {};
for (const n of pages) {
  const { items } = await (await doc.getPage(n)).getTextContent();
  out[n] = items.map((x) => x.str).join("").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}
fs.writeFileSync("src/data/ztd-page-text.json", JSON.stringify(out));
console.log("pages", pages.length);
