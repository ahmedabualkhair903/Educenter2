import { mockActivities } from "@/data";
import type { StudentActivity } from "@/types";
import {
  loadFromStorage,
  mockRequest,
  saveToStorage,
} from "./mockService";

const STORAGE_KEY = "activities";

const getActivities = (): StudentActivity[] =>
  loadFromStorage(STORAGE_KEY, mockActivities);

export const activityService = {
  list: async (params?: {
    limit?: number;
  }): Promise<StudentActivity[]> => {
    const activities = getActivities().sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
    return mockRequest(
      params?.limit ? activities.slice(0, params.limit) : activities,
    );
  },

  listByStudent: async (studentId: string): Promise<StudentActivity[]> =>
    mockRequest(
      getActivities()
        .filter((activity) => activity.studentId === studentId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    ),

  getById: async (id: string): Promise<StudentActivity | null> =>
    mockRequest(
      getActivities().find((activity) => activity.id === id) ?? null,
    ),

  create: async (
    activity: Omit<StudentActivity, "id">,
  ): Promise<StudentActivity> => {
    const created = {
      ...activity,
      id: `activity-${crypto.randomUUID()}`,
    };
    saveToStorage(STORAGE_KEY, [created, ...getActivities()]);
    return mockRequest(created);
  },
};
