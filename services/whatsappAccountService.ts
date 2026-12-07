import {
  loadFromStorage,
  mockRequest,
  saveToStorage,
} from "./mockService";

const STORAGE_KEY = "whatsapp-accounts";

export type WhatsAppAccountStatus = "active" | "inactive";

export type WhatsAppAccount = {
  id: string;
  phoneNumber: string;
  providerName: string;
  apiUrl: string;
  apiTokenMasked?: string;
  isDefault: boolean;
  status: WhatsAppAccountStatus;
  createdAt: string;
  updatedAt: string;
};

export type CreateWhatsAppAccountInput = {
  phoneNumber: string;
  providerName?: string;
  apiUrl: string;
  apiToken: string;
  isDefault?: boolean;
  status?: WhatsAppAccountStatus;
};

export type WhatsAppTestResult = {
  success: boolean;
  messageId?: string;
  error?: string;
  accountId: string;
  phoneNumber: string;
  providerName: string;
};

const getAccounts = (): WhatsAppAccount[] =>
  loadFromStorage<WhatsAppAccount[]>(STORAGE_KEY, []);

const saveAccounts = (accounts: WhatsAppAccount[]): void =>
  saveToStorage(STORAGE_KEY, accounts);

export const whatsappAccountService = {
  list: async (): Promise<WhatsAppAccount[]> =>
    mockRequest(getAccounts()),

  create: async (
    account: CreateWhatsAppAccountInput,
  ): Promise<WhatsAppAccount> => {
    const now = new Date().toISOString();
    const accounts = getAccounts();
    const isDefault = Boolean(account.isDefault || accounts.length === 0);
    const created: WhatsAppAccount = {
      id: `whatsapp-${crypto.randomUUID()}`,
      phoneNumber: account.phoneNumber,
      providerName: account.providerName?.trim() || "غير محدد",
      apiUrl: account.apiUrl,
      apiTokenMasked: account.apiToken ? "غير متصل" : undefined,
      isDefault,
      status: account.status ?? "active",
      createdAt: now,
      updatedAt: now,
    };
    const next = isDefault
      ? accounts.map((item) => ({ ...item, isDefault: false }))
      : accounts;
    saveAccounts([created, ...next]);
    return mockRequest(created);
  },

  update: async (
    id: string,
    updates: Partial<CreateWhatsAppAccountInput>,
  ): Promise<WhatsAppAccount> => {
    const accounts = getAccounts();
    const index = accounts.findIndex((account) => account.id === id);
    if (index === -1) {
      throw new Error(`WhatsApp account not found: ${id}`);
    }

    const { apiToken, ...safeUpdates } = updates;
    const updated: WhatsAppAccount = {
      ...accounts[index],
      ...safeUpdates,
      providerName:
        updates.providerName?.trim() ||
        accounts[index].providerName,
      apiTokenMasked: apiToken
        ? "غير متصل"
        : accounts[index].apiTokenMasked,
      id,
      updatedAt: new Date().toISOString(),
    };
    if (updates.isDefault) {
      accounts.forEach((account, accountIndex) => {
        accounts[accountIndex] = {
          ...account,
          isDefault: account.id === id,
        };
      });
    }
    accounts[index] = updated;
    saveAccounts(accounts);
    return mockRequest(updated);
  },

  remove: async (
    id: string,
  ): Promise<{ promotedDefaultId?: string }> => {
    const accounts = getAccounts();
    const removed = accounts.find((account) => account.id === id);
    const remaining = accounts.filter((account) => account.id !== id);
    if (remaining.length === accounts.length) {
      throw new Error(`WhatsApp account not found: ${id}`);
    }

    let promotedDefaultId: string | undefined;
    if (removed?.isDefault && remaining.length > 0) {
      remaining[0] = { ...remaining[0], isDefault: true };
      promotedDefaultId = remaining[0].id;
    }
    saveAccounts(remaining);
    return mockRequest({ promotedDefaultId });
  },

  setDefault: async (id: string): Promise<WhatsAppAccount> => {
    const accounts = getAccounts();
    const selected = accounts.find((account) => account.id === id);
    if (!selected) {
      throw new Error(`WhatsApp account not found: ${id}`);
    }
    const updated = accounts.map((account) => ({
      ...account,
      isDefault: account.id === id,
      updatedAt:
        account.id === id ? new Date().toISOString() : account.updatedAt,
    }));
    saveAccounts(updated);
    const updatedAccount = updated.find((account) => account.id === id);
    if (!updatedAccount) {
      throw new Error(`WhatsApp account not found: ${id}`);
    }
    return mockRequest(updatedAccount);
  },

  test: async (
    id: string,
    phone: string,
  ): Promise<WhatsAppTestResult> => {
    const account = getAccounts().find((item) => item.id === id);
    if (!account) {
      throw new Error(`WhatsApp account not found: ${id}`);
    }
    return mockRequest({
      success: false,
      error: "اختبار الاتصال الحقيقي يحتاج Backend ومزود WhatsApp.",
      accountId: id,
      phoneNumber: phone,
      providerName: account.providerName,
    });
  },
};
