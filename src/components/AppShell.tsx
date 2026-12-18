"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  ClipboardCheck,
  Music,
  Users,
} from "lucide-react";
import { APP_CONFIG } from "@/config/app";
import { isCloudSyncEnabled } from "@/lib/attendance/repository";
import { ThemeToggle } from "./ThemeToggle";

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  comingSoon?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Attendance",
    shortLabel: "Count",
    icon: ClipboardCheck,
  },
  {
    href: "/records",
    label: "Records",
    shortLabel: "Records",
    icon: BarChart3,
  },
  {
    href: "/services",
    label: "Services",
    shortLabel: "Services",
    icon: CalendarDays,
    comingSoon: true,
  },
  {
    href: "/songs",
    label: "Songs & Charts",
    shortLabel: "Songs",
    icon: Music,
    comingSoon: true,
  },
  {
    href: "/people",
    label: "People",
    shortLabel: "People",
    icon: Users,
    comingSoon: true,
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 dark:bg-slate-950 transition-colors">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-30 print:hidden">
        <div className="flex flex-col gap-2 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 px-3 py-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={APP_CONFIG.logoPath}
              alt={APP_CONFIG.churchName}
              className="h-12 w-auto object-contain mix-blend-multiply dark:invert dark:mix-blend-screen"
            />
          </div>
          <div className="flex items-center justify-between px-0.5">
            <p className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
              {APP_CONFIG.name}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {APP_CONFIG.churchName}
            </p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1.5" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition-colors ${
                  active
                    ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900/80"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-5 w-5 shrink-0 ${
                      active
                        ? "text-indigo-600 dark:text-indigo-400"
                        : "text-slate-400 dark:text-slate-500"
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.comingSoon && (
                  <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                    Soon
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <ThemeToggle />
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3.5 py-3 border border-slate-200/70 dark:border-slate-800">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {isCloudSyncEnabled()
                ? "Cloud sync active"
                : "Offline-ready storage"}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {isCloudSyncEnabled()
                ? "Synced via Supabase"
                : "Saved locally in your browser"}
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-3.5 h-14 flex items-center justify-between print:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={APP_CONFIG.logoPath}
            alt={APP_CONFIG.churchName}
            className="h-8 w-auto object-contain shrink-0 mix-blend-multiply dark:invert dark:mix-blend-screen"
          />
          <span className="h-5 w-px bg-slate-200 dark:bg-slate-700 shrink-0" />
          <span className="font-bold text-sm text-slate-900 dark:text-slate-100 tracking-tight truncate">
            {APP_CONFIG.name}
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {NAV_ITEMS.find((i) => isActive(i.href))?.label ?? APP_CONFIG.name}
          </span>
          <ThemeToggle compact />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 md:pl-64 min-w-0 print:pl-0">
        <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 pb-48 md:pb-28 print:p-0 print:max-w-none">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 pb-[env(safe-area-inset-bottom)] print:hidden"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center min-h-[64px] py-2 px-1 text-xs font-semibold transition-colors ${
                  active
                    ? "text-indigo-600 dark:text-indigo-400"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                <div
                  className={`flex items-center justify-center w-12 h-7 rounded-full mb-0.5 transition-colors ${
                    active ? "bg-indigo-50 dark:bg-indigo-950/70" : ""
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span className="truncate max-w-full">{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
