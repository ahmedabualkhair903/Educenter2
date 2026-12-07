"use client";

import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
FiChevronLeft,
FiMenu,
FiMessageCircle,
FiSearch,
FiX,
} from "react-icons/fi";
import {
  getCurrentUser,
  getServerCurrentUser,
  subscribeToAuthChanges,
  type AuthUser,
} from "@/lib/auth";

type HeaderProps = {
onMenuClick: () => void;
};

type SearchItem = {
label: string;
description: string;
href: string;
keywords: string;
};

const searchItems: SearchItem[] = [
{
label: "لوحة التحكم",
description: "نظرة عامة على المركز",
href: "/dashboard",
keywords: "dashboard لوحة تحكم الرئيسية",
},
{
label: "الطلاب",
description: "إدارة بيانات الطلاب",
href: "/students",
keywords: "طلاب طالب students",
},
{
label: "المجموعات",
description: "إدارة مجموعات الطلاب",
href: "/groups",
keywords: "مجموعات مجموعة groups",
},
{
label: "الحضور والغياب",
description: "متابعة حضور الطلاب",
href: "/attendance",
keywords: "حضور غياب attendance",
},
{
label: "الحضور والانصراف",
description: "تسجيل دخول وخروج الطلاب",
href: "/check-out",
keywords: "انصراف خروج دخول check out",
},
{
label: "الحصص",
description: "إدارة الحصص والمواعيد",
href: "/lessons",
keywords: "حصص حصة lessons",
},
{
label: "الامتحانات والدرجات",
description: "إدارة الامتحانات والدرجات",
href: "/exams",
keywords: "امتحانات امتحان درجات exams",
},
{
label: "المدفوعات",
description: "متابعة المدفوعات والمصروفات",
href: "/payments",
keywords: "مدفوعات دفع فلوس payments",
},
{
label: "WhatsApp",
description: "إرسال رسائل لأولياء الأمور",
href: "/messages",
keywords: "واتساب whatsapp رسائل messages",
},
{
label: "Excel",
description: "استيراد وتصدير البيانات",
href: "/excel",
keywords: "excel اكسل استيراد تصدير",
},
{
label: "التقارير",
description: "تقارير وإحصائيات المركز",
href: "/reports",
keywords: "تقارير reports احصائيات",
},
{
label: "تسجيل الطلاب",
description: "صفحة تسجيل طالب جديد",
href: "/",
keywords: "تسجيل طالب جديد home تسجيل الطلاب",
},
{
label: "ماسح الحضور",
description: "تسجيل الحضور بالماسح الضوئي",
href: "/attendance-scanner",
keywords: "سكانر ماسح باركود scanner",
},
{
label: "طباعة الكروت",
description: "طباعة كروت الطلاب",
href: "/students/bulk-card-printing",
keywords: "كروت طباعة كارت cards printing",
},
{
label: "الإعدادات",
description: "إعدادات النظام والمركز",
href: "/settings",
keywords: "إعدادات settings",
},
];

const roleLabels: Record<AuthUser["role"], string> = {
  admin: "مسؤول النظام",
  secretary: "سكرتير",
  teacher: "مدرس",
  employee: "موظف",
  owner: "مدير المركز",
};

export default function Header({
onMenuClick,
}: HeaderProps) {
const router = useRouter();
const pathname = usePathname();

const [searchOpen, setSearchOpen] = useState(false);
const [search, setSearch] = useState("");
const currentUser = useSyncExternalStore(
  subscribeToAuthChanges,
  getCurrentUser,
  getServerCurrentUser,
);

useEffect(() => {
  const handleShortcut = (event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      setSearchOpen(true);
    } else if (event.key === "Escape") {
      setSearch("");
      setSearchOpen(false);
    }
  };

  window.addEventListener("keydown", handleShortcut);
  return () => window.removeEventListener("keydown", handleShortcut);
}, []);

const results = useMemo(() => {
const query = search.trim().toLowerCase();

if (!query) {
  return searchItems.slice(0, 6);
}

return searchItems.filter((item) => {
  const searchableText = [
    item.label,
    item.description,
    item.keywords,
  ]
    .join(" ")
    .toLowerCase();

  return searchableText.includes(query);
});


}, [search]);

const pageTitle =
  searchItems
    .filter(
      (item) =>
        pathname === item.href ||
        pathname.startsWith(`${item.href}/`),
    )
    .sort((first, second) => second.href.length - first.href.length)[0]
    ?.label ?? "منصة إدارة التعليم";

const openSearch = () => {
setSearchOpen(true);
};

const closeSearch = () => {
setSearch("");
setSearchOpen(false);
};

const handleSearchNavigate = (href: string) => {
closeSearch();
router.push(href);
};

return (
<> <header className="educenter-topbar sticky top-0 z-30 h-[72px] border-b border-[#E7ECF5] bg-white/95 backdrop-blur"> <div className="flex h-full items-center justify-between px-4 sm:px-6 lg:px-8">
{/* Right Side */} <div className="flex min-w-0 items-center gap-3">
{/* Mobile Menu */} <button
           type="button"
           onClick={onMenuClick}
           className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-[#EDF2FF] hover:text-[#10275B] focus:outline-none focus:ring-2 focus:ring-[#1748EF]/10 lg:hidden"
           aria-label="فتح القائمة الجانبية"
           aria-controls="dashboard-sidebar"
         > <FiMenu size={20} /> </button>


        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-[#10275B]">
            {pageTitle}
          </p>

          <p className="hidden truncate text-[10px] text-slate-400 sm:block">
            EduCenter
          </p>
        </div>
      </div>

      {/* Left Side */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        {/* Search */}
        <button
          type="button"
          onClick={openSearch}
          className={[
            "flex h-10 w-10 items-center justify-center rounded-xl transition",
            searchOpen
              ? "bg-[#EDF2FF] text-[#1748EF]"
              : "text-slate-400 hover:bg-[#EDF2FF] hover:text-[#10275B]",
          ].join(" ")}
          aria-label="بحث"
          aria-expanded={searchOpen}
          aria-haspopup="dialog"
        >
          <FiSearch size={18} />
        </button>

        {/* Notifications */}
        <Link
          href="/messages"
          className="relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-[#EDF2FF] hover:text-[#10275B] focus:outline-none focus:ring-2 focus:ring-[#1748EF]/10"
          aria-label="الرسائل و التواصلات"
          title="الرسائل"
        >
          <FiMessageCircle size={18} />
        </Link>

        <div className="mx-1 hidden h-7 w-px bg-slate-200 sm:block" />

        {/* User */}
        <div className="flex items-center gap-2">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8EEFF] text-xs font-extrabold text-[#2450EE]"
            aria-hidden="true"
          >
            {currentUser?.name.trim().charAt(0) || "م"}
          </div>

          <div className="hidden text-right md:block">
            <p className="text-xs font-semibold text-[#10275B]">
              {currentUser?.name ?? "مدير المركز"}
            </p>

            <p className="mt-0.5 text-[9px] text-slate-400">
              {currentUser ? roleLabels[currentUser.role] : "حساب تجريبي"}
            </p>
          </div>
        </div>
      </div>
    </div>
  </header>

  {/* Search Overlay */}
  {searchOpen && (
    <div
      className="fixed inset-0 z-[100]"
      role="dialog"
      aria-modal="true"
      aria-label="البحث في النظام"
    >
      <button
        type="button"
        aria-label="إغلاق البحث"
        onClick={closeSearch}
        className="absolute inset-0 cursor-default bg-slate-900/20 backdrop-blur-[2px]"
      />

      <div className="relative mx-auto mt-20 w-[calc(100%-2rem)] max-w-2xl sm:mt-24">
        <div className="overflow-hidden rounded-2xl border border-[#DCE7F0] bg-white shadow-2xl">
          {/* Search Input */}
          <div className="flex items-center gap-3 border-b border-slate-100 px-4">
            <FiSearch
              size={19}
              className="shrink-0 text-[#1748EF]"
            />

            <input
              autoFocus
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  closeSearch();
                }
              }}
              placeholder="ابحث في النظام..."
              className="h-14 min-w-0 flex-1 bg-transparent text-sm text-[#10275B] outline-none placeholder:text-slate-400"
            />

            <button
              type="button"
              onClick={closeSearch}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-[#EDF2FF] hover:text-[#10275B]"
              aria-label="إغلاق البحث"
            >
              <FiX size={18} />
            </button>
          </div>

          {/* Results */}
          <div className="max-h-[60vh] overflow-y-auto p-2">
            <div className="px-3 py-2">
              <p className="text-[10px] font-bold text-slate-400">
                {search.trim()
                  ? "نتائج البحث"
                  : "الوصول السريع"}
              </p>
            </div>

            {results.length > 0 ? (
              <div className="space-y-1">
                {results.map((item) => {
                  const active =
                    pathname === item.href ||
                    pathname.startsWith(
                      `${item.href}/`,
                    );

                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() =>
                        handleSearchNavigate(
                          item.href,
                        )
                      }
                      className={[
                        "group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-right transition",
                        active
                          ? "bg-[#EDF2FF]"
                          : "hover:bg-slate-50",
                      ].join(" ")}
                    >
                      <div
                        className={[
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                          active
                            ? "bg-white text-[#1748EF] shadow-sm"
                            : "bg-slate-100 text-slate-400 group-hover:bg-white group-hover:text-[#1748EF] group-hover:shadow-sm",
                        ].join(" ")}
                      >
                        <FiSearch size={16} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p
                          className={[
                            "text-sm font-semibold",
                            active
                              ? "text-[#1748EF]"
                              : "text-[#10275B]",
                          ].join(" ")}
                        >
                          {item.label}
                        </p>

                        <p className="mt-0.5 truncate text-[11px] text-slate-400">
                          {item.description}
                        </p>
                      </div>

                      <FiChevronLeft
                        size={15}
                        className="text-slate-300 transition group-hover:text-[#1748EF]"
                      />
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="px-6 py-12 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <FiSearch size={20} />
                </div>

                <p className="mt-3 text-sm font-semibold text-[#10275B]">
                  لا توجد نتائج
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  جرّب البحث باسم صفحة أو وظيفة أخرى.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )}
</>


);
}
