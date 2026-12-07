import { mockMessages, mockStudents } from "@/data";
import type {
  MessageAttachment,
  MessageStatus,
  MessageType,
  WhatsAppMessage,
} from "@/types";
import { groupService } from "./groupService";
import {
  loadFromStorage,
  mockRequest,
  saveToStorage,
} from "./mockService";

const STORAGE_KEY = "messages";

export type RecipientType = "student" | "groups";

export type CreateBroadcastInput = {
  title: string;
  message: string;
  type: string;
  status: string;
  recipientType: RecipientType;
  studentId?: string;
  groupIds?: string[];
  scheduledDate?: string;
  scheduledTime?: string;
  attachment?: MessageAttachment | null;
  accountId?: string | null;
};

export type BroadcastResult = {
  notifications: WhatsAppMessage[];
  queuedCount: number;
  skipped: { id: string; reason: string }[];
};

type CreateMessageInput =
  | Omit<WhatsAppMessage, "id" | "createdAt">
  | CreateBroadcastInput;

const getMessages = (): WhatsAppMessage[] =>
  loadFromStorage(STORAGE_KEY, mockMessages);

const saveMessages = (messages: WhatsAppMessage[]): void =>
  saveToStorage(STORAGE_KEY, messages);

const normalizeStatus = (status: string): MessageStatus => {
  const allowed: MessageStatus[] = [
    "draft",
    "scheduled",
    "pending",
    "sent",
    "failed",
  ];
  return allowed.includes(status as MessageStatus)
    ? (status as MessageStatus)
    : "pending";
};

const normalizeType = (type: string): MessageType => {
  const allowed: MessageType[] = [
    "individual",
    "group",
    "notification",
    "reminder",
    "examResult",
    "attendance",
    "checkOut",
    "absence",
  ];
  return allowed.includes(type as MessageType)
    ? (type as MessageType)
    : "individual";
};

export const messageService = {
  list: async (params?: {
    status?: string;
    studentId?: string;
    page?: number;
    limit?: number;
  }): Promise<WhatsAppMessage[]> => {
    let messages = getMessages().filter((message) => {
      return (
        (!params?.status || message.status === params.status) &&
        (!params?.studentId || message.studentId === params.studentId)
      );
    });
    if (params?.page && params.limit) {
      const start = (params.page - 1) * params.limit;
      messages = messages.slice(start, start + params.limit);
    }
    return mockRequest(messages);
  },

  listByStudent: async (studentId: string): Promise<WhatsAppMessage[]> =>
    messageService.list({ studentId }),

  getById: async (id: string): Promise<WhatsAppMessage | null> =>
    mockRequest(getMessages().find((message) => message.id === id) ?? null),

  create: async (
    input: CreateMessageInput,
  ): Promise<WhatsAppMessage | BroadcastResult> => {
    const now = new Date().toISOString();
    let message: WhatsAppMessage;

    if ("recipientType" in input) {
      const groups = await groupService.list();
      const selectedGroups = groups.filter((group) =>
        input.groupIds?.includes(group.id),
      );
      const recipients =
        input.recipientType === "student"
          ? mockStudents.filter((student) => student.id === input.studentId)
          : mockStudents.filter((student) =>
              selectedGroups.some(
                (group) => group.id === student.groupId,
              ),
            );
      const student = recipients[0];
      message = {
        id: `message-${crypto.randomUUID()}`,
        studentId:
          input.studentId ??
          selectedGroups.map((group) => group.id).join(","),
        guardianPhone: student?.guardianPhone ?? "",
        type: normalizeType(input.type),
        status: input.scheduledDate
          ? "scheduled"
          : normalizeStatus(input.status) === "draft"
            ? "draft"
            : "pending",
        title: input.title,
        recipient:
          input.recipientType === "student"
            ? student?.name
            : selectedGroups.map((group) => group.name).join("، "),
        content: input.message,
        recipientsCount: recipients.length,
        scheduledDate: input.scheduledDate,
        scheduledTime: input.scheduledTime,
        attachment: input.attachment,
        hasAttachment: Boolean(input.attachment),
        attachmentName: input.attachment?.name,
        attachmentMime: input.attachment?.mime,
        attachmentSize: input.attachment?.size,
        attachmentData: input.attachment?.data,
        whatsappAccountId: input.accountId ?? undefined,
        createdAt: now,
      };
    } else {
      message = {
        ...input,
        id: `message-${crypto.randomUUID()}`,
        status: normalizeStatus(input.status),
        createdAt: now,
      };
    }

    saveMessages([message, ...getMessages()]);

    if ("recipientType" in input) {
      return mockRequest({
        notifications: [message],
        queuedCount: message.recipientsCount ?? 0,
        skipped: [],
      });
    }
    return mockRequest(message);
  },

  update: async (
    id: string,
    updates: Partial<WhatsAppMessage>,
  ): Promise<WhatsAppMessage | null> => {
    const messages = getMessages();
    const index = messages.findIndex((message) => message.id === id);
    if (index === -1) return null;

    const updated = { ...messages[index], ...updates, id };
    messages[index] = updated;
    saveMessages(messages);
    return mockRequest(updated);
  },

  delete: async (id: string): Promise<boolean> => {
    const messages = getMessages();
    const remaining = messages.filter((message) => message.id !== id);
    if (remaining.length === messages.length) return false;
    saveMessages(remaining);
    await mockRequest(undefined);
    return true;
  },

  send: async (
    phone: string,
    body: string,
    studentId?: string,
  ): Promise<WhatsAppMessage> => {
    const created: WhatsAppMessage = {
      id: `message-${crypto.randomUUID()}`,
      studentId: studentId ?? "",
      guardianPhone: phone,
      type: "individual",
      status: "pending",
      content: body,
      createdAt: new Date().toISOString(),
      error: "تمت إضافتها للمعاينة المحلية فقط ولم تُرسل عبر WhatsApp.",
    };
    saveMessages([created, ...getMessages()]);
    return mockRequest(created);
  },
};
