import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCitizenProfile } from "@/lib/citizen-profile";
import { PROFILE_KEYS, type ProfileFieldItem } from "@/lib/profile-sections";

export function ProfileSectionsEditor() {
  const { sections, vaultLocked, saveProfileFields, saveProfileUpdates, deleteProfileItem } = useCitizenProfile();
  const [editing, setEditing] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("Податоци за компанија");
  const [label, setLabel] = useState("");
  const [binding, setBinding] = useState("");
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");
  async function save(sectionTitle: string, item?: ProfileFieldItem) {
    try {
      const trimmed = value.trim();
      if (item?.fieldKey) {
        await saveProfileFields({ [item.fieldKey]: trimmed });
      } else {
        await saveProfileUpdates([{ section_title: sectionTitle, label: item?.label ?? label.trim(), value: trimmed, field_key: binding || null }]);
      }
      setEditing(null); setAdding(false); setValue(""); setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Не успеа зачувувањето."); }
  }
  return <div className="space-y-3">
    <h3 className="text-sm font-semibold">Мои податоци</h3>
    {!sections.length && <p className="text-xs text-muted-foreground">Немате зачувани податоци. Додајте податок или прегледајте предлози од разговорот.</p>}
    {sections.map((section) => <section key={section.id} className="rounded-xl border border-border bg-card p-3">
      <h4 className="mb-2 text-sm font-semibold">{section.title}</h4>
      <ul className="space-y-2">{section.items.map((item) => {
        const sensitive = item.sensitive || item.fieldKey?.toLowerCase().includes("embg") || /\b\d{13}\b/.test(item.value);
        return <li key={item.id} className="border-t border-border pt-2 text-xs">
          <span className="text-muted-foreground">{item.label}</span>
          {editing === item.id ? <div className="mt-1 flex gap-2"><Input aria-label={`Нова вредност: ${item.label}`} value={value} onChange={(e) => setValue(e.target.value)} /><Button size="sm" disabled={!value.trim() || vaultLocked} onClick={() => void save(section.title, item)}>Зачувај</Button><Button variant="ghost" size="sm" onClick={() => setEditing(null)}>Откажи</Button></div> :
            <div className="flex items-center justify-between gap-2"><span className="min-w-0 break-words font-medium">{sensitive && !revealed.has(item.id) ? "•••••••••••••" : item.value}</span><div className="flex shrink-0 gap-1">
              {sensitive && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-foreground"
                  aria-label={`Прикажи или скриј ${item.label}`}
                  aria-pressed={revealed.has(item.id)}
                  title={revealed.has(item.id) ? "Скриј" : "Прикажи"}
                  onClick={() => setRevealed((prev) => { const next = new Set(prev); next.has(item.id) ? next.delete(item.id) : next.add(item.id); return next; })}
                >
                  {revealed.has(item.id) ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                </Button>
              )}
              <Button variant="ghost" size="sm" disabled={vaultLocked} aria-label={`Измени ${item.label}`} onClick={() => { setEditing(item.id); setValue(item.value); }}>Измени</Button>
              <Button variant="ghost" size="sm" disabled={vaultLocked} aria-label={`Избриши ${item.label}`} onClick={() => void deleteProfileItem(section.id, item.id).catch((e: unknown) => setError(e instanceof Error ? e.message : "Не успеа бришењето."))}>×</Button>
            </div></div>}
        </li>;
      })}</ul>
    </section>)}
    {adding ? <form className="space-y-2 rounded-xl border border-border p-3" onSubmit={(e) => { e.preventDefault(); void save(title.trim()); }}>
      <Input aria-label="Наслов на секција" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} required />
      <Input aria-label="Назив на податок" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} required />
      <Input aria-label="Вредност на податок" value={value} onChange={(e) => setValue(e.target.value)} maxLength={500} required />
      <label className="block text-xs">Поле за пополнување документи<select aria-label="Поврзано поле" className="mt-1 w-full rounded-lg border border-border bg-background p-2" value={binding} onChange={(e) => setBinding(e.target.value)}><option value="">Без поврзување</option>{PROFILE_KEYS.map((key) => <option key={key} value={key}>{key}</option>)}</select></label>
      <Button size="sm" type="submit" disabled={vaultLocked || !title.trim() || !label.trim() || !value.trim()}>Зачувај</Button><Button type="button" variant="ghost" size="sm" onClick={() => setAdding(false)}>Откажи</Button>
    </form> : <Button variant="outline" size="sm" disabled={vaultLocked} onClick={() => { setAdding(true); setValue(""); }}>Додај податок</Button>}
    {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
  </div>;
}