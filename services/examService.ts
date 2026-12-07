import { mockExams, mockGrades } from "@/data";
import type { Exam, Grade } from "@/types";
import {
  loadFromStorage,
  mockRequest,
  saveToStorage,
} from "./mockService";

const EXAMS_KEY = "exams";
const GRADES_KEY = "exam-grades";

export type CreateExamInput = Omit<Exam, "id" | "createdAt">;
export type UpdateExamInput = Partial<Omit<Exam, "id" | "createdAt">>;

const getExams = (): Exam[] => loadFromStorage(EXAMS_KEY, mockExams);
const getGrades = (): Grade[] => loadFromStorage(GRADES_KEY, mockGrades);

export const examService = {
  list: async (params?: {
    groupId?: string;
    subjectId?: string;
    page?: number;
    limit?: number;
  }): Promise<Exam[]> => {
    let exams = getExams().filter((exam) => {
      return (
        (!params?.groupId || exam.groupId === params.groupId) &&
        (!params?.subjectId || exam.subject === params.subjectId)
      );
    });
    if (params?.page && params.limit) {
      const start = (params.page - 1) * params.limit;
      exams = exams.slice(start, start + params.limit);
    }
    return mockRequest(exams);
  },

  getById: async (id: string): Promise<Exam | null> =>
    mockRequest(getExams().find((exam) => exam.id === id) ?? null),

  create: async (exam: CreateExamInput): Promise<Exam> => {
    const created: Exam = {
      ...exam,
      id: `exam-${crypto.randomUUID()}`,
      createdAt: new Date().toISOString(),
    };
    saveToStorage(EXAMS_KEY, [created, ...getExams()]);
    return mockRequest(created);
  },

  update: async (
    id: string,
    updates: UpdateExamInput,
  ): Promise<Exam | null> => {
    const exams = getExams();
    const index = exams.findIndex((exam) => exam.id === id);
    if (index === -1) return null;

    const updated: Exam = {
      ...exams[index],
      ...updates,
      id,
      createdAt: exams[index].createdAt,
    };
    exams[index] = updated;
    saveToStorage(EXAMS_KEY, exams);
    return mockRequest(updated);
  },

  delete: async (id: string): Promise<boolean> => {
    const exams = getExams();
    const remaining = exams.filter((exam) => exam.id !== id);
    if (remaining.length === exams.length) return false;
    saveToStorage(EXAMS_KEY, remaining);
    saveToStorage(
      GRADES_KEY,
      getGrades().filter((grade) => grade.examId !== id),
    );
    await mockRequest(undefined);
    return true;
  },

  grades: async (examId?: string): Promise<Grade[]> =>
    mockRequest(
      getGrades().filter((grade) => !examId || grade.examId === examId),
    ),

  gradesByStudent: async (studentId: string): Promise<Grade[]> =>
    mockRequest(
      getGrades().filter((grade) => grade.studentId === studentId),
    ),

  gradeByExamAndStudent: async (
    examId: string,
    studentId: string,
  ): Promise<Grade | null> =>
    mockRequest(
      getGrades().find(
        (grade) =>
          grade.examId === examId && grade.studentId === studentId,
      ) ?? null,
    ),

  createGrade: async (grade: Omit<Grade, "id">): Promise<Grade> => {
    const grades = getGrades();
    const existingIndex = grades.findIndex(
      (item) =>
        item.examId === grade.examId &&
        item.studentId === grade.studentId,
    );
    const created: Grade = {
      ...grade,
      id:
        existingIndex >= 0
          ? grades[existingIndex].id
          : `grade-${crypto.randomUUID()}`,
    };
    if (existingIndex >= 0) {
      grades[existingIndex] = created;
    } else {
      grades.unshift(created);
    }
    saveToStorage(GRADES_KEY, grades);
    return mockRequest(created);
  },

  updateGrade: async (
    id: string,
    updates: Partial<Grade>,
  ): Promise<Grade | null> => {
    const grades = getGrades();
    const index = grades.findIndex((grade) => grade.id === id);
    if (index === -1) return null;

    const updated = { ...grades[index], ...updates, id };
    grades[index] = updated;
    saveToStorage(GRADES_KEY, grades);
    return mockRequest(updated);
  },

  deleteGrade: async (id: string): Promise<boolean> => {
    const grades = getGrades();
    const remaining = grades.filter((grade) => grade.id !== id);
    if (remaining.length === grades.length) return false;
    saveToStorage(GRADES_KEY, remaining);
    await mockRequest(undefined);
    return true;
  },
};
