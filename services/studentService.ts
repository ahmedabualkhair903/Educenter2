import { mockStudentCustomFields, mockStudents } from "@/data";
import type {
  Student,
  StudentCustomFieldDefinition,
} from "@/types";
import type { PaymentMethod } from "@/types/payment";
import { groupService } from "./groupService";
import {
  loadFromStorage,
  mockRequest,
  saveToStorage,
} from "./mockService";

const STUDENTS_KEY = "students";
const CUSTOM_FIELDS_KEY = "student-custom-fields";

export type StudentFinanceInput = {
  totalRequired: number;
  initialPayment?: number;
  paymentMethod?: PaymentMethod;
  period?: string;
  dueDate?: string;
};

export type CreateStudentInput = Omit<
  Student,
  "id" | "createdAt" | "updatedAt" | "studentId" | "financial"
> & {
  studentId?: never;
  finance?: StudentFinanceInput;
};
export type UpdateStudentInput = Partial<
  Omit<Student, "id" | "createdAt" | "studentId">
>;

const getStudents = (): Student[] =>
  loadFromStorage<Student[]>(STUDENTS_KEY, mockStudents);

const saveStudents = (students: Student[]): void =>
  saveToStorage(STUDENTS_KEY, students);

const getCustomFields = (): StudentCustomFieldDefinition[] =>
  loadFromStorage(CUSTOM_FIELDS_KEY, mockStudentCustomFields);

export const studentService = {
  list: async (params?: {
    search?: string;
    groupId?: string;
    teacherId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<Student[]> => {
    let students = getStudents();
    if (params?.teacherId) {
      const groups = await groupService.list({
        teacherId: params.teacherId,
      });
      const groupIds = new Set(groups.map((group) => group.id));
      students = students.filter(
        (student) => student.groupId && groupIds.has(student.groupId),
      );
    }

    const search = params?.search?.trim().toLocaleLowerCase();
    students = students.filter((student) => {
      const matchesGroup =
        !params?.groupId || student.groupId === params.groupId;
      const matchesStatus =
        !params?.status || student.status === params.status;
      const matchesSearch =
        !search ||
        [
          student.name,
          student.studentId,
          student.phone,
          student.guardianName,
          student.guardianPhone,
        ]
          .filter(Boolean)
          .join(" ")
          .toLocaleLowerCase()
          .includes(search);
      return matchesGroup && matchesStatus && matchesSearch;
    });

    if (params?.page && params.limit) {
      const start = (params.page - 1) * params.limit;
      students = students.slice(start, start + params.limit);
    }

    return mockRequest(students);
  },

  getById: async (id: string): Promise<Student | null> =>
    mockRequest(getStudents().find((student) => student.id === id) ?? null),

  getByBarcode: async (code: string): Promise<Student | null> => {
    const normalized = code.trim().toLocaleLowerCase();
    return mockRequest(
      getStudents().find((student) =>
        [student.barcode, student.guardianBarcode, student.studentId]
          .filter(Boolean)
          .some((value) => value?.toLocaleLowerCase() === normalized),
      ) ?? null,
    );
  },

  create: async (student: CreateStudentInput): Promise<Student> => {
    const now = new Date().toISOString();
    const uniqueId = crypto.randomUUID();
    const totalRequired = student.finance?.totalRequired ?? 0;
    const paid = student.finance?.initialPayment ?? 0;
    const created: Student = {
      ...student,
      id: `student-${uniqueId}`,
      studentId: `ST-${uniqueId.slice(0, 8).toUpperCase()}`,
      financial: {
        totalRequired,
        paid,
        remaining: Math.max(totalRequired - paid, 0),
      },
      createdAt: now,
      updatedAt: now,
    };
    saveStudents([created, ...getStudents()]);
    return mockRequest(created);
  },

  update: async (
    id: string,
    updates: UpdateStudentInput,
  ): Promise<Student | null> => {
    const students = getStudents();
    const index = students.findIndex((student) => student.id === id);
    if (index === -1) return null;

    const updated: Student = {
      ...students[index],
      ...updates,
      id,
      studentId: students[index].studentId,
      createdAt: students[index].createdAt,
      updatedAt: new Date().toISOString(),
    };
    students[index] = updated;
    saveStudents(students);
    return mockRequest(updated);
  },

  delete: async (id: string): Promise<boolean> => {
    const students = getStudents();
    const remaining = students.filter((student) => student.id !== id);
    if (remaining.length === students.length) return false;
    saveStudents(remaining);
    await mockRequest(undefined);
    return true;
  },

  customFields: async (): Promise<StudentCustomFieldDefinition[]> =>
    mockRequest(getCustomFields()),

  createCustomField: async (
    definition: StudentCustomFieldDefinition,
  ): Promise<StudentCustomFieldDefinition> => {
    const fields = getCustomFields();
    if (fields.some((field) => field.id === definition.id)) {
      throw new Error(`Custom field already exists: ${definition.id}`);
    }
    saveToStorage(CUSTOM_FIELDS_KEY, [...fields, definition]);
    return mockRequest(definition);
  },

  deleteCustomField: async (fieldId: string): Promise<boolean> => {
    const fields = getCustomFields();
    const remaining = fields.filter((field) => field.id !== fieldId);
    if (remaining.length === fields.length) return false;
    saveToStorage(CUSTOM_FIELDS_KEY, remaining);
    saveStudents(
      getStudents().map((student) => ({
        ...student,
        customFields: student.customFields.filter(
          (field) => field.fieldId !== fieldId,
        ),
      })),
    );
    await mockRequest(undefined);
    return true;
  },
};
