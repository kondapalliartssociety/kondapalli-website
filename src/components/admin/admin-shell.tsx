"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";

const navigation = [
  { label: "Overview", href: "/admin/dashboard" },
  { label: "Products", href: "/admin/dashboard/products" },
  { label: "Categories", href: "/admin/dashboard/categories" },
  { label: "Orders", href: "/admin/dashboard/orders" },
  { label: "Customers", href: null },
  { label: "Enquiries", href: "/admin/dashboard/enquiries" },
  { label: "Settings", href: null },
];

export function AdminShell({
  adminEmail,
  children,
}: {
  adminEmail: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const currentPage =
    [...navigation]
      .filter((item) => item.href && pathname.startsWith(item.href))
      .sort((a, b) => (b.href?.length ?? 0) - (a.href?.length ?? 0))[0]
      ?.label ?? "Overview";

  return (
    <div className="min-h-screen bg-[#f7f5ef] text-[#33332d] lg:flex">
      {isSidebarOpen ? (
        <button
          aria-label="Close navigation menu"
          className="fixed inset-0 z-40 bg-[#e7dfd2] lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
          type="button"
        />
      ) : null}

      <aside
        aria-label="Admin navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-[#e9e3d8] bg-[#fffdf8] px-5 py-6 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
        id="admin-sidebar"
      >
        <div className="mb-9 flex items-center gap-3 px-2">
          <div className="flex size-11 items-center justify-center rounded-xl bg-[#80583b] font-semibold text-white">
            K
          </div>
          <div>
            <p className="font-semibold tracking-tight">Kondapalli</p>
            <p className="text-xs text-[#958977]">Store admin</p>
          </div>
        </div>

        <p className="mb-3 px-3 text-[11px] font-semibold tracking-[0.16em] text-[#a29785] uppercase">
          Workspace
        </p>
        <nav className="space-y-1" aria-label="Workspace">
          {navigation.map((item) =>
            item.href ? (
              <Link
                aria-current={
                  pathname === item.href ||
                  (item.href !== "/admin/dashboard" &&
                    pathname.startsWith(`${item.href}/`))
                    ? "page"
                    : undefined
                }
                className={`flex items-center rounded-xl px-3 py-2.5 text-sm font-medium ${pathname === item.href || (item.href !== "/admin/dashboard" && pathname.startsWith(`${item.href}/`)) ? "bg-[#f1e8d9] text-[#704a2f]" : "text-[#625e54]"}`}
                href={item.href}
                key={item.label}
                onClick={() => setIsSidebarOpen(false)}
              >
                {item.label}
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className="flex cursor-default items-center justify-between rounded-xl px-3 py-2.5 text-sm text-[#a19a8d]"
                key={item.label}
                title="Coming soon"
              >
                {item.label}
                <span className="text-[10px] tracking-wide uppercase">
                  Soon
                </span>
              </span>
            ),
          )}
        </nav>

        <div className="mt-auto rounded-2xl border border-[#e9e3d8] bg-[#faf7f0] p-4">
          <p className="text-xs font-semibold text-[#665b4d]">
            Single-store admin
          </p>
          <p className="mt-1 text-xs leading-5 text-[#8e8578]">
            Your private workspace for the Kondapalli Bommalu store.
          </p>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex min-h-20 items-center justify-between border-b border-[#e9e3d8] bg-[#fffdf8] px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              aria-controls="admin-sidebar"
              aria-expanded={isSidebarOpen}
              aria-label={
                isSidebarOpen ? "Close navigation menu" : "Open navigation menu"
              }
              className="rounded-lg border border-[#e4ddcf] px-3 py-2 text-sm text-[#625e54] lg:hidden"
              onClick={() => setIsSidebarOpen(true)}
              type="button"
            >
              Menu
            </button>
            <div>
              <p className="text-xs text-[#978c7a]">Admin workspace</p>
              <h1 className="font-semibold tracking-tight">{currentPage}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-medium text-[#555046]">
                Administrator
              </p>
              <p className="max-w-48 truncate text-xs text-[#928979]">
                {adminEmail}
              </p>
            </div>
            <div
              aria-hidden="true"
              className="flex size-9 items-center justify-center rounded-full bg-[#eadbc6] text-sm font-semibold text-[#704a2f]"
            >
              {adminEmail.charAt(0).toUpperCase()}
            </div>
            <form action="/api/admin/logout" method="post">
              <button
                className="rounded-lg border border-[#e4ddcf] px-3 py-2 text-xs font-medium text-[#625e54]"
                type="submit"
              >
                Sign out
              </button>
            </form>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
