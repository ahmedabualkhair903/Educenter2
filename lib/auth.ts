"use client";

import { clearTokens } from "./api";

const AUTH_COOKIE = "manara-auth";
const AUTH_STORAGE_KEY = "manara-user";
const LOCAL_ACCOUNTS_KEY = "manara-local-accounts";
const AUTH_CHANGE_EVENT = "manara-auth-change";
const PASSWORD_HASH_ITERATIONS = 120_000;
const DEFAULT_DEMO_USERNAME = "admin";
const DEFAULT_DEMO_PASSWORD = "admin123";
let cachedUserJson: string | null | undefined;
let cachedUser: AuthUser | null = null;

export type AuthUser = {
  id: string;
  name: string;
  username: string;
  email: string;
  role: "admin" | "secretary" | "teacher" | "employee" | "owner";
};

type LocalAccount = AuthUser & {
  salt: string;
  passwordHash: string;
};

// ─── Cookie helpers ───────────────────────────────────────────────────────────

function setAuthCookie() {
  document.cookie = `${AUTH_COOKIE}=true; path=/; max-age=${
    60 * 60 * 24 * 7
  }; SameSite=Lax`;
}

function clearAuthCookie() {
  document.cookie = `${AUTH_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}

async function loadLocalAccounts(): Promise<LocalAccount[]> {
  const storedAccounts = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
  if (!storedAccounts) {
    const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
    const demoAccount: LocalAccount = {
      id: crypto.randomUUID(),
      name: "مدير النظام",
      username: DEFAULT_DEMO_USERNAME,
      email: "admin@educenter.local",
      role: "admin",
      salt,
      passwordHash: await derivePasswordHash(DEFAULT_DEMO_PASSWORD, salt),
    };

    localStorage.setItem(
      LOCAL_ACCOUNTS_KEY,
      JSON.stringify([demoAccount]),
    );
    return [demoAccount];
  }

  let accounts: unknown;
  try {
    accounts = JSON.parse(storedAccounts);
  } catch {
    throw new Error("تعذر قراءة الحسابات المحفوظة في هذا المتصفح.");
  }

  if (!Array.isArray(accounts)) {
    throw new Error("بيانات الحسابات المحفوظة غير صالحة.");
  }

  return accounts as LocalAccount[];
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

async function derivePasswordHash(
  password: string,
  salt: string,
): Promise<string> {
  if (!/^[\da-f]{32}$/i.test(salt)) {
    throw new Error("بيانات الحساب المحفوظة غير صالحة.");
  }

  const saltBytes = new Uint8Array(
    salt.match(/.{2}/g)!.map((byte) => Number.parseInt(byte, 16)),
  );
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const hash = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations: PASSWORD_HASH_ITERATIONS,
      hash: "SHA-256",
    },
    key,
    256,
  );

  return bytesToHex(new Uint8Array(hash));
}

function startLocalSession(user: AuthUser): void {
  clearTokens();
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
  setAuthCookie();
  notifyAuthChange();
}

function notifyAuthChange(): void {
  cachedUserJson = undefined;
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export async function login(
  username: string,
  password: string,
): Promise<AuthUser> {
  if (!username.trim() || !password.trim()) {
    throw new Error("بيانات تسجيل الدخول غير صحيحة.");
  }

  const identifier = username.trim().toLowerCase();
  const account = (await loadLocalAccounts()).find(
    (localAccount) =>
      localAccount.email.toLowerCase() === identifier ||
      localAccount.username.toLowerCase() === identifier,
  );

  if (!account) {
    throw new Error("الحساب غير موجود. أنشئ حسابًا جديدًا أولًا.");
  }

  const submittedHash = await derivePasswordHash(
    password.trim(),
    account.salt,
  );
  if (submittedHash !== account.passwordHash) {
    throw new Error("كلمة المرور غير صحيحة.");
  }

  const user: AuthUser = {
    id: account.id,
    name: account.name,
    username: account.username,
    email: account.email,
    role: account.role,
  };
  startLocalSession(user);

  return user;
}

export async function register(
  name: string,
  email: string,
  phone: string,
  password: string,
): Promise<AuthUser> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!name.trim() || !normalizedEmail || !phone.trim() || !password.trim()) {
    throw new Error("يرجى استكمال بيانات التسجيل.");
  }

  const accounts = await loadLocalAccounts();
  if (
    accounts.some(
      (account) => account.email.toLowerCase() === normalizedEmail,
    )
  ) {
    throw new Error("يوجد حساب مسجل بهذا البريد الإلكتروني بالفعل.");
  }

  const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
  const user: AuthUser = {
    id: crypto.randomUUID(),
    name: name.trim(),
    username: normalizedEmail,
    email: normalizedEmail,
    role: "owner",
  };
  const account: LocalAccount = {
    ...user,
    salt,
    passwordHash: await derivePasswordHash(password.trim(), salt),
  };

  localStorage.setItem(
    LOCAL_ACCOUNTS_KEY,
    JSON.stringify([...accounts, account]),
  );
  startLocalSession(user);

  return user;
}

export async function logout(): Promise<void> {
  clearTokens();
  localStorage.removeItem(AUTH_STORAGE_KEY);
  clearAuthCookie();
  notifyAuthChange();
}

export function getCurrentUser(): AuthUser | null {
  if (typeof window === "undefined") return null;

  let storedUser: string | null;
  try {
    storedUser = localStorage.getItem(AUTH_STORAGE_KEY);
  } catch {
    return null;
  }

  if (storedUser === cachedUserJson) return cachedUser;

  cachedUserJson = storedUser;
  try {
    cachedUser = storedUser
      ? (JSON.parse(storedUser) as AuthUser)
      : null;
  } catch {
    cachedUser = null;
  }

  return cachedUser;
}

export function subscribeToAuthChanges(
  onChange: () => void,
): () => void {
  if (typeof window === "undefined") return () => {};

  window.addEventListener("storage", onChange);
  window.addEventListener(AUTH_CHANGE_EVENT, onChange);

  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(AUTH_CHANGE_EVENT, onChange);
  };
}

export function getServerCurrentUser(): AuthUser | null {
  return null;
}

export function isAuthenticated(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split("; ")
    .some((cookie) => cookie.startsWith(`${AUTH_COOKIE}=true`));
}

export async function refreshCurrentUser(): Promise<AuthUser | null> {
  return getCurrentUser();
}