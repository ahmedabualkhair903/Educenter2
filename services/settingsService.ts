import { mockGroups, mockLessons, mockSettings } from "@/data";
import type { AppSettings, ParentPortalSettings } from "@/types";
import {
  loadFromStorage,
  mockRequest,
  saveToStorage,
} from "./mockService";

const SETTINGS_KEY = "settings";
const ROOMS_KEY = "settings-rooms";
const SUBJECTS_KEY = "settings-subjects";

const defaultRooms = Array.from(
  new Set([
    ...mockGroups.map((group) => group.room),
    ...mockLessons.map((lesson) => lesson.room),
  ]),
).filter((room): room is string => Boolean(room));

const defaultSubjects = Array.from(
  new Set([
    ...mockGroups.map((group) => group.subject),
    ...mockLessons.map((lesson) => lesson.subject),
  ]),
);

export const settingsService = {
  get: async (): Promise<AppSettings> =>
    mockRequest(loadFromStorage(SETTINGS_KEY, mockSettings)),

  update: async (nextSettings: AppSettings): Promise<AppSettings> => {
    saveToStorage(SETTINGS_KEY, nextSettings);
    return mockRequest(nextSettings);
  },

  getRooms: async (): Promise<string[]> =>
    mockRequest(loadFromStorage(ROOMS_KEY, defaultRooms)),

  addRoom: async (name: string): Promise<string[]> => {
    const rooms = loadFromStorage(ROOMS_KEY, defaultRooms);
    const normalized = name.trim();
    if (normalized && !rooms.includes(normalized)) {
      rooms.push(normalized);
      saveToStorage(ROOMS_KEY, rooms);
    }
    return mockRequest(rooms);
  },

  getSubjects: async (): Promise<string[]> =>
    mockRequest(loadFromStorage(SUBJECTS_KEY, defaultSubjects)),

  addSubject: async (name: string): Promise<string[]> => {
    const subjects = loadFromStorage(SUBJECTS_KEY, defaultSubjects);
    const normalized = name.trim();
    if (normalized && !subjects.includes(normalized)) {
      subjects.push(normalized);
      saveToStorage(SUBJECTS_KEY, subjects);
    }
    return mockRequest(subjects);
  },

  syncParentPortal: async (
    currentSettings: AppSettings,
  ): Promise<{
    settings: AppSettings;
    success: boolean;
    message: string;
  }> => {
    const currentParentPortal: ParentPortalSettings =
      currentSettings.parentPortal;

    if (!currentParentPortal.enabled) {
      return {
        settings: currentSettings,
        success: false,
        message: "بوابة ولي الأمر غير مفعلة.",
      };
    }

    return {
      settings: currentSettings,
      success: false,
      message: "مزامنة بوابة ولي الأمر تحتاج إلى Backend غير متوفر في وضع العرض المحلي.",
    };
  },
};
