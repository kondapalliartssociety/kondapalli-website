"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Enquiry = {
  _id: string;
  subject: string;
  status: string;
  customerName: string;
  customerEmail: string;
  messages: {
    _id: string;
    sender: "customer" | "admin";
    senderName: string;
    message: string;
    createdAt: string;
  }[];
  createdAt: string;
  updatedAt: string;
};

type Pagination = { page: number; pages: number; total: number };
const STATUSES = ["New", "In progress", "Waiting for customer", "Resolved"];

async function responseBody(
  response: Response,
): Promise<Record<string, unknown>> {
  const body: unknown = await response.json().catch(() => null);
  return typeof body === "object" && body !== null
    ? (body as Record<string, unknown>)
    : {};
}

export function AdminEnquiries() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pages: 1,
    total: 0,
  });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({
      page: String(page),
      limit: "20",
      search: appliedSearch,
      status,
    });
    try {
      const response = await fetch(`/api/admin/enquiries?${params}`, {
        cache: "no-store",
      });
      const body = await responseBody(response);
      if (!response.ok || !Array.isArray(body.enquiries)) {
        throw new Error(
          typeof body.error === "string"
            ? body.error
            : "Enquiries could not be loaded.",
        );
      }
      setEnquiries(body.enquiries as Enquiry[]);
      if (typeof body.pagination === "object" && body.pagination !== null) {
        const result = body.pagination as Record<string, unknown>;
        if (
          typeof result.page === "number" &&
          typeof result.pages === "number" &&
          typeof result.total === "number"
        ) {
          setPagination({
            page: result.page,
            pages: result.pages,
            total: result.total,
          });
        }
      }
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Enquiries could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, appliedSearch, status]);

  useEffect(() => {
    void loadEnquiries();
  }, [loadEnquiries]);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[#e9e3d8] bg-[#fffdf8] p-5 sm:p-7">
        <form
          className="grid gap-4 md:grid-cols-[minmax(220px,1fr)_220px_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setAppliedSearch(search.trim());
          }}
        >
          <label className="grid gap-1.5 text-xs font-medium text-[#655c50]">
            Search enquiries
            <input
              className="min-h-10 rounded-lg border border-[#e2d9cb] bg-white px-3 text-sm"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Subject, customer, email"
              value={search}
            />
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-[#655c50]">
            Status
            <select
              className="min-h-10 rounded-lg border border-[#e2d9cb] bg-white px-3 text-sm"
              onChange={(event) => {
                setPage(1);
                setStatus(event.target.value);
              }}
              value={status}
            >
              <option value="all">All statuses</option>
              {STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <button
            className="min-h-10 self-end rounded-lg border border-[#a45e3b] bg-[#a45e3b] px-4 text-sm font-medium text-white"
            type="submit"
          >
            Search
          </button>
        </form>
      </section>

      <section className="overflow-hidden rounded-3xl border border-[#e9e3d8] bg-[#fffdf8]">
        <div className="flex items-center justify-between border-b border-[#eee7dc] px-5 py-4">
          <h2 className="font-semibold text-[#51483d]">Customer enquiries</h2>
          <span className="text-xs text-[#8e8578]">
            {pagination.total} total
          </span>
        </div>
        {error ? (
          <p className="px-5 py-4 text-sm text-[#9a4135]" role="alert">
            {error}
          </p>
        ) : loading ? (
          <p className="px-5 py-10 text-center text-sm text-[#777164]">
            Loading enquiries...
          </p>
        ) : enquiries.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-[#777164]">
            No enquiries match these filters.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-[#faf7f0] text-xs font-medium text-[#81776b]">
                  <tr>
                    <th className="px-5 py-3">Subject</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Last updated</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">
                      <span className="sr-only">Details</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eee7dc]">
                  {enquiries.map((enquiry) => (
                    <tr key={enquiry._id}>
                      <td className="px-5 py-4 font-medium text-[#5b4534]">
                        {enquiry.subject}
                        <p className="mt-1 max-w-sm truncate text-xs font-normal text-[#8e8578]">
                          {enquiry.messages.at(-1)?.message}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-[#51483d]">
                          {enquiry.customerName}
                        </p>
                        <p className="text-xs text-[#8e8578]">
                          {enquiry.customerEmail}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-[#70685d]">
                        {new Date(enquiry.updatedAt).toLocaleDateString(
                          "en-IN",
                        )}
                      </td>
                      <td className="px-5 py-4">{enquiry.status}</td>
                      <td className="px-5 py-4">
                        <Link
                          className="font-medium text-[#80513a]"
                          href={`/admin/dashboard/enquiries/${enquiry._id}`}
                        >
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-[#eee7dc] px-5 py-4 text-sm">
              <span className="text-[#81776b]">
                Page {pagination.page} of {Math.max(1, pagination.pages)}
              </span>
              <div className="flex gap-2">
                <button
                  className="rounded-lg border border-[#e2d9cb] px-3 py-2 text-[#625e54] disabled:opacity-50"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  type="button"
                >
                  Previous
                </button>
                <button
                  className="rounded-lg border border-[#e2d9cb] px-3 py-2 text-[#625e54] disabled:opacity-50"
                  disabled={page >= pagination.pages || loading}
                  onClick={() =>
                    setPage((current) =>
                      Math.min(pagination.pages, current + 1),
                    )
                  }
                  type="button"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

export function AdminEnquiryDetail({ enquiryId }: { enquiryId: string }) {
  const [enquiry, setEnquiry] = useState<Enquiry | null>(null);
  const [nextStatus, setNextStatus] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadEnquiry = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `/api/admin/enquiries/${encodeURIComponent(enquiryId)}`,
        { cache: "no-store" },
      );
      const body = await responseBody(response);
      if (
        !response.ok ||
        typeof body.enquiry !== "object" ||
        body.enquiry === null
      ) {
        throw new Error(
          typeof body.error === "string"
            ? body.error
            : "Enquiry could not be loaded.",
        );
      }
      const loaded = body.enquiry as Enquiry;
      setEnquiry(loaded);
      setNextStatus(loaded.status);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Enquiry could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [enquiryId]);

  useEffect(() => {
    void loadEnquiry();
  }, [loadEnquiry]);

  async function updateStatus() {
    if (!enquiry || nextStatus === enquiry.status) return;
    setPending(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(
        `/api/admin/enquiries/${encodeURIComponent(enquiryId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        },
      );
      const body = await responseBody(response);
      if (!response.ok) {
        throw new Error(
          typeof body.error === "string"
            ? body.error
            : "Enquiry status could not be updated.",
        );
      }
      setNotice("Enquiry status updated.");
      await loadEnquiry();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Enquiry status could not be updated.",
      );
    } finally {
      setPending(false);
    }
  }

  async function sendReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(
        `/api/admin/enquiries/${encodeURIComponent(enquiryId)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message }),
        },
      );
      const body = await responseBody(response);
      if (
        !response.ok ||
        typeof body.enquiry !== "object" ||
        body.enquiry === null
      ) {
        throw new Error(
          typeof body.error === "string"
            ? body.error
            : "Your reply could not be sent.",
        );
      }
      setEnquiry(body.enquiry as Enquiry);
      setNextStatus("Waiting for customer");
      setMessage("");
      setNotice("Reply sent to the customer’s account.");
    } catch (sendError) {
      setError(
        sendError instanceof Error
          ? sendError.message
          : "Your reply could not be sent.",
      );
    } finally {
      setPending(false);
    }
  }

  if (loading) {
    return (
      <p className="py-12 text-center text-sm text-[#777164]">
        Loading enquiry...
      </p>
    );
  }
  if (!enquiry) {
    return (
      <p className="py-8 text-sm text-[#9a4135]" role="alert">
        {error || "Enquiry not found."}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            className="text-sm font-medium text-[#80513a]"
            href="/admin/dashboard/enquiries"
          >
            Back to enquiries
          </Link>
          <h2 className="mt-2 text-2xl font-semibold text-[#51483d]">
            {enquiry.subject}
          </h2>
          <p className="mt-1 text-sm text-[#81776b]">
            {enquiry.customerName} · {enquiry.customerEmail}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="grid gap-1.5 text-xs font-medium text-[#655c50]">
            Status
            <select
              className="min-h-10 rounded-lg border border-[#e2d9cb] bg-white px-3 text-sm"
              onChange={(event) => setNextStatus(event.target.value)}
              value={nextStatus}
            >
              {STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <button
            className="min-h-10 rounded-lg border border-[#a45e3b] bg-[#a45e3b] px-4 text-sm font-medium text-white disabled:opacity-50"
            disabled={pending || nextStatus === enquiry.status}
            onClick={() => void updateStatus()}
            type="button"
          >
            Update status
          </button>
        </div>
      </div>

      <section className="overflow-hidden rounded-3xl border border-[#e9e3d8] bg-[#fffdf8]">
        <ol className="divide-y divide-[#eee7dc]">
          {enquiry.messages.map((item) => (
            <li className="p-5 sm:p-7" key={item._id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-[#51483d]">
                  {item.senderName}
                  <span className="ml-2 text-xs font-normal text-[#8e8578]">
                    {item.sender === "admin" ? "Store team" : "Customer"}
                  </span>
                </p>
                <time
                  className="text-xs text-[#8e8578]"
                  dateTime={item.createdAt}
                >
                  {new Date(item.createdAt).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </time>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#625e54]">
                {item.message}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-3xl border border-[#e9e3d8] bg-[#fffdf8] p-5 sm:p-7">
        <form
          className="grid gap-4"
          onSubmit={(event) => void sendReply(event)}
        >
          <label className="grid gap-1.5 text-xs font-medium text-[#655c50]">
            Reply to customer
            <textarea
              className="min-h-32 rounded-lg border border-[#e2d9cb] bg-white px-3 py-2 text-sm"
              maxLength={2000}
              onChange={(event) => setMessage(event.target.value)}
              required
              value={message}
            />
          </label>
          {error ? (
            <p className="text-sm text-[#9a4135]" role="alert">
              {error}
            </p>
          ) : null}
          {notice ? (
            <output className="text-sm text-[#526b43]">{notice}</output>
          ) : null}
          <button
            className="min-h-10 w-fit rounded-lg border border-[#a45e3b] bg-[#a45e3b] px-4 text-sm font-medium text-white disabled:opacity-50"
            disabled={pending}
            type="submit"
          >
            {pending ? "Sending..." : "Send reply"}
          </button>
        </form>
      </section>
    </div>
  );
}
