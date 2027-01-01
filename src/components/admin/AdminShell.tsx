"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Film,
  Home,
  LayoutDashboard,
  Settings,
} from "lucide-react";
import { AifmLogo } from "@/components/ui/AifmLogo";
import { cn } from "@/lib/utils";

const SIDEBAR_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, match: "exact" },
  {
    href: "/admin/submissions",
    label: "Submissions",
    icon: Film,
    match: "submissions-all",
  },
  {
    href: "/admin/submissions?reviewStatus=pending",
    label: "Pending Reviews",
    icon: Clock,
    match: "pending",
  },
  {
    href: "/admin/submissions?reviewStatus=approved",
    label: "Approved Testimonials",
    icon: CheckCircle2,
    match: "approved",
  },
  { href: "/admin/settings", label: "Settings", icon: Settings, match: "prefix" },
] as const;

function AdminSidebarNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const reviewFilter = searchParams.get("reviewStatus");

  function isActive(item: (typeof SIDEBAR_ITEMS)[number]): boolean {
    if (item.match === "exact") return pathname === item.href;
    if (item.match === "prefix") return pathname.startsWith(item.href);
    if (item.match === "pending") {
      return pathname === "/admin/submissions" && reviewFilter === "pending";
    }
    if (item.match === "approved") {
      return pathname === "/admin/submissions" && reviewFilter === "approved";
    }
    return (
      pathname.startsWith("/admin/submissions") &&
      reviewFilter !== "pending" &&
      reviewFilter !== "approved"
    );
  }

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E9EDF3] bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-[#E9EDF3] px-6">
          <AifmLogo href="/admin" size="sm" />
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {SIDEBAR_ITEMS.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.label}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-[#EAF0FF] text-[#5277E8]"
                    : "text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033]"
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#E9EDF3] p-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-medium text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#172033]"
          >
            <Home className="h-4 w-4" />
            Student View
          </Link>
        </div>
      </aside>

      {/* Mobile Header + Horizontal Nav */}
      <header className="sticky top-0 z-40 border-b border-[#E9EDF3] bg-white lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <AifmLogo href="/admin" size="sm" />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9EDF3] px-2.5 py-1.5 text-xs font-medium text-[#64748B]"
          >
            <Home className="h-3.5 w-3.5" />
            Student View
          </Link>
        </div>
        <nav className="flex gap-1 overflow-x-auto border-t border-[#E9EDF3] px-3 py-2">
          {SIDEBAR_ITEMS.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.label}
                href={item.href}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium",
                  active
                    ? "bg-[#EAF0FF] text-[#5277E8]"
                    : "text-[#64748B]"
                )}
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>
    </>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#172033] lg:flex-row">
      <Suspense fallback={<div className="hidden w-64 border-r border-[#E9EDF3] bg-white lg:block" />}>
        <AdminSidebarNav />
      </Suspense>
      <main className="flex-1 p-5 sm:p-8 lg:p-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
