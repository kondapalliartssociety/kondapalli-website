import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/admin/admin-login-form";

export const metadata: Metadata = {
  title: "Admin sign in | Kondapalli Bommalu",
  description: "Sign in to manage the Kondapalli Bommalu store.",
};

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4efe5] px-5 py-12 text-[#302f28]">
      <section className="w-full max-w-md rounded-3xl border border-[#e7ddca] bg-[#fffdf8] p-7 sm:p-10">
        <div className="mb-9 flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-[#80583b] text-lg font-semibold text-[#fff8ed]">
            K
          </div>
          <div>
            <p className="font-semibold tracking-tight">Kondapalli Bommalu</p>
            <p className="text-xs tracking-[0.16em] text-[#8a765f] uppercase">
              Store administration
            </p>
          </div>
        </div>

        <p className="mb-2 text-sm font-medium text-[#a0673d]">Welcome back</p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Sign in to your store
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#786f61]">
          Use your administrator account to continue.
        </p>
        <AdminLoginForm />
        <p className="mt-8 text-center text-xs text-[#958977]">
          Private access for the store administrator
        </p>
      </section>
    </main>
  );
}
