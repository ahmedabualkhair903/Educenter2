import { mockGroups } from "@/data";
import type { Group } from "@/types";
import { loadFromStorage, mockRequest, saveToStorage } from "./mockService";

const STORAGE_KEY = "groups";

export type CreateGroupInput = Omit<Group, "id" | "createdAt" | "updatedAt">;
export type UpdateGroupInput = Partial<Omit<Group, "id" | "createdAt">>;

const getGroups = (): Group[] =>
  loadFromStorage<Group[]>(STORAGE_KEY, mockGroups);

const saveGroups = (groups: Group[]): void => {
  saveToStorage(STORAGE_KEY, groups);
};

export const groupService = {
  list: async (params?: {
    teacherId?: string;
    subjectId?: string;
    search?: string;
  }): Promise<Group[]> => {
    const search = params?.search?.trim().toLocaleLowerCase();
    const groups = getGroups().filter((group) => {
      const matchesTeacher =
        !params?.teacherId || group.teacherId === params.teacherId;
      const matchesSubject =
        !params?.subjectId || group.subject === params.subjectId;
      const matchesSearch =
        !search ||
        [group.name, group.subject, group.grade, group.teacher]
          .join(" ")
          .toLocaleLowerCase()
          .includes(search);

      return matchesTeacher && matchesSubject && matchesSearch;
    });

    return mockRequest(groups);
  },

  getById: async (id: string): Promise<Group | null> => {
    return mockRequest(getGroups().find((group) => group.id === id) ?? null);
  },

  create: async (group: CreateGroupInput): Promise<Group> => {
    const now = new Date().toISOString();
    const created: Group = {
      ...group,
      id: `group-${crypto.randomUUID()}`,
      studentCount: group.studentCount ?? 0,
      createdAt: now,
      updatedAt: now,
    };

    saveGroups([created, ...getGroups()]);
    return mockRequest(created);
  },

  update: async (
    id: string,
    updates: UpdateGroupInput,
  ): Promise<Group | null> => {
    const groups = getGroups();
    const index = groups.findIndex((group) => group.id === id);

    if (index === -1) {
      return null;
    }

    const updated: Group = {
      ...groups[index],
      ...updates,
      id,
      updatedAt: new Date().toISOString(),
    };

    groups[index] = updated;
    saveGroups(groups);
    return mockRequest(updated);
  },

  delete: async (id: string): Promise<boolean> => {
    const groups = getGroups();
    const remaining = groups.filter((group) => group.id !== id);

    if (remaining.length === groups.length) {
      return false;
    }

    saveGroups(remaining);
    await mockRequest(undefined);
    return true;
  },

  enrollStudent: async (
    groupId: string,
    studentId: string,
  ): Promise<boolean> => {
    const group = getGroups().find((item) => item.id === groupId);

    if (
      !studentId.trim() ||
      !group ||
      (group.studentCount ?? 0) >= group.maxStudents
    ) {
      return false;
    }

    await groupService.update(groupId, {
      studentCount: (group.studentCount ?? 0) + 1,
    });
    return true;
  },

  unenrollStudent: async (
    groupId: string,
    studentId: string,
  ): Promise<boolean> => {
    const group = getGroups().find((item) => item.id === groupId);

    if (!studentId.trim() || !group || (group.studentCount ?? 0) === 0) {
      return false;
    }

    await groupService.update(groupId, {
      studentCount: (group.studentCount ?? 0) - 1,
    });
    return true;
  },
};
