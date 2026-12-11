import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery } from "@tanstack/react-query";
import { documentReaderCapability, extractDocumentWithAI } from "@/lib/civic-ai.functions";
import { useCitizenProfile } from "@/lib/citizen-profile";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function RestrictedDocumentReader() {
  const capability = useServerFn(documentReaderCapability);
  const extract = useServerFn(extractDocumentWithAI);
  const { saveProfileUpdates, vaultLocked } = useCitizenProfile();
  const health = useQuery({ queryKey: ["document-reader-capability"], queryFn: () => capability(), retry: false, staleTime: 300_000 });
  const mutation = useMutation({ mutationFn: extract, onSuccess: (result) => { setText(result.text); setReviewed(false); } });
  const [confirmed, setConfirmed] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [text, setText] = useState("");
  const [notice, setNotice] = useState("");
  return <section className="space-y-2 rounded-xl border border-border p-3">
    <h3 className="text-sm font-semibold">Читање неперсонална слика</h3>
    <p className="text-xs text-muted-foreground">Само неперсонални или однапред редактирани слики. Без лични карти, ЕМБГ, адреси или други лични податоци. Сликата се испраќа до конфигурираниот AI; ракописот може да се прочита погрешно.</p>
    <label className="flex gap-2 text-xs"><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />Потврдувам дека сликата нема лични податоци.</label>
    {!health.data?.supported && <p role="status" className="text-xs text-muted-foreground">{health.isPending ? "Се проверува поддршката на моделот…" : "Моделот не е потврден за слики. Прикачувањето е исклучено."}</p>}
    <input type="file" aria-label="Неперсонална слика за читање" accept="image/png,image/jpeg,image/webp" disabled={!confirmed || !health.data?.supported || mutation.isPending} onChange={async (e) => {
      const file = e.target.files?.[0]; e.target.value = ""; setNotice(""); mutation.reset(); setText(""); setReviewed(false);
      if (!file) return;
      if (file.size > 3_000_000 || !["image/png", "image/jpeg", "image/webp"].includes(file.type)) { setNotice("Користете PNG, JPEG или WebP до 3 MB."); return; }
      const reader = new FileReader(); reader.onload = () => { if (typeof reader.result === "string") mutation.mutate({ data: { image: reader.result, confirmedNonPersonal: true } }); }; reader.readAsDataURL(file);
    }} className="block w-full text-xs" />
    {mutation.isPending && <p role="status" className="text-xs">Се чита сликата…</p>}
    {mutation.error && <p role="alert" className="text-xs text-destructive">{mutation.error.message}</p>}
    {mutation.data && <div className="space-y-2">
      <Textarea aria-label="Препишан текст за преглед" value={text} onChange={(e) => { setText(e.target.value); setReviewed(false); }} />
      <p className="text-xs">Предлозите подолу се од оригиналното читање, не од вашите измени. Проверете го секој пред зачувување.</p>
      {mutation.data.profile_updates.map((update, i) => <p key={i} className="text-xs">{update.section_title} — {update.label}: {update.value}</p>)}
      <label className="flex gap-2 text-xs"><input type="checkbox" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} />Ги прегледав текстот и предложените податоци.</label>
      {mutation.data.profile_updates.length > 0 && <Button size="sm" disabled={!reviewed || vaultLocked} onClick={() => void saveProfileUpdates(mutation.data!.profile_updates).then((result) => { setNotice(result.savedEncrypted ? "Зачувано енкриптирано." : "Зачувано само во меморијата на оваа страница."); mutation.reset(); setText(""); }).catch(() => setNotice("Отклучете го профилот пред зачувување."))}>Потврди и зачувај предлози</Button>}
      <Button variant="ghost" size="sm" onClick={() => { mutation.reset(); setText(""); setReviewed(false); }}>Отфрли читање</Button>
    </div>}
    {notice && <p role="status" className="text-xs">{notice}</p>}
  </section>;
}