import { useState } from "react";
import {
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Pencil,
  Plus,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  PROFILE_DISPLAY_FIELDS,
  useCitizenProfile,
  type CitizenProfileData,
} from "@/lib/citizen-profile";

function getInitials(fullName?: string, email?: string): string {
  const clean = (fullName ?? "").trim();
  if (clean) {
    const parts = clean.split(/\s+/);
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase() || "МК";
  }
  if (email) {
    return email.slice(0, 2).toUpperCase();
  }
  return "";
}

export function ProfileMenu() {
  const {
    user,
    profile,
    vaultLocked,
    profileDialogOpen,
    avatarPulse,
    setProfileDialogOpen,
    sendEmailOtp,
    verifyEmailOtp,
    signInWithEmailPassword,
    unlockVaultWithPin,
    saveProfileFields,
    deleteProfileField,
    clearAllProfileData,
    signOut,
  } = useCitizenProfile();

  const [authMethod, setAuthMethod] = useState<"password" | "otp">("password");
  const [passwordMode, setPasswordMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [vaultPin, setVaultPin] = useState("");
  const [unlockPin, setUnlockPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState("");
  const [authError, setAuthError] = useState("");

  const [showEmbg, setShowEmbg] = useState(false);
  const [editingKey, setEditingKey] = useState<keyof CitizenProfileData | null>(null);
  const [editingVal, setEditingVal] = useState("");

  const savedEntries = PROFILE_DISPLAY_FIELDS.filter(
    (f) => (profile[f.key] ?? "").trim().length > 0,
  );
  const emptyEntries = PROFILE_DISPLAY_FIELDS.filter(
    (f) => (profile[f.key] ?? "").trim().length === 0,
  );

  const initials = getInitials(profile.fullName, user?.email);
  const hasSavedInfo = savedEntries.length > 0;

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setAuthError("");
    setAuthNotice("");
    const res = await signInWithEmailPassword(email, password, passwordMode);
    setBusy(false);
    if (res.error) {
      setAuthError(res.error);
    } else if (res.needsEmailConfirm) {
      setAuthNotice("Испративме линк за потврда на вашата е-пошта. Потврдете и најавете се.");
      setPasswordMode("signin");
    } else {
      setPassword("");
    }
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setAuthError("");
    const res = await sendEmailOtp(email);
    setBusy(false);
    if (res.error) {
      setAuthError(res.error);
    } else {
      setOtpSent(true);
      setAuthNotice("Проверете го вашето сандаче и внесете го 6-цифрениот код.");
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setAuthError("");
    const res = await verifyEmailOtp(email, otpCode, vaultPin);
    setBusy(false);
    if (res.error) {
      setAuthError(res.error);
    } else {
      setOtpCode("");
      setVaultPin("");
      setOtpSent(false);
    }
  }

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setAuthError("");
    const res = await unlockVaultWithPin(unlockPin);
    setBusy(false);
    if (res.error) {
      setAuthError(res.error);
    } else {
      setUnlockPin("");
    }
  }

  async function commitInlineEdit(key: keyof CitizenProfileData) {
    const trimmed = editingVal.trim();
    setEditingKey(null);
    if (!trimmed) {
      await deleteProfileField(key);
    } else {
      await saveProfileFields({ [key]: trimmed });
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setProfileDialogOpen(true)}
        aria-label="Кориснички профил"
        className={`relative grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border transition-all ${
          user || hasSavedInfo
            ? "border-primary bg-primary text-xs font-bold text-primary-foreground shadow-xs"
            : "border-border bg-card text-foreground hover:border-primary/50"
        } ${avatarPulse ? "ring-4 ring-emerald-500/45 scale-105" : ""}`}
      >
        {initials ? <span>{initials}</span> : <UserRound className="h-4.5 w-4.5" />}
        {(user || hasSavedInfo) && (
          <span className="absolute -bottom-0.5 -right-0.5 grid h-3.5 w-3.5 place-items-center rounded-full border-2 border-background bg-emerald-600 text-[8px] text-white">
            <Lock className="h-2 w-2" />
          </span>
        )}
      </button>

      <Dialog open={profileDialogOpen} onOpenChange={setProfileDialogOpen}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">
              {user ? "Мој профил" : "Најава на профил"}
            </DialogTitle>
            <DialogDescription className="flex items-center gap-1.5 text-xs">
              <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>Сите зачувани податоци се целосно енкриптирани (AES-256-GCM во Supabase).</span>
            </DialogDescription>
          </DialogHeader>

          {/* 1. SIGNED OUT: Super Simple Email Login / Registration */}
          {!user && (
            <div className="space-y-4 pt-1">
              <div className="grid grid-cols-2 rounded-lg border border-border bg-muted/50 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod("password");
                    setAuthError("");
                    setAuthNotice("");
                  }}
                  className={`cursor-pointer rounded-md py-1.5 transition-colors ${
                    authMethod === "password"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground"
                  }`}
                >
                  Е-пошта и лозинка
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod("otp");
                    setAuthError("");
                    setAuthNotice("");
                  }}
                  className={`cursor-pointer rounded-md py-1.5 transition-colors ${
                    authMethod === "otp"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground"
                  }`}
                >
                  Е-пошта код
                </button>
              </div>

              {authMethod === "password" ? (
                <form onSubmit={handlePasswordSubmit} className="space-y-3">
                  <div>
                    <label htmlFor="prof-email" className="mb-1 block text-xs font-medium">
                      Е-пошта
                    </label>
                    <Input
                      id="prof-email"
                      type="email"
                      required
                      placeholder="ime@primer.mk"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-pass" className="mb-1 block text-xs font-medium">
                      Лозинка (служи и како клуч за енкрипција)
                    </label>
                    <Input
                      id="prof-pass"
                      type="password"
                      required
                      minLength={6}
                      placeholder="Најмалку 6 знаци"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                  <Button type="submit" disabled={busy} className="w-full">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                    {passwordMode === "signin" ? "Најави се" : "Креирај профил"}
                  </Button>
                  <button
                    type="button"
                    onClick={() =>
                      setPasswordMode((m) => (m === "signin" ? "signup" : "signin"))
                    }
                    className="block w-full cursor-pointer text-center text-xs text-primary underline"
                  >
                    {passwordMode === "signin"
                      ? "Немате профил? Регистрирајте се со е-пошта"
                      : "Веќе имате профил? Најавете се"}
                  </button>
                </form>
              ) : !otpSent ? (
                <form onSubmit={handleSendOtp} className="space-y-3">
                  <div>
                    <label htmlFor="otp-email" className="mb-1 block text-xs font-medium">
                      Вашата е-пошта
                    </label>
                    <Input
                      id="otp-email"
                      type="email"
                      required
                      placeholder="ime@primer.mk"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <Button type="submit" disabled={busy} className="w-full">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                    Испрати код на е-пошта
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  <div>
                    <label htmlFor="otp-code" className="mb-1 block text-xs font-medium">
                      Код од е-поштата
                    </label>
                    <Input
                      id="otp-code"
                      type="text"
                      inputMode="numeric"
                      required
                      placeholder="123456"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="otp-pin" className="mb-1 block text-xs font-medium">
                      ПИН за енкрипција на вашите податоци (мин. 4 знаци)
                    </label>
                    <Input
                      id="otp-pin"
                      type="password"
                      required
                      minLength={4}
                      placeholder="Внесете личен ПИН"
                      value={vaultPin}
                      onChange={(e) => setVaultPin(e.target.value)}
                    />
                  </div>
                  <Button type="submit" disabled={busy} className="w-full">
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                    Потврди и отклучи профил
                  </Button>
                </form>
              )}

              {authNotice && <p className="text-xs text-emerald-700">{authNotice}</p>}
              {authError && <p className="text-xs text-destructive">{authError}</p>}
            </div>
          )}

          {/* 2. VAULT LOCKED AFTER PAGE RELOAD: Unlock with PIN / Password */}
          {user && vaultLocked && (
            <form onSubmit={handleUnlock} className="space-y-3 rounded-xl border border-border bg-muted/40 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold">
                <KeyRound className="h-4 w-4 text-primary" />
                Внесете ја вашата лозинка / ПИН за декрипција на зачуваните податоци
              </p>
              <div className="flex gap-2">
                <Input
                  type="password"
                  required
                  placeholder="Лозинка или ПИН"
                  value={unlockPin}
                  onChange={(e) => setUnlockPin(e.target.value)}
                />
                <Button type="submit" disabled={busy}>
                  Отклучи
                </Button>
              </div>
              {authError && <p className="text-xs text-destructive">{authError}</p>}
            </form>
          )}

          {/* 3. USER INFORMATION SECTION ("Мои податоци") */}
          {(user || hasSavedInfo) && (
            <div className="mt-2 space-y-3 border-t border-border pt-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Мои податоци ({savedEntries.length})
                </h3>
                {user?.email && (
                  <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                )}
              </div>

              {savedEntries.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
                  Немате зачувани податоци. Додајте поле подолу или кажете му ги на CivicAI во разговорот.
                </p>
              ) : (
                <ul className="divide-y divide-border rounded-xl border border-border bg-background">
                  {savedEntries.map((item) => {
                    const rawVal = profile[item.key] ?? "";
                    const isEmbg = item.sensitive;
                    const displayVal =
                      isEmbg && !showEmbg && rawVal.length === 13
                        ? `${rawVal.slice(0, 4)}•••••••${rawVal.slice(11)}`
                        : rawVal;

                    return (
                      <li key={item.key} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                        <div className="min-w-0 flex-1">
                          <span className="block text-[10.5px] text-muted-foreground">
                            {item.label}
                          </span>
                          {editingKey === item.key ? (
                            <div className="mt-1 flex items-center gap-1">
                              <Input
                                value={editingVal}
                                onChange={(e) => setEditingVal(e.target.value)}
                                className="h-7 text-xs"
                                autoFocus
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") void commitInlineEdit(item.key);
                                  if (e.key === "Escape") setEditingKey(null);
                                }}
                              />
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7"
                                onClick={() => void commitInlineEdit(item.key)}
                              >
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              </Button>
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7"
                                onClick={() => setEditingKey(null)}
                              >
                                <X className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          ) : (
                            <span className="block truncate font-semibold text-foreground">
                              {displayVal}
                            </span>
                          )}
                        </div>

                        {editingKey !== item.key && (
                          <div className="flex shrink-0 items-center gap-0.5">
                            {isEmbg && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => setShowEmbg((v) => !v)}
                                aria-label={showEmbg ? "Скриј ЕМБГ" : "Прикажи ЕМБГ"}
                              >
                                {showEmbg ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                              </Button>
                            )}
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              aria-label={`Измени ${item.label}`}
                              onClick={() => {
                                setEditingKey(item.key);
                                setEditingVal(rawVal);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive"
                              aria-label={`Избриши ${item.label}`}
                              onClick={() => void deleteProfileField(item.key)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              {/* Quick Add Field Pills */}
              {emptyEntries.length > 0 && editingKey === null && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {emptyEntries.slice(0, 5).map((emptyField) => (
                    <button
                      key={emptyField.key}
                      type="button"
                      onClick={() => {
                        setEditingKey(emptyField.key);
                        setEditingVal("");
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-dashed border-border px-2.5 py-1 text-[11px] text-muted-foreground hover:border-primary hover:text-primary"
                    >
                      <Plus className="h-3 w-3" /> {emptyField.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Add Field Inline Input when adding a brand new field */}
              {editingKey && !savedEntries.some((s) => s.key === editingKey) && (
                <div className="rounded-lg border border-border bg-muted/30 p-2.5">
                  <span className="mb-1 block text-[11px] font-medium">
                    {PROFILE_DISPLAY_FIELDS.find((f) => f.key === editingKey)?.label}
                  </span>
                  <div className="flex gap-1.5">
                    <Input
                      value={editingVal}
                      onChange={(e) => setEditingVal(e.target.value)}
                      className="h-8 text-xs"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void commitInlineEdit(editingKey);
                        if (e.key === "Escape") setEditingKey(null);
                      }}
                    />
                    <Button
                      type="button"
                      size="sm"
                      className="h-8"
                      onClick={() => void commitInlineEdit(editingKey)}
                    >
                      Зачувај
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                {hasSavedInfo && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => void clearAllProfileData()}
                    className="h-8 text-xs text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Избриши ги сите податоци
                  </Button>
                )}
                {user && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void signOut()}
                    className="ml-auto h-8 text-xs"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Одјава
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
