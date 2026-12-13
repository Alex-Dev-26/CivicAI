import { Clock, ShieldCheck, Sparkles, Zap } from "lucide-react";
import type { VerificationStatus } from "@/lib/civic-ai.functions";

export function VerificationBadge({
  status,
  issues,
}: {
  status: VerificationStatus;
  issues?: string[] | undefined;
}) {
  if (status === "verified") {
    return (
      <div
        role="status"
        className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-2.5 py-1 text-xs font-medium text-success"
      >
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
        <span>Проверено од втор модел</span>
      </div>
    );
  }

  if (status === "corrected") {
    return (
      <div
        role="status"
        className="space-y-1.5 rounded-lg border border-primary/25 bg-accent/20 px-3 py-2 text-xs text-foreground"
      >
        <div className="flex items-center gap-1.5 font-semibold text-primary">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span>Проверено и коригирано од втор модел</span>
        </div>
        {issues && issues.length > 0 && (
          <ul className="list-disc space-y-0.5 pl-5 text-muted-foreground">
            {issues.map((issue, index) => (
              <li key={index}>{issue}</li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  if (status === "verify_skipped") {
    return (
      <div
        role="status"
        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 text-xs text-muted-foreground"
      >
        <Clock className="h-3.5 w-3.5 shrink-0" />
        <span>Одговор без втора проверка, погледнете ги изворите</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 text-xs text-muted-foreground"
    >
      <Zap className="h-3.5 w-3.5 shrink-0" />
      <span>Брз одговор (потврдени извори)</span>
    </div>
  );
}
