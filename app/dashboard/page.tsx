import Link from "next/link";

import {
  FiBookOpen,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiDollarSign,
  FiMessageCircle,
  FiTrendingUp,
  FiUsers,
} from "react-icons/fi";

import {
  mockAttendance,
  mockExams,
  mockLessons,
  mockMessages,
  mockPayments,
  mockStudents,
} from "@/data";

type Stat = {
  title: string;
  value: string;
  description: string;
  icon: React.ComponentType<{ size?: number | string }>;
};

type ClassItem = {
  id: string;
  subject: string;
  group: string;
  time: string;
  status: "جارية" | "قادمة";
};

type WeekDayAttendance = {
  day: string;
  present: number;
  absent: number;
  hasData: boolean;
};

const formatMoney = (amount: number): string =>
  `${amount.toLocaleString("en-US")} ج.م`;

const formatTime = (time: string): string => {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  const displayHour = hours % 12 || 12;
  const suffix = hours >= 12 ? "م" : "ص";

  return `${String(displayHour).padStart(2, "0")}:${String(minutes).padStart(2, "0")} ${suffix}`;
};

const sampleAttendance = mockAttendance.filter(
  (record) =>
    record.status === "present" ||
    record.status === "late" ||
    record.status === "absent",
);
const sampleLessons = mockLessons
  .filter(
    (lesson) =>
      lesson.status === "ongoing" ||
      lesson.status === "upcoming",
  )
  .slice(0, 4)
  .map((lesson) => ({
    id: lesson.id,
    subject: lesson.subject,
    group: lesson.group,
    time: formatTime(lesson.time),
    status: lesson.status === "ongoing" ? "جارية" as const : "قادمة" as const,
  }));
const sampleWeekdays = [
  "الأحد",
  "الإثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
];
const sampleWeekAttendance: WeekDayAttendance[] = sampleWeekdays.map(
  (day, weekday) => {
    const records = sampleAttendance.filter(
      (record) =>
        record.checkedInAt &&
        new Date(record.checkedInAt).getDay() === weekday,
    );
    const presentCount = records.filter(
      (record) =>
        record.status === "present" || record.status === "late",
    ).length;
    const absentCount = records.filter(
      (record) => record.status === "absent",
    ).length;
    const total = records.length;

    return {
      day,
      present: total ? Math.round((presentCount / total) * 100) : 0,
      absent: total ? Math.round((absentCount / total) * 100) : 0,
      hasData: total > 0,
    };
  },
);

const stats: Stat[] = [
  {
    title: "إجمالي الطلاب",
    value: mockStudents.length.toLocaleString("en-US"),
    description: "في عينة البيانات المحلية",
    icon: FiUsers,
  },
  {
    title: "حضور مسجل",
    value: sampleAttendance
      .filter(
        (record) =>
          record.status === "present" || record.status === "late",
      )
      .length.toLocaleString("en-US"),
    description: "يشمل الحضور والتأخير",
    icon: FiCheckCircle,
  },
  {
    title: "غياب مسجل",
    value: sampleAttendance
      .filter((record) => record.status === "absent")
      .length.toLocaleString("en-US"),
    description: "في عينة البيانات المحلية",
    icon: FiClock,
  },
  {
    title: "حصص مجدولة",
    value: sampleLessons.length.toLocaleString("en-US"),
    description: "حصص نموذجية للعرض",
    icon: FiBookOpen,
  },
  {
    title: "إجمالي الدفعات",
    value: formatMoney(
      mockPayments.reduce((total, payment) => total + payment.amount, 0),
    ),
    description: "من عينة البيانات المحلية",
    icon: FiDollarSign,
  },
  {
    title: "المبالغ المتبقية",
    value: formatMoney(
      mockStudents.reduce(
        (total, student) =>
          total + (student.financial?.remaining ?? 0),
        0,
      ),
    ),
    description: "محسوبة من بيانات الطلاب التجريبية",
    icon: FiTrendingUp,
  },
  {
    title: "الامتحانات",
    value: mockExams.length.toLocaleString("en-US"),
    description: "امتحانات نموذجية",
    icon: FiCalendar,
  },
  {
    title: "الرسائل",
    value: mockMessages.length.toLocaleString("en-US"),
    description: "رسائل نموذجية للعرض",
    icon: FiMessageCircle,
  },
];

const quickActions = [
  {
    label: "إضافة طالب",
    description: "تسجيل طالب جديد",
    icon: FiUsers,
    href: "/students",
  },
  {
    label: "تسجيل حضور",
    description: "تسجيل حضور الطلاب",
    icon: FiCheckCircle,
    href: "/attendance",
  },
  {
    label: "تسجيل دفعة",
    description: "إضافة دفعة مالية",
    icon: FiDollarSign,
    href: "/payments",
  },
  {
    label: "إرسال رسالة",
    description: "التواصل مع أولياء الأمور",
    icon: FiMessageCircle,
    href: "/messages",
  },
];

export default function DashboardPage() {
  const classItems: ClassItem[] = sampleLessons;
  const weekAttendance = sampleWeekAttendance;

  return (
    <main className="educenter-dashboard min-h-screen bg-[#F5F7FC]">
      <div className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        {/* Page Header */}

        <section className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1 text-xs font-bold text-[#1748EF]">
              بيانات تجريبية محلية
            </p>

            <h1 className="text-2xl font-extrabold tracking-tight text-[#10275B] sm:text-3xl">
              لوحة التحكم
            </h1>

            <p className="mt-1.5 text-sm text-slate-500">
              ملخص توضيحي محسوب من بيانات تجريبية محلية.
            </p>
          </div>

          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
            <span className="h-2 w-2 rounded-full bg-blue-500" />
            وضع العرض التجريبي
          </span>
        </section>

        {/* Statistics */}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.title}
                className="group rounded-2xl border border-[#E7ECF5] bg-white p-5 shadow-[0_5px_20px_rgba(15,35,75,.035)] transition duration-200 hover:-translate-y-0.5 hover:border-[#CFD9F1] hover:shadow-[0_12px_28px_rgba(15,35,75,.08)]"
              >
                <div className="mb-4 flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF2FF] text-[#1748EF] transition group-hover:bg-[#E1E9FF]">
                    <Icon size={19} />
                  </div>

                </div>

                <p className="text-xs font-medium text-slate-500">
                  {stat.title}
                </p>

                <p className="mt-1 text-xl font-bold tracking-tight text-slate-900">
                  {stat.value}
                </p>

                <p className="mt-2 text-[10px] font-medium text-slate-400">
                  {stat.description}
                </p>
              </div>
            );
          })}
        </section>

        {/* Main Dashboard Grid */}

        <section className="mt-6 grid gap-6 xl:grid-cols-3">
          {/* Attendance Chart */}

          <div className="rounded-2xl border border-[#E7ECF5] bg-white p-5 shadow-[0_5px_20px_rgba(15,35,75,.035)] xl:col-span-2 sm:p-6">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  الحضور والغياب
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  توزيع الحضور في بيانات العرض التجريبية
                </p>
              </div>
            </div>

            <div className="mb-5 flex items-center gap-5">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#1748EF]" />
                <span className="text-[10px] font-medium text-slate-500">
                  حضور
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                <span className="text-[10px] font-medium text-slate-500">
                  غياب
                </span>
              </div>
            </div>

            <div className="relative h-64">
              <div className="absolute inset-0 flex flex-col justify-between">
                {[100, 75, 50, 25, 0].map((value) => (
                  <div
                    key={value}
                    className="flex items-center gap-3"
                  >
                    <span className="w-7 text-[9px] text-slate-400">
                      {value}%
                    </span>

                    <div className="h-px flex-1 bg-slate-100" />
                  </div>
                ))}
              </div>

              <div className="absolute inset-x-10 bottom-0 top-0 flex items-end justify-between gap-2">
                {weekAttendance.map((item) => (
                  <div
                    key={item.day}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <div
                      className="flex h-[calc(100%-24px)] w-full max-w-10 flex-col justify-end overflow-hidden rounded-t-lg bg-slate-50"
                      title={
                        item.hasData
                          ? `حضور ${item.present}%، غياب ${item.absent}%`
                          : "لا توجد سجلات"
                      }
                    >
                      {item.hasData && (
                        <>
                          <div
                            className="w-full bg-[#F3A9B2] transition-all duration-500"
                            style={{ height: `${item.absent}%` }}
                          />
                          <div
                            className="w-full bg-[#315FF1] transition-all duration-500"
                            style={{ height: `${item.present}%` }}
                          />
                        </>
                      )}
                    </div>

                    <span className="text-[9px] font-medium text-slate-400">
                      {item.day}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Today's Classes */}

          <div className="rounded-2xl border border-[#E7ECF5] bg-white p-5 shadow-[0_5px_20px_rgba(15,35,75,.035)] sm:p-6">
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  جدول حصص تجريبي
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  مواعيد توضيحية
                </p>
              </div>

              <span className="rounded-full bg-[#EDF2FF] px-2 py-1 text-[10px] font-semibold text-[#1748EF]">
                {`${classItems.length.toLocaleString("en-US")} حصص`}
              </span>
            </div>

            {classItems.length === 0 ? (
              <div className="flex min-h-44 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 text-center">
                <FiCalendar size={20} className="text-slate-400" />

                <p className="mt-3 text-xs font-bold text-slate-600">
                  لا توجد حصص تجريبية
                </p>

                <p className="mt-1 text-[10px] leading-5 text-slate-400">
                  ستظهر الحصص هنا عند توفر بيانات تجريبية.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {classItems.map((item) => (
                  <div
                    key={item.id}
                    className="group flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-[#DCE5FF] hover:bg-[#EDF2FF]/40"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition group-hover:bg-[#E2E9FF] group-hover:text-[#1748EF]">
                      <FiBookOpen size={16} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-800">
                        {item.subject}
                      </p>

                      <p className="mt-0.5 truncate text-[10px] text-slate-400">
                        {item.group}
                      </p>
                    </div>

                    <div className="shrink-0 text-left">
                      <p className="text-[10px] font-semibold text-slate-600">
                        {item.time}
                      </p>

                      <span
                        className={[
                          "mt-1 inline-flex rounded-full px-1.5 py-0.5 text-[8px] font-semibold",
                          item.status === "جارية"
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-slate-100 text-slate-400",
                        ].join(" ")}
                      >
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <Link
              href="/lessons"
              className="mt-4 flex w-full items-center justify-center rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-500 transition hover:border-[#CCD8FF] hover:bg-[#EDF2FF] hover:text-[#1748EF]"
            >
              عرض جدول الحصص
            </Link>
          </div>
        </section>

        {/* Quick Actions */}

        <section className="mt-6 rounded-2xl border border-[#E7ECF5] bg-white p-5 shadow-[0_5px_20px_rgba(15,35,75,.035)] sm:p-6">
          <div className="mb-5">
            <h2 className="text-sm font-bold text-slate-900">
              إجراءات سريعة
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              الوصول السريع إلى العمليات الأكثر استخدامًا
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {quickActions.map((action) => {
              const Icon = action.icon;

              return (
                <Link
                  key={action.label}
                  href={action.href}
                  className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-right transition duration-200 hover:-translate-y-0.5 hover:border-[#CCD8FF] hover:bg-[#EDF2FF]/50 hover:shadow-sm"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition group-hover:bg-[#E2E9FF] group-hover:text-[#1748EF]">
                    <Icon size={17} />
                  </span>

                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-slate-700">
                      {action.label}
                    </span>

                    <span className="mt-1 block truncate text-[10px] text-slate-400">
                      {action.description}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}