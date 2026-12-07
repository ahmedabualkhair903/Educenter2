import { mockGroups } from "@/data";
import type { Teacher } from "@/types";
import {
  loadFromStorage,
  mockRequest,
  saveToStorage,
} from "./mockService";

const STORAGE_KEY = "teachers";

export type CreateTeacherInput = Omit<
  Teacher,
  "id" | "createdAt" | "updatedAt"
>;
export type UpdateTeacherInput = Partial<
  Omit<Teacher, "id" | "createdAt">
>;

const defaultTeachers: Teacher[] = Array.from(
  new Map(
    mockGroups
      .filter((group) => group.teacher)
      .map((group) => [
        group.teacher,
        {
          id: group.teacherId ?? `local-${group.id}`,
          name: group.teacher,
          subject: group.subject,
          status: "active" as const,
          createdAt: group.createdAt,
          updatedAt: group.updatedAt,
        },
      ]),
  ).values(),
);

const getTeachers = (): Teacher[] =>
  loadFromStorage(STORAGE_KEY, defaultTeachers);

const saveTeachers = (teachers: Teacher[]): void =>
  saveToStorage(STORAGE_KEY, teachers);

export const teacherService = {
  list: async (): Promise<Teacher[]> => mockRequest(getTeachers()),

  getById: async (id: string): Promise<Teacher | null> =>
    mockRequest(getTeachers().find((teacher) => teacher.id === id) ?? null),

  getStats: async (id: string) => {
    const teacher = getTeachers().find((item) => item.id === id);
    if (!teacher) {
      throw new Error(`Teacher not found: ${id}`);
    }
    return mockRequest({ teacher });
  },

  create: async (teacher: CreateTeacherInput): Promise<Teacher> => {
    const now = new Date().toISOString();
    const created: Teacher = {
      ...teacher,
      id: `teacher-${crypto.randomUUID()}`,
      createdAt: now,
      updatedAt: now,
    };
    saveTeachers([created, ...getTeachers()]);
    return mockRequest(created);
  },

  update: async (
    id: string,
    updates: UpdateTeacherInput,
  ): Promise<Teacher | null> => {
    const teachers = getTeachers();
    const index = teachers.findIndex((teacher) => teacher.id === id);
    if (index === -1) return null;

    const updated: Teacher = {
      ...teachers[index],
      ...updates,
      id,
      createdAt: teachers[index].createdAt,
      updatedAt: new Date().toISOString(),
    };
    teachers[index] = updated;
    saveTeachers(teachers);
    return mockRequest(updated);
  },

  delete: async (id: string): Promise<boolean> => {
    const teachers = getTeachers();
    const remaining = teachers.filter((teacher) => teacher.id !== id);
    if (remaining.length === teachers.length) return false;
    saveTeachers(remaining);
    await mockRequest(undefined);
    return true;
  },
};
