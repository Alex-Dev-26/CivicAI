// Live Zero-PII indicator under the chat input. Runs only in the browser; nothing here is sent anywhere.
import { ShieldCheck, AlertTriangle } from "lucide-react";
import { PERSONAL_DATA_LABELS, detectPersonalData, findInvalidEmbgs } from "@/lib/privacy";

export function PrivacyShieldBadge({ text }: { text: string }) {
  const found = detectPersonalData(text);
  if (found.length === 0) return null;
  const labels = found.map((kind) => PERSONAL_DATA_LABELS[kind]).join(", ");
  const typo = found.includes("embg") && findInvalidEmbgs(text).length > 0;

  return (
    <div role="status" aria-live="polite" className="space-y-1 px-3 py-2 text-xs">
      <p className="flex items-center gap-2 text-success">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        Штит за приватност: {labels} ќе се заменат со ознака пред испраќање. Не стигнуваат до ВИ.
      </p>
      {typo && (
        <p className="flex items-center gap-2 text-muted-foreground">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          ЕМБГ не поминува контрола. Можеби има грешка во внесот (сепак е заштитен).
        </p>
      )}
    </div>
  );
}
