import data from "@/data/ztd-articles.json";
import pageText from "@/data/ztd-page-text.json";
import { normalizeLawText, type LawCitation } from "@/lib/law";

export type PageContext = { page: number; texts: string[] };

const PAGES = pageText as Record<string, string>;

export const LAW_ARTICLES_PROMPT = data.articles
  .map((a) => `### Член ${a.article} — ${a.title}\n${a.text}`)
  .join("\n\n");

/** The page where the quote really sits; long articles continue past their first page. */
function quotePage(needle: string, start: number) {
  for (let page = start; page < start + 4; page += 1) {
    if (PAGES[page]?.includes(needle)) return page;
  }
  // The quote runs over a page break: open the page where it begins.
  for (let page = start; page < start + 3; page += 1) {
    if (((PAGES[page] ?? "") + (PAGES[page + 1] ?? "")).includes(needle)) return page;
  }
  return start;
}

/** A source is shown only when the quoted sentence exists in the text we sent to the model. */
export function verifyCitation(
  article: string | null | undefined,
  quote: string | null | undefined,
  context?: PageContext,
): LawCitation | undefined {
  const needle = normalizeLawText(quote ?? "");
  if (needle.length < 15) return undefined;
  const wanted = String(article ?? "").replace(/^(член|чл\.?)\s*/i, "").trim();
  const contains = (a: { text: string }) => normalizeLawText(a.text).includes(needle);
  const found =
    data.articles.find((a) => a.article === wanted && contains(a)) ?? data.articles.find(contains);
  if (found) {
    const page = quotePage(needle, found.page);
    return { label: `ЗТД чл. ${found.article}, стр. ${page}`, page, quote: quote! };
  }
  if (context) {
    const texts = context.texts.map(normalizeLawText);
    let index = texts.findIndex((text) => text.includes(needle));
    if (index < 0 && texts.join("").includes(needle)) index = 0;
    if (index >= 0) {
      const page = context.page + index;
      return { label: `ЗТД, стр. ${page}`, page, quote: quote! };
    }
  }
  return undefined;
}
