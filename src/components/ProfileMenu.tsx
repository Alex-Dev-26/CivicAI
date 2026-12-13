import { GuideLink } from "@/components/GuideIcon";
import { Download, Info, Lock, Trash2, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { DEMO_CITIZEN_PROFILE, useCitizenProfile } from "@/lib/citizen-profile";
import { ProfileSectionsEditor } from "@/components/ProfileSectionsEditor";

const IDENTITY_ONLY_KEYS = new Set(["firstName", "lastName", "fullName"]);

function getInitials(fullName?: string): string {
  const clean = (fullName ?? "").trim();
  if (clean) {
    const parts = clean.split(/\s+/);
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase() || "АГ";
  }
  return "";
}

/**
 * Single Instant Demo Profile Menu (Sign-in / Sign-out UI hidden for demo simplicity;
 * underlying auth & Supabase vault code remain preserved in citizen-profile.tsx for later).
 */
export function ProfileMenu() {
  const {
    profile,
    sections,
    profileDialogOpen,
    avatarPulse,
    setProfileDialogOpen,
    saveProfileFields,
    clearAllProfileData,
  } = useCitizenProfile();

  const initials = getInitials(profile.fullName);
  const hasExtendedData = sections.some((section) =>
    section.items.some((item) => !item.fieldKey || !IDENTITY_ONLY_KEYS.has(item.fieldKey)),
  );
  const displayName = (profile.fullName ?? "").trim() || "Мој профил";
  const firstName = (profile.firstName ?? "").trim();
  const lastName = (profile.lastName ?? "").trim();

  return (
    <>
      <div className="flex shrink-0 items-center gap-3">
      <GuideLink />
      <button
        type="button"
        onClick={() => setProfileDialogOpen(true)}
        aria-label="Кориснички профил"
        title={displayName}
        className={`relative grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border-[2.5px] border-[#10233d] bg-[#2f7fd1] text-xs font-bold text-white transition-transform hover:scale-110 ${
          avatarPulse ? "scale-105 ring-4 ring-emerald-500/45" : ""
        }`}
      >
        {initials ? <span>{initials}</span> : <UserRound className="h-4.5 w-4.5" />}
        {hasExtendedData && (
          <span className="absolute -bottom-0.5 -right-0.5 grid h-3.5 w-3.5 place-items-center rounded-full border-2 border-[#10233d] bg-[#f4b740] text-[8px] text-[#10233d]">
            <Lock className="h-2 w-2" />
          </span>
        )}
      </button>
      </div>

      <Dialog open={profileDialogOpen} onOpenChange={setProfileDialogOpen}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">{displayName}</DialogTitle>
            <DialogDescription className="flex items-center gap-1.5 text-xs">
              <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>Меморија на профилот — сите податоци се чуваат локално и ги пополнуваат документите автоматски.</span>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 border-t border-border pt-3">
            {!hasExtendedData ? (
              <div className="space-y-4">
                {(firstName || lastName) && (
                  <div className="rounded-xl border border-border bg-card p-3">
                    <dl className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <dt className="text-muted-foreground">Име</dt>
                        <dd className="mt-0.5 font-medium text-foreground">{firstName || "—"}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Презиме</dt>
                        <dd className="mt-0.5 font-medium text-foreground">{lastName || "—"}</dd>
                      </div>
                    </dl>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    className="flex-1 rounded-xl"
                    onClick={() => void saveProfileFields(DEMO_CITIZEN_PROFILE)}
                  >
                    <Download className="h-4 w-4" /> Преземи државни податоци
                  </Button>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Информации за државните податоци"
                        title="Што се презема?"
                        className="h-9 w-9 shrink-0 rounded-xl text-muted-foreground hover:text-foreground"
                      >
                        <Info className="h-4 w-4" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent align="end" className="w-72 rounded-xl p-3 text-xs leading-relaxed">
                      Ги презема официјалните податоци што државата веќе ги има за вас во државните регистри (ЕМБГ, адреса, општина и поврзани записи) за автоматско пополнување документи.
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            ) : (
              <>
                <ProfileSectionsEditor />
                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => void clearAllProfileData()}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Избриши ги сите податоци
                  </Button>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
