"use client";

import { useState } from "react";

export default function ContactForm() {
  const [form, setForm] = useState({
    name: "", email: "", subject: "", message: "",
  });
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    setErrorMsg("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contact_name: form.name,
          contact_email: form.email,
          contact_subject: form.subject,
          contact_message: form.message,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as { error?: string }).error || `Server error ${res.status}`);
      }
      setStatus("done");
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  };

  if (status === "done") {
    return (
      <div className="bg-green-50 border border-green-200 text-green-800 rounded p-6 text-center">
        <p className="font-semibold text-lg mb-1">Message sent! ✓</p>
        <p className="text-sm">Thank you for reaching out. We&apos;ll get back to you soon.</p>
        <button className="mt-4 text-sm underline text-green-700" onClick={() => setStatus("idle")}>
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-[var(--color-dark)] mb-1">Your Name</label>
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            required
            placeholder="Your Name"
            className="w-full border border-gray-200 rounded px-4 py-3 text-sm focus:outline-none focus:border-[var(--color-primary)] bg-[var(--color-light)]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-[var(--color-dark)] mb-1">Your Email</label>
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            required
            placeholder="Your Email"
            className="w-full border border-gray-200 rounded px-4 py-3 text-sm focus:outline-none focus:border-[var(--color-primary)] bg-[var(--color-light)]"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-[var(--color-dark)] mb-1">Subject</label>
        <input
          name="subject"
          value={form.subject}
          onChange={handleChange}
          required
          placeholder="Subject"
          className="w-full border border-gray-200 rounded px-4 py-3 text-sm focus:outline-none focus:border-[var(--color-primary)] bg-[var(--color-light)]"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-[var(--color-dark)] mb-1">Message</label>
        <textarea
          name="message"
          value={form.message}
          onChange={handleChange}
          required
          rows={5}
          placeholder="Leave a message here"
          className="w-full border border-gray-200 rounded px-4 py-3 text-sm focus:outline-none focus:border-[var(--color-primary)] bg-[var(--color-light)] resize-none"
        />
      </div>

      {status === "error" && (
        <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded p-3">{errorMsg}</p>
      )}

      <button
        type="submit"
        disabled={status === "sending"}
        className="btn-pill-primary disabled:opacity-60"
      >
        {status === "sending" ? "Sending…" : "Send Message"}
      </button>
    </form>
  );
}
