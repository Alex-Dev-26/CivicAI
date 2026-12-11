import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { askDocumentAI } from "@/lib/civic-ai.functions";
import { sanitizeCitizenText } from "@/lib/privacy";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function DocumentAssistant({ title, paperRef }: { title: string; paperRef: React.RefObject<HTMLDivElement | null> }) {
  const ask = useServerFn(askDocumentAI);
  const mutation = useMutation({ mutationFn: ask });
  const [question, setQuestion] = useState("");
  const [quote, setQuote] = useState("");
  const [selection, setSelection] = useState<{ text: string; x: number; y: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function updateSelection() {
      const selected = window.getSelection();
      if (!selected?.rangeCount || selected.isCollapsed || !paperRef.current?.contains(selected.anchorNode) || !paperRef.current.contains(selected.focusNode)) { setSelection(null); return; }
      const rect = selected.getRangeAt(0).getBoundingClientRect();
      setSelection({ text: sanitizeCitizenText(selected.toString()).slice(0, 1500), x: Math.max(12, Math.min(rect.left, window.innerWidth - 160)), y: Math.max(12, rect.top - 42) });
    }
    document.addEventListener("selectionchange", updateSelection);
    window.addEventListener("scroll", updateSelection, true);
    return () => { document.removeEventListener("selectionchange", updateSelection); window.removeEventListener("scroll", updateSelection, true); };
  }, [paperRef]);
  useEffect(() => { setQuote(""); setSelection(null); mutation.reset(); }, [title]);
  return <div className="mx-auto mt-5 max-w-2xl space-y-2">
    {selection && <Button className="fixed z-40 rounded-full" style={{ left: selection.x, top: selection.y }} onMouseDown={(e) => e.preventDefault()} onClick={() => { setQuote(selection.text); setSelection(null); window.getSelection()?.removeAllRanges(); inputRef.current?.focus(); }}>✨ Ask CivicAI</Button>}
    {mutation.data && <section aria-label="Одговор за документот" className="rounded-2xl border border-primary/25 bg-card p-4 shadow-sm">
      <div className="flex justify-between gap-3"><p className="font-medium">{mutation.data.summary}</p><Button variant="ghost" size="sm" aria-label="Затвори одговор" onClick={() => mutation.reset()}>×</Button></div>
      <p className="mt-2 whitespace-pre-wrap text-sm">{mutation.data.explanation}</p>
      {mutation.data.steps.length > 0 && <ol className="mt-2 list-decimal pl-5 text-sm">{mutation.data.steps.map((step, i) => <li key={i}>{step}</li>)}</ol>}
      {mutation.data.sources.map((source) => <a key={source.number} className="mt-2 block text-xs text-primary underline" href={source.source_url} target="_blank" rel="noreferrer">[{source.number}] {source.title} — {source.source_name}</a>)}
    </section>}
    {mutation.error && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
    {quote && <div className="flex items-center gap-2 rounded-xl border border-border bg-muted p-2 text-xs"><span className="min-w-0 flex-1 break-words">❝ {quote} ❞</span><Button variant="ghost" size="sm" aria-label="Отстрани цитат" onClick={() => setQuote("")}>×</Button></div>}
    <form className="flex items-center gap-2 rounded-2xl border border-border bg-card p-2 shadow-sm" onSubmit={(e) => { e.preventDefault(); if (!question.trim() || mutation.isPending) return; mutation.mutate({ data: { question: sanitizeCitizenText(question), title, quote: sanitizeCitizenText(quote) } }); }}>
      <Input ref={inputRef} aria-label="Прашање за документот" placeholder="Прашај го CivicAI за овој документ…" maxLength={1000} value={question} onChange={(e) => setQuestion(e.target.value)} className="border-0 shadow-none" />
      <Button type="submit" disabled={mutation.isPending || !question.trim()}>{mutation.isPending ? "Се пребарува…" : "Испрати"}</Button>
    </form>
  </div>;
}