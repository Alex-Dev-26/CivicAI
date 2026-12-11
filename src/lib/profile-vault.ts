import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { CitizenProfileData } from "@/lib/citizen-profile";

export type EncryptedProfileEnvelope = {
  ciphertext: string;
  iv: string;
  salt: string;
  updated_at?: string | undefined;
};

type CitizenProfilesTable = {
  Row: {
    user_id: string;
    ciphertext: string;
    iv: string;
    salt: string;
    updated_at: string;
  };
  Insert: {
    user_id: string;
    ciphertext: string;
    iv: string;
    salt: string;
    updated_at?: string | undefined;
  };
  Update: {
    ciphertext?: string | undefined;
    iv?: string | undefined;
    salt?: string | undefined;
    updated_at?: string | undefined;
  };
  Relationships: [];
};

type ExtendedDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables"> & {
    Tables: Database["public"]["Tables"] & {
      citizen_profiles: CitizenProfilesTable;
    };
  };
};

function typedProfilesClient(): SupabaseClient<ExtendedDatabase> {
  return supabase as unknown as SupabaseClient<ExtendedDatabase>;
}

const PBKDF2_ITERATIONS = 100_000;
const ENCRYPTED_MIRROR_PREFIX = "civicai_enc_vault_v1:";

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function deriveAesGcmKey(
  secret: string,
  salt: Uint8Array,
): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt as unknown as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/**
 * Encrypts citizen profile fields client-side using Web Crypto AES-256-GCM.
 * Returns only Base64 ciphertext, IV, and PBKDF2 salt — zero plaintext leaves the browser.
 */
export async function encryptProfilePayload(
  data: Partial<CitizenProfileData>,
  secret: string,
): Promise<EncryptedProfileEnvelope> {
  if (!secret) {
    throw new Error("Missing encryption secret");
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesGcmKey(secret, salt);
  const plaintext = new TextEncoder().encode(JSON.stringify(data));
  const encryptedBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as unknown as BufferSource },
    key,
    plaintext,
  );

  return {
    ciphertext: bytesToBase64(new Uint8Array(encryptedBuffer)),
    iv: bytesToBase64(iv),
    salt: bytesToBase64(salt),
  };
}

/**
 * Decrypts an AES-256-GCM envelope back into citizen profile fields inside browser memory.
 */
export async function decryptProfilePayload(
  envelope: EncryptedProfileEnvelope,
  secret: string,
): Promise<Partial<CitizenProfileData>> {
  const salt = base64ToBytes(envelope.salt);
  const iv = base64ToBytes(envelope.iv);
  const ciphertext = base64ToBytes(envelope.ciphertext);
  const key = await deriveAesGcmKey(secret, salt);
  const decryptedBuffer = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv as unknown as BufferSource },
    key,
    ciphertext as unknown as BufferSource,
  );
  const json = new TextDecoder().decode(decryptedBuffer);
  const parsed: unknown = JSON.parse(json);
  if (!parsed || typeof parsed !== "object") return {};
  return parsed as Partial<CitizenProfileData>;
}

function writeEncryptedMirror(userId: string, envelope: EncryptedProfileEnvelope | null): void {
  if (typeof window === "undefined") return;
  try {
    const key = `${ENCRYPTED_MIRROR_PREFIX}${userId}`;
    if (!envelope) {
      window.localStorage.removeItem(key);
    } else {
      // Stores ONLY AES-256-GCM ciphertext envelope (never plaintext) as resilience mirror
      window.localStorage.setItem(key, JSON.stringify(envelope));
    }
  } catch {
    // Ignore storage quota or sandbox blocks
  }
}

function readEncryptedMirror(userId: string): EncryptedProfileEnvelope | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${ENCRYPTED_MIRROR_PREFIX}${userId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as EncryptedProfileEnvelope;
    if (parsed?.ciphertext && parsed?.iv && parsed?.salt) return parsed;
    return null;
  } catch {
    return null;
  }
}

export async function saveEncryptedProfileToSupabase(
  userId: string,
  envelope: EncryptedProfileEnvelope,
): Promise<{ syncedRemote: boolean }> {
  const updated_at = new Date().toISOString();
  const record = { ...envelope, updated_at };
  writeEncryptedMirror(userId, record);

  try {
    const client = typedProfilesClient();
    const { error } = await client.from("citizen_profiles").upsert(
      {
        user_id: userId,
        ciphertext: envelope.ciphertext,
        iv: envelope.iv,
        salt: envelope.salt,
        updated_at,
      },
      { onConflict: "user_id" },
    );
    if (error) {
      return { syncedRemote: false };
    }
    return { syncedRemote: true };
  } catch {
    return { syncedRemote: false };
  }
}

export async function loadEncryptedProfileFromSupabase(
  userId: string,
): Promise<EncryptedProfileEnvelope | null> {
  try {
    const client = typedProfilesClient();
    const { data, error } = await client
      .from("citizen_profiles")
      .select("ciphertext, iv, salt, updated_at")
      .eq("user_id", userId)
      .maybeSingle();

    if (!error && data?.ciphertext && data?.iv && data?.salt) {
      const envelope: EncryptedProfileEnvelope = {
        ciphertext: data.ciphertext,
        iv: data.iv,
        salt: data.salt,
        updated_at: data.updated_at,
      };
      writeEncryptedMirror(userId, envelope);
      return envelope;
    }
  } catch {
    // Fall back to local encrypted mirror if offline or migration pending
  }

  return readEncryptedMirror(userId);
}

export async function deleteEncryptedProfileFromSupabase(userId: string): Promise<void> {
  writeEncryptedMirror(userId, null);
  try {
    const client = typedProfilesClient();
    await client.from("citizen_profiles").delete().eq("user_id", userId);
  } catch {
    // Ignore network error after clearing mirror
  }
}
