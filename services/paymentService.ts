import { mockPayments } from "@/data";
import type { Payment } from "@/types";
import { studentService } from "./studentService";
import {
  loadFromStorage,
  mockRequest,
  saveToStorage,
} from "./mockService";

const PAYMENTS_STORAGE_KEY = "payments";
const FEES_STORAGE_KEY = "fees";

export type CreatePaymentInput = Omit<Payment, "id" | "createdAt">;

type LocalFee = {
  id: string;
  studentId: string;
  groupId?: string | null;
  amountRequired: number;
  discount?: number;
  period: string;
  dueDate: string;
  createdAt: string;
};

export interface StudentFeeStatus {
  studentId: string;
  totalFees: number;
  totalPaid: number;
  balance: number;
  fees: Array<{
    id: string;
    feeName: string;
    amount: number;
    paidAmount: number;
    balance: number;
    dueDate: string | null;
    status: "paid" | "partial" | "unpaid";
  }>;
}

const getPayments = (): Payment[] =>
  loadFromStorage<Payment[]>(PAYMENTS_STORAGE_KEY, mockPayments);

const savePayments = (payments: Payment[]): void => {
  saveToStorage(PAYMENTS_STORAGE_KEY, payments);
};

const getFees = (): LocalFee[] =>
  loadFromStorage<LocalFee[]>(FEES_STORAGE_KEY, []);

const saveFees = (fees: LocalFee[]): void => {
  saveToStorage(FEES_STORAGE_KEY, fees);
};

export const paymentService = {
  list: async (params?: {
    studentId?: string;
    groupId?: string;
    page?: number;
    limit?: number;
  }): Promise<Payment[]> => {
    const groupStudentIds = params?.groupId
      ? new Set(
          (await studentService.list({ groupId: params.groupId })).map(
            (student) => student.id,
          ),
        )
      : null;
    let payments = getPayments().filter((payment) => {
      if (params?.studentId && payment.studentId !== params.studentId) {
        return false;
      }

      if (groupStudentIds && !groupStudentIds.has(payment.studentId)) {
        return false;
      }

      return true;
    });

    if (params?.page && params.limit) {
      const start = (params.page - 1) * params.limit;
      payments = payments.slice(start, start + params.limit);
    }

    return mockRequest(payments);
  },

  listByStudent: async (studentId: string): Promise<Payment[]> => {
    return paymentService.list({ studentId });
  },

  getStudentFeeStatus: async (
    studentId: string,
  ): Promise<StudentFeeStatus> => {
    const student = await studentService.getById(studentId);
    if (!student) {
      throw new Error(`Student not found: ${studentId}`);
    }

    const payments = getPayments().filter(
      (payment) => payment.studentId === studentId,
    );
    const recordedFees = getFees().filter(
      (fee) => fee.studentId === studentId,
    );
    const fees = recordedFees.length
      ? recordedFees
      : [
          {
            id: `fee-${studentId}`,
            studentId,
            amountRequired: student.financial.totalRequired,
            period: "المصروفات الدراسية",
            dueDate: "",
            createdAt: student.createdAt,
          },
        ];

    const totalPaid = payments.reduce(
      (total, payment) => total + payment.amount,
      0,
    );
    const feeDetails = fees.map((fee) => {
      const amount = Math.max(
        fee.amountRequired - (fee.discount ?? 0),
        0,
      );
      const paidAmount =
        fees.length === 1
          ? totalPaid
          : payments
              .filter((payment) => payment.feeId === fee.id)
              .reduce((total, payment) => total + payment.amount, 0);
      const balance = Math.max(amount - paidAmount, 0);

      return {
        id: fee.id,
        feeName: fee.period,
        amount,
        paidAmount,
        balance,
        dueDate: fee.dueDate || null,
        status:
          balance === 0
            ? ("paid" as const)
            : paidAmount > 0
              ? ("partial" as const)
              : ("unpaid" as const),
      };
    });
    const totalFees = feeDetails.reduce(
      (total, fee) => total + fee.amount,
      0,
    );

    return mockRequest({
      studentId,
      totalFees,
      totalPaid,
      balance: Math.max(totalFees - totalPaid, 0),
      fees: feeDetails,
    });
  },

  createFee: async (fee: {
    studentId: string;
    groupId?: string | null;
    amountRequired: number;
    discount?: number;
    period: string;
    dueDate: string;
  }): Promise<LocalFee> => {
    if (
      !Number.isFinite(fee.amountRequired) ||
      fee.amountRequired < 0 ||
      (fee.discount ?? 0) < 0 ||
      (fee.discount ?? 0) > fee.amountRequired
    ) {
      throw new Error("Invalid fee amount or discount.");
    }

    const created: LocalFee = {
      ...fee,
      id: `fee-${crypto.randomUUID()}`,
      createdAt: new Date().toISOString(),
    };
    saveFees([...getFees(), created]);
    return mockRequest(created);
  },

  create: async (payment: CreatePaymentInput): Promise<Payment> => {
    const created: Payment = {
      ...payment,
      id: `payment-${crypto.randomUUID()}`,
      createdAt: new Date().toISOString(),
    };
    savePayments([created, ...getPayments()]);
    return mockRequest(created);
  },

  update: async (
    id: string,
    updates: Partial<Payment>,
  ): Promise<Payment | null> => {
    const payments = getPayments();
    const index = payments.findIndex((payment) => payment.id === id);

    if (index === -1) {
      return null;
    }

    const updated: Payment = {
      ...payments[index],
      ...updates,
      id,
      createdAt: payments[index].createdAt,
    };
    payments[index] = updated;
    savePayments(payments);
    return mockRequest(updated);
  },

  delete: async (id: string): Promise<boolean> => {
    const payments = getPayments();
    const remaining = payments.filter((payment) => payment.id !== id);

    if (remaining.length === payments.length) {
      return false;
    }

    savePayments(remaining);
    await mockRequest(undefined);
    return true;
  },
};
