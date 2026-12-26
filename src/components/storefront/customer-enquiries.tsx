"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type EnquirySummary = {
  _id: string;
  subject: string;
  status: string;
  messages: { message: string; createdAt: string }[];
  updatedAt: string;
};

async function responseBody(
  response: Response,
): Promise<Record<string, unknown>> {
  const body: unknown = await response.json().catch(() => null);
  return typeof body === "object" && body !== null
    ? (body as Record<string, unknown>)
    : {};
}

export function CustomerEnquiries() {
  const [enquiries, setEnquiries] = useState<EnquirySummary[]>([]);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/customer/enquiries", {
        cache: "no-store",
      });
      const body = await responseBody(response);
      if (!response.ok || !Array.isArray(body.enquiries)) {
        throw new Error(
          typeof body.error === "string"
            ? body.error
            : "Your enquiries could not be loaded.",
        );
      }
      setEnquiries(body.enquiries as EnquirySummary[]);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Your enquiries could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEnquiries();
  }, [loadEnquiries]);

  async function createEnquiry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/customer/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, message }),
      });
      const body = await responseBody(response);
      if (!response.ok) {
        throw new Error(
          typeof body.error === "string"
            ? body.error
            : "Your enquiry could not be sent.",
        );
      }
      setSubject("");
      setMessage("");
      setNotice("Your enquiry has been sent.");
      await loadEnquiries();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Your enquiry could not be sent.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="store-enquiries-layout">
      <section className="store-enquiry-form-card">
        <p className="store-eyebrow">How can we help?</p>
        <h2>Start an enquiry</h2>
        <p className="store-auth-intro">
          Send us a message and our team will reply here in your account.
        </p>
        <form className="store-enquiry-form" onSubmit={createEnquiry}>
          <label>
            Subject
            <input
              autoComplete="off"
              maxLength={120}
              minLength={3}
              onChange={(event) => setSubject(event.target.value)}
              required
              value={subject}
            />
          </label>
          <label>
            Message
            <textarea
              maxLength={2000}
              minLength={5}
              onChange={(event) => setMessage(event.target.value)}
              required
              rows={5}
              value={message}
            />
          </label>
          {error ? (
            <p className="store-form-error" role="alert">
              {error}
            </p>
          ) : null}
          {notice ? (
            <output className="store-enquiry-notice">{notice}</output>
          ) : null}
          <button
            className="store-form-submit"
            disabled={pending}
            type="submit"
          >
            {pending ? "Sending..." : "Send enquiry"}
          </button>
        </form>
      </section>

      <section aria-labelledby="customer-enquiries-heading">
        <div className="store-enquiry-list-heading">
          <div>
            <p className="store-eyebrow">Your conversations</p>
            <h2 id="customer-enquiries-heading">Past enquiries</h2>
          </div>
          <Link className="store-account-back-link" href="/">
            Continue shopping
          </Link>
        </div>
        {error && !loading && enquiries.length === 0 ? (
          <p className="store-enquiry-feedback" role="alert">
            {error}
          </p>
        ) : loading ? (
          <p className="store-enquiry-feedback">Loading your enquiries...</p>
        ) : enquiries.length === 0 ? (
          <p className="store-enquiry-feedback">
            You haven’t sent an enquiry yet.
          </p>
        ) : (
          <div className="store-enquiry-list">
            {enquiries.map((enquiry) => {
              const latestMessage = enquiry.messages.at(-1);
              return (
                <article className="store-enquiry-card" key={enquiry._id}>
                  <div className="store-enquiry-card-heading">
                    <h3>{enquiry.subject}</h3>
                    <span className="store-enquiry-status">
                      {enquiry.status}
                    </span>
                  </div>
                  <p className="store-enquiry-preview">
                    {latestMessage?.message ?? ""}
                  </p>
                  <div className="store-enquiry-card-footer">
                    <time dateTime={enquiry.updatedAt}>
                      Updated{" "}
                      {new Date(enquiry.updatedAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </time>
                    <Link href={`/contact/${enquiry._id}`}>
                      View conversation
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
