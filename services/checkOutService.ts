import { mockCheckOutRecords } from "@/data";
import type { CheckOutRecord } from "@/types";
import {
  loadFromStorage,
  mockRequest,
  saveToStorage,
} from "./mockService";

const STORAGE_KEY = "checkouts";

type CreateCheckOutInput = Omit<
  CheckOutRecord,
  "id" | "createdAt" | "updatedAt"
>;
type UpdateCheckOutInput = Partial<
  Omit<CheckOutRecord, "id" | "createdAt">
>;

const getRecords = (): CheckOutRecord[] =>
  loadFromStorage(STORAGE_KEY, mockCheckOutRecords);

export const checkOutService = {
  list: async (params?: {
    groupId?: string;
    studentId?: string;
    date?: string;
  }): Promise<CheckOutRecord[]> => {
    return mockRequest(
      getRecords().filter((record) => {
        return (
          (!params?.groupId || record.groupId === params.groupId) &&
          (!params?.studentId || record.studentId === params.studentId) &&
          (!params?.date || record.createdAt.startsWith(params.date))
        );
      }),
    );
  },

  getById: async (id: string): Promise<CheckOutRecord | null> =>
    mockRequest(getRecords().find((record) => record.id === id) ?? null),

  listByStudent: async (studentId: string): Promise<CheckOutRecord[]> =>
    checkOutService.list({ studentId }),

  listByGroup: async (groupId: string): Promise<CheckOutRecord[]> =>
    checkOutService.list({ groupId }),

  create: async (record: CreateCheckOutInput): Promise<CheckOutRecord> => {
    const now = new Date().toISOString();
    const created: CheckOutRecord = {
      ...record,
      id: `checkout-${crypto.randomUUID()}`,
      createdAt: now,
      updatedAt: now,
    };
    saveToStorage(STORAGE_KEY, [created, ...getRecords()]);
    return mockRequest(created);
  },

  update: async (
    id: string,
    updates: UpdateCheckOutInput,
  ): Promise<CheckOutRecord | null> => {
    const records = getRecords();
    const index = records.findIndex((record) => record.id === id);
    if (index === -1) return null;

    const updated: CheckOutRecord = {
      ...records[index],
      ...updates,
      id,
      createdAt: records[index].createdAt,
      updatedAt: new Date().toISOString(),
    };
    records[index] = updated;
    saveToStorage(STORAGE_KEY, records);
    return mockRequest(updated);
  },

  delete: async (id: string): Promise<boolean> => {
    const records = getRecords();
    const remaining = records.filter((record) => record.id !== id);
    if (remaining.length === records.length) return false;
    saveToStorage(STORAGE_KEY, remaining);
    await mockRequest(undefined);
    return true;
  },
};
