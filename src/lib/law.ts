/** Company Law (ЗТД) helpers shared by the guide viewer and the document assistant. */
export const LAW_PDF_URL = "/law/ztd.pdf";
export const LAW_TITLE = "Закон за трговските друштва";

export type LawCitation = { label: string; page: number; quote: string };

export function lawPageHref(page: number, quote?: string) {
  const query = quote ? `&q=${encodeURIComponent(quote)}` : "";
  return `/law/ztd?page=${page}${query}`;
}

/** Keeps only letters and digits, so spaces, line breaks and hyphenation never matter. */
export function normalizeLawText(text: string) {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

export type QuoteRange = { item: number; start: number; end: number };

/** Finds a quote in a list of text fragments; returns the character ranges to mark. */
export function findQuoteRanges(items: readonly string[], quote: string): QuoteRange[] {
  const needle = normalizeLawText(quote);
  if (needle.length < 8) return [];
  let haystack = "";
  const positions: { item: number; offset: number }[] = [];
  items.forEach((text, item) => {
    for (let offset = 0; offset < text.length; offset += 1) {
      for (const char of normalizeLawText(text[offset]!)) {
        haystack += char;
        positions.push({ item, offset });
      }
    }
  });
  const from = haystack.indexOf(needle);
  if (from < 0) return [];
  const ranges: QuoteRange[] = [];
  for (const { item, offset } of positions.slice(from, from + needle.length)) {
    const last = ranges[ranges.length - 1];
    if (last?.item === item) last.end = offset + 1;
    else ranges.push({ item, start: offset, end: offset + 1 });
  }
  return ranges;
}

export const OPEN_LAW_EVENT = "civicai:open-law";
export type LawTarget = { page: number; quote?: string | undefined };

/** Opens the guide over the current page. Without a host, the link navigates as usual. */
export function openLaw(event: { preventDefault(): void; ctrlKey: boolean; metaKey: boolean }, target: LawTarget) {
  if (event.ctrlKey || event.metaKey) return;
  const request = new CustomEvent(OPEN_LAW_EVENT, { detail: target, cancelable: true });
  if (!window.dispatchEvent(request)) event.preventDefault();
}
