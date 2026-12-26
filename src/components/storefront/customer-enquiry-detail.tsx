"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Enquiry = {
  _id: string;
  subject: string;
  status: string;
  messages: {
    _id: string;
    sender: "customer" | "admin";
    senderName: string;
    message: string;
    createdAt: string;
  }[];
};

async function responseBody(
  response: Response,
): Promise<Record<string, unknown>> {
  const body: unknown = await response.json().catch(() => null);
  return typeof body === "object" && body !== null
    ? (body as Record<string, unknown>)
    : {};
}

export function CustomerEnquiryDetail({ enquiryId }: { enquiryId: string }) {
  const [enquiry, setEnquiry] = useState<Enquiry | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const loadEnquiry = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `/api/customer/enquiries/${encodeURIComponent(enquiryId)}`,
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
            : "This enquiry could not be loaded.",
        );
      }
      setEnquiry(body.enquiry as Enquiry);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "This enquiry could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [enquiryId]);

  useEffect(() => {
    void loadEnquiry();
  }, [loadEnquiry]);

  async function sendReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch(
        `/api/customer/enquiries/${encodeURIComponent(enquiryId)}`,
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
      setMessage("");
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
    return <p className="store-enquiry-feedback">Loading conversation...</p>;
  }
  if (!enquiry) {
    return (
      <p className="store-form-error" role="alert">
        {error || "Enquiry not found."}
      </p>
    );
  }

  return (
    <section className="store-enquiry-conversation">
      <div className="store-enquiry-conversation-heading">
        <div>
          <Link className="store-account-back-link" href="/contact">
            Back to contact
          </Link>
          <h2>{enquiry.subject}</h2>
        </div>
        <span className="store-enquiry-status">{enquiry.status}</span>
      </div>
      <ol aria-label="Enquiry messages" className="store-enquiry-messages">
        {enquiry.messages.map((item) => (
          <li
            className={`store-enquiry-message ${item.sender === "admin" ? "is-admin" : "is-customer"}`}
            key={item._id}
          >
            <div className="store-enquiry-message-heading">
              <strong>{item.senderName}</strong>
              <time dateTime={item.createdAt}>
                {new Date(item.createdAt).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </time>
            </div>
            <p>{item.message}</p>
          </li>
        ))}
      </ol>
      <form className="store-enquiry-form" onSubmit={sendReply}>
        <label>
          Reply
          <textarea
            maxLength={2000}
            onChange={(event) => setMessage(event.target.value)}
            required
            rows={4}
            value={message}
          />
        </label>
        {error ? (
          <p className="store-form-error" role="alert">
            {error}
          </p>
        ) : null}
        <button className="store-form-submit" disabled={pending} type="submit">
          {pending ? "Sending..." : "Send reply"}
        </button>
      </form>
    </section>
  );
}
