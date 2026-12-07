import { mockAttendance, mockSuspicious } from "@/data";
import type {
  AttendanceRecord,
  AttendanceSession,
  AttendanceStatus,
  SuspiciousAttendanceCase,
} from "@/types";
import { groupService } from "./groupService";
import { studentService } from "./studentService";
import { loadFromStorage, mockRequest, saveToStorage } from "./mockService";

const RECORDS_KEY = "attendance";
const SESSIONS_KEY = "attendance-sessions";
const SUSPICIOUS_KEY = "attendance-suspicious";

export type AttendanceScannerStatus =
  | "success"
  | "already_registered"
  | "invalid"
  | "disabled"
  | "error";

export type AttendanceScannerResult = {
  status: AttendanceScannerStatus;
  record: AttendanceRecord | null;
  studentId: string | null;
  studentName: string | null;
  checkedInAt: string | null;
  message: string;
};

const getRecords = (): AttendanceRecord[] =>
  loadFromStorage(RECORDS_KEY, mockAttendance);
const getSessions = (): AttendanceSession[] =>
  loadFromStorage<AttendanceSession[]>(SESSIONS_KEY, []);
const getSuspicious = (): SuspiciousAttendanceCase[] =>
  loadFromStorage(SUSPICIOUS_KEY, mockSuspicious);

const saveRecords = (records: AttendanceRecord[]): void =>
  saveToStorage(RECORDS_KEY, records);
const saveSessions = (sessions: AttendanceSession[]): void =>
  saveToStorage(SESSIONS_KEY, sessions);
const saveSuspicious = (cases: SuspiciousAttendanceCase[]): void =>
  saveToStorage(SUSPICIOUS_KEY, cases);

export const attendanceService = {
  list: async (params?: {
    groupId?: string;
    sessionId?: string;
    studentId?: string;
    date?: string;
    page?: number;
    limit?: number;
  }): Promise<AttendanceRecord[]> => {
    let records = getRecords().filter((record) => {
      return (
        (!params?.groupId || record.groupId === params.groupId) &&
        (!params?.sessionId || record.lessonId === params.sessionId) &&
        (!params?.studentId || record.studentId === params.studentId) &&
        (!params?.date ||
          record.checkedInAt?.startsWith(params.date) ||
          (!record.checkedInAt && record.status === "absent"))
      );
    });
    if (params?.page && params.limit) {
      const start = (params.page - 1) * params.limit;
      records = records.slice(start, start + params.limit);
    }
    return mockRequest(records);
  },

  listByStudent: async (studentId: string): Promise<AttendanceRecord[]> =>
    attendanceService.list({ studentId }),

  listByGroup: async (groupId: string): Promise<AttendanceRecord[]> =>
    attendanceService.list({ groupId }),

  listByLesson: async (lessonId: string): Promise<AttendanceRecord[]> =>
    attendanceService.list({ sessionId: lessonId }),

  listBySession: async (
    groupId: string,
    lessonId: string,
  ): Promise<AttendanceRecord[]> =>
    attendanceService.list({ groupId, sessionId: lessonId }),

  getById: async (id: string): Promise<AttendanceRecord | null> =>
    mockRequest(getRecords().find((record) => record.id === id) ?? null),

  create: async (
    record: Omit<AttendanceRecord, "id">,
  ): Promise<AttendanceRecord> => {
    const created = {
      ...record,
      id: `attendance-${crypto.randomUUID()}`,
    };
    saveRecords([created, ...getRecords()]);
    return mockRequest(created);
  },

  scanCheckIn: async (
    code: string,
    sessionId?: string,
  ): Promise<AttendanceScannerResult> => {
    const normalized = code.replace(/[\r\n\t]/g, "").trim();
    if (!normalized) {
      return {
        status: "invalid",
        record: null,
        studentId: null,
        studentName: null,
        checkedInAt: null,
        message: "الكارت غير معروف.",
      };
    }

    const student = await studentService.getByBarcode(normalized);
    if (!student) {
      return {
        status: "invalid",
        record: null,
        studentId: null,
        studentName: null,
        checkedInAt: null,
        message: "لم يتم العثور على الطالب في بيانات العرض المحلية.",
      };
    }
    if (student.status !== "active") {
      return {
        status: "disabled",
        record: null,
        studentId: student.id,
        studentName: student.name,
        checkedInAt: null,
        message: "هذا الحساب غير نشط ولا يمكن تسجيل حضوره.",
      };
    }

    const session = sessionId
      ? getSessions().find((item) => item.id === sessionId)
      : undefined;
    const activeSessionId = session?.id ?? sessionId ?? "local-session";
    const existing = getRecords().find(
      (record) =>
        record.studentId === student.id &&
        record.lessonId === activeSessionId &&
        record.status !== "absent",
    );
    if (existing) {
      return {
        status: "already_registered",
        record: existing,
        studentId: student.id,
        studentName: student.name,
        checkedInAt: existing.checkedInAt ?? null,
        message: "تم تسجيل حضور الطالب مسبقًا.",
      };
    }

    const checkedInAt = new Date().toISOString();
    const record = await attendanceService.create({
      studentId: student.id,
      groupId: session?.groupId ?? student.groupId ?? "",
      lessonId: activeSessionId,
      student: student.name,
      phone: student.phone,
      status: "present",
      checkedInAt,
      locationStatus: "unknown",
    });
    return {
      status: "success",
      record,
      studentId: student.id,
      studentName: student.name,
      checkedInAt,
      message: "تم تسجيل الحضور بنجاح.",
    };
  },

  manualCheckIn: async (
    studentId: string,
    sessionId?: string,
  ): Promise<AttendanceScannerResult> =>
    attendanceService.scanCheckIn(studentId, sessionId),

  listSessions: async (params?: {
    groupId?: string;
    date?: string;
    status?: string;
  }): Promise<AttendanceSession[]> =>
    mockRequest(
      getSessions().filter((session) => {
        return (
          (!params?.groupId || session.groupId === params.groupId) &&
          (!params?.date || session.date === params.date) &&
          (!params?.status || session.status === params.status)
        );
      }),
    ),

  openSession: async (input: {
    groupId: string;
    lessonId?: string;
    date?: string;
    startTime?: string;
  }): Promise<AttendanceSession> => {
    const now = new Date();
    const date =
      input.date ??
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const startTime =
      input.startTime ??
      `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const groups = await groupService.list();
    const created: AttendanceSession = {
      id: `session-${crypto.randomUUID()}`,
      groupId: input.groupId,
      groupName: groups.find((group) => group.id === input.groupId)?.name,
      lessonId: input.lessonId ?? "",
      date,
      startTime,
      status: "open",
      passwordEnabled: false,
      openedAt: now.toISOString(),
    };
    saveSessions([created, ...getSessions()]);
    return mockRequest(created);
  },

  updateStatus: async (
    id: string,
    status: AttendanceStatus,
  ): Promise<AttendanceRecord | null> => {
    const records = getRecords();
    const index = records.findIndex((record) => record.id === id);
    if (index === -1) return null;
    const updated = { ...records[index], status };
    records[index] = updated;
    saveRecords(records);
    return mockRequest(updated);
  },

  checkOut: async (id: string): Promise<AttendanceRecord | null> => {
    const records = getRecords();
    const index = records.findIndex((record) => record.id === id);
    if (index === -1) return null;
    const updated = {
      ...records[index],
      checkedOutAt: new Date().toISOString(),
    };
    records[index] = updated;
    saveRecords(records);
    return mockRequest(updated);
  },

  delete: async (id: string): Promise<boolean> => {
    const records = getRecords();
    const remaining = records.filter((record) => record.id !== id);
    if (remaining.length === records.length) return false;
    saveRecords(remaining);
    await mockRequest(undefined);
    return true;
  },

  listSuspicious: async (): Promise<SuspiciousAttendanceCase[]> =>
    mockRequest(getSuspicious()),

  createSuspicious: async (
    caseData: Omit<SuspiciousAttendanceCase, "id">,
  ): Promise<SuspiciousAttendanceCase> => {
    const created = {
      ...caseData,
      id: `suspicious-${crypto.randomUUID()}`,
    };
    saveSuspicious([created, ...getSuspicious()]);
    return mockRequest(created);
  },

  updateSuspiciousStatus: async (
    id: string,
    status: SuspiciousAttendanceCase["status"],
  ): Promise<SuspiciousAttendanceCase | null> => {
    const cases = getSuspicious();
    const index = cases.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const updated = { ...cases[index], status };
    cases[index] = updated;
    saveSuspicious(cases);
    return mockRequest(updated);
  },

  updateSuspiciousNote: async (
    id: string,
    note: string,
  ): Promise<SuspiciousAttendanceCase | null> => {
    const cases = getSuspicious();
    const index = cases.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const updated = { ...cases[index], note };
    cases[index] = updated;
    saveSuspicious(cases);
    return mockRequest(updated);
  },
};
