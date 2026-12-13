import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import {
  decryptProfilePayload,
  decryptProfileWithLegacyRecovery,
  deleteEncryptedProfileFromSupabase,
  encryptProfilePayload,
  loadEncryptedProfileFromSupabase,
  saveEncryptedProfileToSupabase,
  type EncryptedProfileEnvelope,
} from "@/lib/profile-vault";

import { mergeProfileUpdates, visibleProfileSections, type ProfileSection, type ProfileUpdate } from "@/lib/profile-sections";

export type CitizenProfileData = {
  firstName: string;
  lastName: string;
  fullName: string;
  embg: string;
  idCardNumber: string;
  citizenship: string;
  occupation: string;
  street: string;
  houseNumber: string;
  entrance: string;
  apartment: string;
  address: string;
  city: string;
  postalCode: string;
  municipality: string;
  country: string;
  phone: string;
  email: string;
  website: string;
  insuranceNumber: string;
  otherParent: string;
  childName: string;
  childBirthDate: string;
  childBirthPlace: string;
  childEmbg: string;
  companyName: string;
  companyNameLatin: string;
  shortName: string;
  companyStreet: string;
  companyHouseNumber: string;
  companyCity: string;
  companyMunicipality: string;
  companyAddress: string;
  nkdCode: string;
  activity: string;
  foundingCapital: string;
  capitalCurrency: string;
  capitalAmount: string;
  bankName: string;
  bankAccount: string;
  accountantName: string;
  accountantEmbg: string;
  coFounders: string;
  coFounderName: string;
  coFounderStreet: string;
  coFounderHouseNumber: string;
  coFounderAddress: string;
  coFounderCitizenship: string;
  coFounderIdCard: string;
  coFounderOccupation: string;
  coFounderEmbg: string;
  coFounderShare: string;
  member1Percent: string;
  member2Percent: string;
  member1Contribution: string;
  member2Contribution: string;
  managerName: string;
  managerCitizenship: string;
  managerEmbg: string;
  managerIdCard: string;
  managerStreet: string;
  managerHouseNumber: string;
  managerAddress: string;
  managerOccupation: string;
  manager2Name: string;
  manager2Citizenship: string;
  manager2Embg: string;
  manager2IdCard: string;
  manager2Street: string;
  manager2HouseNumber: string;
  manager2Address: string;
  manager2Occupation: string;
  docDate: string;
  estimatedTurnover: string;
  startDate: string;
  facilityType: string;
  facilitySizeM2: string;
  facilityCapacity: string;
  taxNumberEdb: string;
  companyEmbs: string;
  changeDescription: string;
};

export type BusinessSectorPresetId = "bakery-food" | "it-services" | "retail-trade";

export const PROFILE_DISPLAY_FIELDS: {
  key: keyof CitizenProfileData;
  label: string;
  sensitive?: boolean | undefined;
}[] = [
  { key: "fullName", label: "Име и презиме" },
  { key: "embg", label: "ЕМБГ", sensitive: true },
  { key: "address", label: "Адреса на живеење" },
  { key: "city", label: "Град" },
  { key: "municipality", label: "Општина" },
  { key: "phone", label: "Телефон" },
  { key: "email", label: "Е-пошта" },
  { key: "occupation", label: "Занимање" },
  { key: "companyName", label: "Назив на бизнис" },
  { key: "companyAddress", label: "Адреса на седиште" },
  { key: "activity", label: "Дејност" },
  { key: "bankName", label: "Деловна банка" },
];

export const SECTOR_PROFILE_DEFAULTS: Record<
  BusinessSectorPresetId,
  Pick<
    CitizenProfileData,
    | "nkdCode"
    | "activity"
    | "facilityType"
    | "facilitySizeM2"
    | "facilityCapacity"
  >
> = {
  "bakery-food": {
    nkdCode: "10.71",
    activity: "Производство на леб; производство на свежи печива и слатки",
    facilityType: "Пекара — производствен и продажен објект",
    facilitySizeM2: "85 м²",
    facilityCapacity: "450 единици дневно",
  },
  "it-services": {
    nkdCode: "62.01",
    activity: "Компјутерско програмирање и софтверски услуги",
    facilityType: "Канцелариски простор",
    facilitySizeM2: "55 м²",
    facilityCapacity: "10 работни места",
  },
  "retail-trade": {
    nkdCode: "47.19",
    activity: "Трговија на мало во неспецијализирани продавници",
    facilityType: "Малопродажен објект",
    facilitySizeM2: "70 м²",
    facilityCapacity: "Малопродажен салон",
  },
};

export const DEMO_INITIAL_PROFILE: Partial<CitizenProfileData> = {
  firstName: "Александар",
  lastName: "Гапковски",
  fullName: "Александар Гапковски",
};

export const DEMO_CITIZEN_PROFILE: Partial<CitizenProfileData> = {
  firstName: "Александар",
  lastName: "Гапковски",
  fullName: "Александар Гапковски",
  embg: "1408995450027",
  idCardNumber: "А0482915",
  citizenship: "Република Северна Македонија",
  occupation: "Дипломиран економист",
  street: "Бул. Партизански одреди",
  houseNumber: "42",
  entrance: "1",
  apartment: "8",
  address: "Бул. Партизански одреди бр. 42",
  city: "Скопје",
  postalCode: "1000",
  municipality: "Карпош",
  country: "РС Македонија",
  phone: "+389 70 234 567",
  email: "aleksandar.gapkovski@primer.mk",
  website: "www.zlatnoklasje.mk",
  insuranceNumber: "1004589231",
  otherParent: "Марија Гапковска",
  childName: "Лука Гапковски",
  childBirthDate: "05.12.2026",
  childBirthPlace: "Скопје",
  childEmbg: "0512026450014",
  companyName: "ЗЛАТНО КЛАСЈЕ",
  companyNameLatin: "ZLATNO KLASJE",
  shortName: "ЗЛАТНО КЛАСЈЕ",
  companyStreet: "Ул. Орце Николов",
  companyHouseNumber: "118",
  companyCity: "Скопје",
  companyMunicipality: "Центар",
  companyAddress: "Ул. Орце Николов бр. 118, Центар, Скопје",
  nkdCode: "10.71",
  activity: "Производство на леб; производство на свежи печива и слатки",
  foundingCapital: "5.000",
  capitalCurrency: "евра",
  capitalAmount: "5.000 евра",
  bankName: "Комерцијална банка АД Скопје",
  bankAccount: "300000001234567",
  accountantName: "Елена Стојановска (Актива ДООЕЛ)",
  accountantEmbg: "2408987455012",
  coFounders: "Ана Николовска (50% удел — 2.500 евра)",
  coFounderName: "Ана Николовска",
  coFounderStreet: "Ул. Македонија",
  coFounderHouseNumber: "14",
  coFounderAddress: "Ул. Македонија бр. 14",
  coFounderCitizenship: "Република Северна Македонија",
  coFounderIdCard: "А0739182",
  coFounderOccupation: "Дипломиран инженер",
  coFounderEmbg: "1903995455024",
  coFounderShare: "2.500 евра (50%)",
  member1Percent: "50",
  member2Percent: "50",
  member1Contribution: "2.500 евра",
  member2Contribution: "2.500 евра",
  estimatedTurnover: "3.200.000",
  startDate: "15.12.2026",
  facilityType: "Занаетчиска пекара — производствен и продажен објект",
  facilitySizeM2: "85 м²",
  facilityCapacity: "450 печива дневно",
};

export function normalizeProfileDerivatives(
  input: Partial<CitizenProfileData>,
): Partial<CitizenProfileData> {
  const next: Partial<CitizenProfileData> = { ...input };
  const full = (next.fullName ?? "").trim();
  const fn = (next.firstName ?? "").trim();
  const ln = (next.lastName ?? "").trim();

  if (fn && ln && full && full !== `${fn} ${ln}`) {
    // If fullName was updated directly, sync firstName & lastName from fullName
    const parts = full.split(/\s+/);
    if (parts.length >= 2) {
      next.firstName = parts[0]!;
      next.lastName = parts.slice(1).join(" ");
    } else {
      next.firstName = parts[0]!;
    }
  } else if (full && (!fn || !ln)) {
    const parts = full.split(/\s+/);
    if (!fn && parts[0]) next.firstName = parts[0];
    if (!ln && parts.length > 1) next.lastName = parts.slice(1).join(" ");
  } else if (!full && (fn || ln)) {
    next.fullName = `${fn} ${ln}`.trim();
  }

  if (next.companyName && !next.shortName) {
    next.shortName = next.companyName;
  }
  if (next.address && !next.street) {
    const numSplit = /^(.*?)\s+(?:бр\.?\s*)?(\d+[А-Яа-яA-Za-z0-9/-]*)$/i.exec(next.address.trim());
    if (numSplit?.[1] && numSplit[2]) {
      next.street = numSplit[1].trim();
      next.houseNumber = numSplit[2].trim();
    } else {
      next.street = next.address.trim();
    }
  }
  if (next.companyAddress && !next.companyStreet) {
    const numSplit = /^(.*?)\s+(?:бр\.?\s*)?(\d+[А-Яа-яA-Za-z0-9/-]*)$/i.exec(
      next.companyAddress.trim(),
    );
    if (numSplit?.[1] && numSplit[2]) {
      next.companyStreet = numSplit[1].trim();
      next.companyHouseNumber = numSplit[2].trim();
    } else {
      next.companyStreet = next.companyAddress.trim();
    }
  }
  if (next.city && !next.companyCity) next.companyCity = next.city;
  if (next.municipality && !next.companyMunicipality) next.companyMunicipality = next.municipality;

  return next;
}

export function buildSectorPreviewProfile(
  sector: BusinessSectorPresetId,
  customOverrides?: Partial<CitizenProfileData>,
): Partial<CitizenProfileData> {
  return normalizeProfileDerivatives({
    ...SECTOR_PROFILE_DEFAULTS[sector],
    ...customOverrides,
  });
}

type CitizenProfileContextValue = {
  user: User | null;
  authReady: boolean;
  profile: Partial<CitizenProfileData>;
  sections: ProfileSection[];
  saveProfileUpdates: (updates: ProfileUpdate[], localFields?: Partial<CitizenProfileData>) => Promise<{ savedEncrypted: boolean }>;
  deleteProfileItem: (sectionId: string, itemId: string) => Promise<void>;
  vaultLocked: boolean;
  profileDialogOpen: boolean;
  avatarPulse: boolean;
  setProfileDialogOpen: (open: boolean) => void;
  sendEmailOtp: (email: string) => Promise<{ error?: string | undefined }>;
  verifyEmailOtp: (email: string, code: string, vaultPin: string) => Promise<{ error?: string | undefined }>;
  signInWithEmailPassword: (
    email: string,
    password: string,
    mode: "signin" | "signup",
  ) => Promise<{ error?: string | undefined; needsEmailConfirm?: boolean | undefined }>;
  unlockVaultWithPin: (pin: string) => Promise<{ error?: string | undefined }>;
  saveProfileFields: (fields: Partial<CitizenProfileData>) => Promise<{ savedEncrypted: boolean }>;
  deleteProfileField: (key: keyof CitizenProfileData) => Promise<void>;
  clearAllProfileData: () => Promise<void>;
  signOut: () => Promise<void>;
};

const CitizenProfileContext = createContext<CitizenProfileContextValue | null>(null);

export function CitizenProfileProvider({
  children,
  initialProfile,
}: {
  children: ReactNode;
  initialProfile?: Partial<CitizenProfileData> | undefined;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<Partial<CitizenProfileData>>(() =>
    initialProfile ? normalizeProfileDerivatives(initialProfile) : {},
  );
  const [customSections, setCustomSections] = useState<ProfileSection[]>([]);
  const [vaultSecret, setVaultSecret] = useState<string>("");
  const [lockedEnvelope, setLockedEnvelope] = useState<EncryptedProfileEnvelope | null>(null);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [avatarPulse, setAvatarPulse] = useState(false);

  const triggerAvatarPulse = useCallback(() => {
    setAvatarPulse(true);
    setTimeout(() => setAvatarPulse(false), 1200);
  }, []);

  // Hydrate Supabase Auth session on mount
  useEffect(() => {
    let mounted = true;
    try {
      void supabase.auth
        .getSession()
        .then(({ data }) => {
          if (!mounted) return;
          setUser(data.session?.user ?? null);
          setAuthReady(true);
        })
        .catch(() => {
          if (mounted) setAuthReady(true);
        });

      const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!mounted) return;
        setUser(session?.user ?? null);
      });

      return () => {
        mounted = false;
        sub.subscription.unsubscribe();
      };
    } catch {
      setAuthReady(true);
      return () => {
        mounted = false;
      };
    }
  }, []);

  // Load encrypted profile envelope whenever authenticated user changes
  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setLockedEnvelope(null);
      return;
    }

    void (async () => {
      const env = await loadEncryptedProfileFromSupabase(user.id);
      if (cancelled) return;
      if (!env) {
        setLockedEnvelope(null);
        if (user.email) {
          setProfile((prev) => (prev.email ? prev : { ...prev, email: user.email! }));
        }
        return;
      }

      if (vaultSecret) {
        try {
          const { sections = [], ...decrypted } = await decryptProfilePayload(env, vaultSecret);
          setCustomSections(sections);
          if (!cancelled) {
            setProfile((prev) => normalizeProfileDerivatives({ ...decrypted, ...prev }));
            setLockedEnvelope(null);
          }
          return;
        } catch {
          // Secret mismatch -> require PIN unlock
        }
      }
      setLockedEnvelope(env);
    })();

    return () => {
      cancelled = true;
    };
  }, [user, vaultSecret]);

  const persistMerged = useCallback(
    async (
      nextProfile: Partial<CitizenProfileData>,
      explicitSecret?: string,
      explicitUser?: User | null,
      sections = customSections,
    ): Promise<boolean> => {
      const activeUser = explicitUser !== undefined ? explicitUser : user;
      const activeSecret = explicitSecret || vaultSecret;
      if (!activeUser || !activeSecret) return false;

      const envelope = await encryptProfilePayload({ ...nextProfile, sections }, activeSecret);
      const result = await saveEncryptedProfileToSupabase(activeUser.id, envelope);
      return result.syncedRemote;
    },
    [user, vaultSecret, customSections],
  );

  const sendEmailOtp = useCallback(async (email: string) => {
    const trimmed = email.trim();
    if (!trimmed) return { error: "Внесете важечка е-пошта." };
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: trimmed,
        options: { shouldCreateUser: true },
      });
      if (error) return { error: error.message };
      return {};
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Грешка при испраќање код." };
    }
  }, []);

  const verifyEmailOtp = useCallback(
    async (email: string, code: string, vaultPin: string) => {
      const trimmedEmail = email.trim();
      const trimmedCode = code.trim();
      const pin = vaultPin.trim();
      if (!trimmedCode) return { error: "Внесете го кодот од е-поштата." };
      if (pin.length < 4) return { error: "Поставете ПИН за енкрипција (најмалку 4 знаци)." };

      try {
        const { data, error } = await supabase.auth.verifyOtp({
          email: trimmedEmail,
          token: trimmedCode,
          type: "email",
        });
        if (error) return { error: error.message };

        setVaultSecret(pin);
        if (data.user) {
          setUser(data.user);
          const existingEnv = await loadEncryptedProfileFromSupabase(data.user.id);
          if (existingEnv) {
            try {
              const { sections = [], ...dec } = await decryptProfileWithLegacyRecovery(existingEnv, pin, data.user.id);
              setCustomSections(sections);
              const merged = normalizeProfileDerivatives({ ...dec, ...profile, email: trimmedEmail });
              setProfile(merged);
              setLockedEnvelope(null);
              await persistMerged(merged, pin, data.user, sections);
            } catch {
              setLockedEnvelope(existingEnv);
              return { error: "Погрешен ПИН за постоечкиот енкриптиран профил." };
            }
          } else {
            const merged = normalizeProfileDerivatives({ ...profile, email: trimmedEmail });
            setProfile(merged);
            await persistMerged(merged, pin, data.user);
          }
        }
        triggerAvatarPulse();
        return {};
      } catch (err) {
        return { error: err instanceof Error ? err.message : "Неуспешна верификација." };
      }
    },
    [persistMerged, profile, triggerAvatarPulse],
  );

  const signInWithEmailPassword = useCallback(
    async (email: string, password: string, mode: "signin" | "signup") => {
      const trimmedEmail = email.trim();
      if (!trimmedEmail || password.length < 6) {
        return { error: "Внесете е-пошта и лозинка од најмалку 6 знаци." };
      }
      try {
        const result =
          mode === "signup"
            ? await supabase.auth.signUp({ email: trimmedEmail, password })
            : await supabase.auth.signInWithPassword({ email: trimmedEmail, password });

        if (result.error) return { error: result.error.message };
        if (mode === "signup" && result.data.user && !result.data.session) {
          return { needsEmailConfirm: true };
        }

        // Derive client-side AES-256-GCM encryption key directly from password in browser RAM!
        setVaultSecret(password);
        if (result.data.user) {
          setUser(result.data.user);
          const existingEnv = await loadEncryptedProfileFromSupabase(result.data.user.id);
          if (existingEnv) {
            try {
              const { sections = [], ...dec } = await decryptProfileWithLegacyRecovery(existingEnv, password, result.data.user.id);
              setCustomSections(sections);
              const merged = normalizeProfileDerivatives({ ...dec, ...profile, email: trimmedEmail });
              setProfile(merged);
              setLockedEnvelope(null);
              await persistMerged(merged, password, result.data.user, sections);
            } catch {
              setLockedEnvelope(existingEnv);
            }
          } else {
            const merged = normalizeProfileDerivatives({ ...profile, email: trimmedEmail });
            setProfile(merged);
            await persistMerged(merged, password, result.data.user);
          }
        }
        triggerAvatarPulse();
        return {};
      } catch (err) {
        return { error: err instanceof Error ? err.message : "Најавата не успеа." };
      }
    },
    [persistMerged, profile, triggerAvatarPulse],
  );

  const unlockVaultWithPin = useCallback(
    async (pin: string) => {
      if (!lockedEnvelope) {
        if (pin.trim().length < 4) return { error: "ПИН мора да има најмалку 4 знаци." };
        setVaultSecret(pin.trim()); return {};
      }
      try {
        const { sections = [], ...dec } = await decryptProfileWithLegacyRecovery(lockedEnvelope, pin.trim(), user!.id);
        setCustomSections(sections);
        setVaultSecret(pin.trim());
        setProfile((prev) => normalizeProfileDerivatives({ ...dec, ...prev }));
        setLockedEnvelope(null);
        await persistMerged(dec, pin.trim(), user, sections);
        triggerAvatarPulse();
        return {};
      } catch {
        return { error: "Погрешен ПИН / лозинка за декрипција." };
      }
    },
    [lockedEnvelope, triggerAvatarPulse, user, persistMerged],
  );

  const saveProfileFields = useCallback(
    async (fields: Partial<CitizenProfileData>) => {
      if (user && (!vaultSecret || lockedEnvelope)) throw new Error("Отклучете го профилот пред зачувување.");
      const merged = normalizeProfileDerivatives({ ...profile, ...fields });
      setProfile(merged);
      triggerAvatarPulse();

      if (user) {
        const saved = await persistMerged(merged);
        return { savedEncrypted: saved };
      }
      return { savedEncrypted: false };
    },
    [persistMerged, profile, triggerAvatarPulse, user, vaultSecret, lockedEnvelope],
  );

  const deleteProfileField = useCallback(
    async (key: keyof CitizenProfileData) => {
      if (user && (!vaultSecret || lockedEnvelope)) throw new Error("Отклучете го профилот пред промени.");
      const next = { ...profile };
      delete next[key];
      if (key === "fullName") {
        delete next.firstName;
        delete next.lastName;
      }
      const sections = customSections.map((s) => ({ ...s, items: s.items.filter((i) => i.fieldKey !== key) }));
      setCustomSections(sections);
      setProfile(next);
      if (user) {
        await persistMerged(next, undefined, undefined, sections);
      }
    },
    [persistMerged, profile, user, vaultSecret, lockedEnvelope, customSections],
  );

  const saveProfileUpdates = useCallback(async (updates: ProfileUpdate[], localFields: Partial<CitizenProfileData> = {}) => {
    if (user && (!vaultSecret || lockedEnvelope)) throw new Error("Отклучете го профилот пред зачувување.");
    const sections = mergeProfileUpdates(customSections, updates);
    const fields = Object.fromEntries(updates.filter((u) => u.field_key).map((u) => [u.field_key, u.value]));
    const merged = normalizeProfileDerivatives({ ...profile, ...localFields, ...fields });
    setCustomSections(sections); setProfile(merged); triggerAvatarPulse();
    return { savedEncrypted: await persistMerged(merged, undefined, undefined, sections) };
  }, [user, vaultSecret, lockedEnvelope, customSections, profile, persistMerged, triggerAvatarPulse]);

  const deleteProfileItem = useCallback(async (sectionId: string, itemId: string) => {
    const item = visibleProfileSections(profile, customSections).find((s) => s.id === sectionId)?.items.find((i) => i.id === itemId);
    if (item?.fieldKey) { await deleteProfileField(item.fieldKey); return; }
    if (user && (!vaultSecret || lockedEnvelope)) throw new Error("Отклучете го профилот пред промени.");
    const sections = customSections.map((s) => s.id === sectionId ? { ...s, items: s.items.filter((i) => i.id !== itemId) } : s);
    setCustomSections(sections);
    await persistMerged(profile, undefined, undefined, sections);
  }, [profile, customSections, deleteProfileField, user, vaultSecret, lockedEnvelope, persistMerged]);

  const clearAllProfileData = useCallback(async () => {
    setProfile({});
    setCustomSections([]);
    setLockedEnvelope(null);
    if (user) {
      await deleteEncryptedProfileFromSupabase(user.id);
    }
  }, [user]);

  const signOut = useCallback(async () => {
    setProfile({});
    setCustomSections([]);
    setVaultSecret("");
    setLockedEnvelope(null);
    setUser(null);
    try {
      await supabase.auth.signOut();
    } catch {
      // Ignore offline signout error
    }
  }, []);

  const value = useMemo<CitizenProfileContextValue>(
    () => ({
      user,
      authReady,
      profile,
      sections: visibleProfileSections(profile, customSections),
      saveProfileUpdates, deleteProfileItem,
      vaultLocked: Boolean(user && (lockedEnvelope || !vaultSecret)),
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
    }),
    [
      user,
      authReady,
      profile,
      customSections, saveProfileUpdates, deleteProfileItem, vaultSecret,
      lockedEnvelope,
      profileDialogOpen,
      avatarPulse,
      sendEmailOtp,
      verifyEmailOtp,
      signInWithEmailPassword,
      unlockVaultWithPin,
      saveProfileFields,
      deleteProfileField,
      clearAllProfileData,
      signOut,
    ],
  );

  return <CitizenProfileContext.Provider value={value}>{children}</CitizenProfileContext.Provider>;
}

const FALLBACK_CONTEXT: CitizenProfileContextValue = {
  user: null,
  authReady: true,
  profile: {},
  sections: [], saveProfileUpdates: async () => ({ savedEncrypted: false }), deleteProfileItem: async () => {},
  vaultLocked: false,
  profileDialogOpen: false,
  avatarPulse: false,
  setProfileDialogOpen: () => {},
  sendEmailOtp: async () => ({}),
  verifyEmailOtp: async () => ({}),
  signInWithEmailPassword: async () => ({}),
  unlockVaultWithPin: async () => ({}),
  saveProfileFields: async () => ({ savedEncrypted: false }),
  deleteProfileField: async () => {},
  clearAllProfileData: async () => {},
  signOut: async () => {},
};

export function useCitizenProfile(): CitizenProfileContextValue {
  return useContext(CitizenProfileContext) ?? FALLBACK_CONTEXT;
}
