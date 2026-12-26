import Link from "next/link";

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[#e9e3d8] bg-[#fffdf8] p-6 sm:p-9">
        <p className="text-xs font-semibold tracking-[0.16em] text-[#a0673d] uppercase">
          Store overview
        </p>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
          Welcome to your admin workspace
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#777164]">
          Manage products, categories, and customer orders for your Kondapalli
          Bommalu store from one place.
        </p>
      </section>

      <section className="rounded-3xl border border-dashed border-[#d9cbb5] bg-[#fbf8f1] p-6 sm:p-8">
        <p className="text-sm font-semibold text-[#514c42]">
          Catalog management is ready
        </p>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#82796b]">
          Add products, organize categories, and review customer orders. Order
          status updates remain separate from payment status.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            className="inline-flex rounded-xl bg-[#a45e3b] px-4 py-2.5 text-sm font-semibold text-white"
            href="/admin/dashboard/products"
          >
            Manage products
          </Link>
          <Link
            className="inline-flex rounded-xl border border-[#dfd1bd] bg-[#fffdf8] px-4 py-2.5 text-sm font-semibold text-[#704a2f]"
            href="/admin/dashboard/categories"
          >
            Manage categories
          </Link>
          <Link
            className="inline-flex rounded-xl border border-[#dfd1bd] bg-[#fffdf8] px-4 py-2.5 text-sm font-semibold text-[#704a2f]"
            href="/admin/dashboard/orders"
          >
            Manage orders
          </Link>
        </div>
      </section>
    </div>
  );
}
