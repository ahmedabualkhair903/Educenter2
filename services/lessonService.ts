import { mockLessons } from "@/data";
import type { Lesson } from "@/types";
import {
  loadFromStorage,
  mockRequest,
  saveToStorage,
} from "./mockService";

const STORAGE_KEY = "lessons";

export type CreateLessonInput = Omit<
  Lesson,
  "id" | "createdAt" | "updatedAt"
>;
type UpdateLessonInput = Partial<Omit<Lesson, "id" | "createdAt">>;

const getLessons = (): Lesson[] =>
  loadFromStorage(STORAGE_KEY, mockLessons);

export const lessonService = {
  list: async (params?: {
    groupId?: string;
    page?: number;
    limit?: number;
  }): Promise<Lesson[]> => {
    let lessons = getLessons().filter(
      (lesson) => !params?.groupId || lesson.groupId === params.groupId,
    );
    if (params?.page && params.limit) {
      const start = (params.page - 1) * params.limit;
      lessons = lessons.slice(start, start + params.limit);
    }
    return mockRequest(lessons);
  },

  getById: async (id: string): Promise<Lesson | null> =>
    mockRequest(getLessons().find((lesson) => lesson.id === id) ?? null),

  create: async (lesson: CreateLessonInput): Promise<Lesson> => {
    const now = new Date().toISOString();
    const created: Lesson = {
      ...lesson,
      id: `lesson-${crypto.randomUUID()}`,
      createdAt: now,
      updatedAt: now,
    };
    saveToStorage(STORAGE_KEY, [created, ...getLessons()]);
    return mockRequest(created);
  },

  update: async (
    id: string,
    updates: UpdateLessonInput,
  ): Promise<Lesson | null> => {
    const lessons = getLessons();
    const index = lessons.findIndex((lesson) => lesson.id === id);
    if (index === -1) return null;

    const updated: Lesson = {
      ...lessons[index],
      ...updates,
      id,
      createdAt: lessons[index].createdAt,
      updatedAt: new Date().toISOString(),
    };
    lessons[index] = updated;
    saveToStorage(STORAGE_KEY, lessons);
    return mockRequest(updated);
  },

  delete: async (id: string): Promise<boolean> => {
    const lessons = getLessons();
    const remaining = lessons.filter((lesson) => lesson.id !== id);
    if (remaining.length === lessons.length) return false;
    saveToStorage(STORAGE_KEY, remaining);
    await mockRequest(undefined);
    return true;
  },

  cancelWithAlert: async (
    id: string,
    message?: string,
  ): Promise<{ lesson: Lesson; notifiedCount: number }> => {
    const lesson = await lessonService.update(id, {
      status: "cancelled",
      ...(message?.trim() ? { notes: message.trim() } : {}),
    });
    if (!lesson) {
      throw new Error(`Lesson not found: ${id}`);
    }
    return { lesson, notifiedCount: 0 };
  },
};
