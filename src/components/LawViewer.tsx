import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import { LAW_PDF_URL, findQuoteRanges } from "@/lib/law";

type PdfModule = typeof import("pdfjs-dist");
type Loaded = { pdfjs: PdfModule; doc: PDFDocumentProxy; width: number; height: number };
type Mark = { page: number; quote: string };

export type PageContext = { page: number; texts: string[] };

async function loadLaw(): Promise<Loaded> {
  const pdfjs = (await import("pdfjs-dist/legacy/build/pdf.mjs")) as unknown as PdfModule;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const doc = await pdfjs.getDocument({ url: LAW_PDF_URL }).promise;
  const viewport = (await doc.getPage(1)).getViewport({ scale: 1 });
  return { pdfjs, doc, width: viewport.width, height: viewport.height };
}

async function pageStrings(page: PDFPageProxy) {
  const content = await page.getTextContent();
  return content.items.flatMap((item) => ("str" in item ? [item.str] : []));
}

/** Marks the quote on one page, including a quote that continues onto (or from) a neighbour. */
async function applyMark(loaded: Loaded, pageNumber: number, mark: Mark, divs: HTMLElement[], strings: string[]) {
  const first = mark.page;
  const last = Math.min(first + 1, loaded.doc.numPages);
  if (pageNumber < first || pageNumber > last) return;
  const items: string[] = [];
  let offset = 0;
  for (let p = first; p <= last; p += 1) {
    if (p === pageNumber) offset = items.length;
    items.push(...(p === pageNumber ? strings : await pageStrings(await loaded.doc.getPage(p))));
  }
  for (const range of findQuoteRanges(items, mark.quote)) {
    const div = divs[range.item - offset];
    if (!div) continue;
    const text = strings[range.item - offset]!;
    const element = document.createElement("mark");
    element.className = "law-mark";
    element.textContent = text.slice(range.start, range.end);
    div.replaceChildren(text.slice(0, range.start), element, text.slice(range.end));
  }
}

/** One yellow bar per line, so the gaps between words are highlighted too. */
function drawLines(holder: HTMLElement) {
  const base = holder.getBoundingClientRect();
  const lines: { top: number; bottom: number; left: number; right: number }[] = [];
  for (const mark of holder.querySelectorAll("mark")) {
    const r = mark.getBoundingClientRect();
    const line = lines.find((l) => Math.abs(l.top - r.top) < r.height / 2);
    if (!line) lines.push({ top: r.top, bottom: r.bottom, left: r.left, right: r.right });
    else {
      line.left = Math.min(line.left, r.left);
      line.right = Math.max(line.right, r.right);
    }
  }
  for (const line of lines) {
    const bar = document.createElement("div");
    bar.className = "law-line";
    Object.assign(bar.style, {
      top: `${line.top - base.top}px`,
      left: `${line.left - base.left}px`,
      width: `${line.right - line.left}px`,
      height: `${line.bottom - line.top}px`,
    });
    holder.append(bar);
  }
}

function LawPage({
  loaded,
  pageNumber,
  scale,
  root,
  mark,
  onMarked,
}: {
  loaded: Loaded;
  pageNumber: number;
  scale: number;
  root: HTMLElement;
  mark: Mark | null;
  onMarked: (element: HTMLElement) => void;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const textLayer = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setNear(Boolean(entry?.isIntersecting)), {
      root,
      rootMargin: "1200px 0px",
    });
    observer.observe(holder.current!);
    return () => observer.disconnect();
  }, [root]);

  useEffect(() => {
    if (!near) return;
    let cancelled = false;
    let task: { cancel: () => void } | undefined;
    const layerNode = textLayer.current!;
    const canvasNode = canvas.current!;
    void (async () => {
      const page = await loaded.doc.getPage(pageNumber);
      if (cancelled) return;
      const viewport = page.getViewport({ scale });
      const ratio = window.devicePixelRatio || 1;
      canvasNode.width = Math.floor(viewport.width * ratio);
      canvasNode.height = Math.floor(viewport.height * ratio);
      const render = page.render({
        canvas: canvasNode,
        viewport,
        transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0],
      });
      task = render;
      await render.promise;
      const content = await page.getTextContent();
      if (cancelled) return;
      layerNode.replaceChildren();
      const layer = new loaded.pdfjs.TextLayer({ textContentSource: content, container: layerNode, viewport });
      await layer.render();
      if (cancelled || !mark) return;
      await applyMark(loaded, pageNumber, mark, layer.textDivs, layer.textContentItemsStr);
      drawLines(layerNode.parentElement!);
      const marked = layerNode.querySelector("mark");
      if (marked && pageNumber === mark.page) onMarked(marked);
    })().catch((error: unknown) => {
      if (!cancelled && (error as Error)?.name !== "RenderingCancelledException") console.warn("Page render failed");
    });
    return () => {
      cancelled = true;
      task?.cancel();
      layerNode.parentElement?.querySelectorAll(".law-line").forEach((bar) => bar.remove());
      layerNode.replaceChildren();
      canvasNode.width = 0;
      canvasNode.height = 0;
    };
  }, [near, loaded, pageNumber, scale, mark, onMarked]);

  return (
    <div
      ref={holder}
      data-page={pageNumber}
      className="relative mx-auto mb-4 bg-white shadow-md"
      style={
        {
          width: loaded.width * scale,
          height: loaded.height * scale,
          "--scale-factor": scale,
          "--total-scale-factor": scale,
        } as React.CSSProperties
      }
    >
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      <div ref={textLayer} className="textLayer" />
    </div>
  );
}

export function LawViewer({ page, quote }: { page: number; quote?: string | undefined }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0);
  const [current, setCurrent] = useState(page);
  const [mark] = useState<Mark | null>(() => (quote ? { page, quote } : null));
  const scrolled = useRef(false);

  useEffect(() => {
    loadLaw().then(setLoaded, () => setFailed(true));
  }, []);

  useEffect(() => {
    if (!loaded || !root) return;
    setScale(Math.min(1.5, (root.clientWidth - 48) / loaded.width));
  }, [loaded, root]);

  useEffect(() => {
    if (!scale || !root) return;
    const target = root.querySelector<HTMLElement>(`[data-page="${page}"]`);
    if (target) root.scrollTop = target.offsetTop - 12;
  }, [scale, root, page]);

  const [onMarked] = useState(() => (element: HTMLElement) => {
    if (scrolled.current) return;
    scrolled.current = true;
    // Scroll only the viewer; scrollIntoView would also move the page and hide the header.
    const box = element.closest<HTMLElement>(".overflow-auto")!;
    box.scrollTop += element.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 2;
  });

  if (failed) {
    return (
      <div className="grid h-full place-items-center">
        <a className="rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground" href={`${LAW_PDF_URL}#page=${page}`}>
          Отвори PDF
        </a>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <p className="py-1.5 text-center text-xs text-muted-foreground">
        {loaded && scale ? `стр. ${current} / ${loaded.doc.numPages}` : "Се вчитува законот…"}
      </p>
      <div
        ref={setRoot}
        className="relative min-h-0 flex-1 overflow-auto rounded-xl bg-[#525659] p-3"
        onScroll={(event) => {
          if (!loaded || !scale) return;
          const size = loaded.height * scale + 16;
          const next = Math.floor((event.currentTarget.scrollTop + event.currentTarget.clientHeight / 3) / size) + 1;
          setCurrent(Math.min(loaded.doc.numPages, Math.max(1, next)));
        }}
      >
        {loaded && root && scale > 0 &&
          Array.from({ length: loaded.doc.numPages }, (_, i) => (
            <LawPage
              key={i}
              loaded={loaded}
              pageNumber={i + 1}
              scale={scale}
              root={root}
              mark={mark}
              onMarked={onMarked}
            />
          ))}
      </div>
    </div>
  );
}
