import { randomUUID } from "node:crypto";
import { sql } from "@/lib/db";

export const runtime = "nodejs";

const TYPES = new Set(["Full-Time Role", "7-Day Sprint", "Consulting"]);
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const MAX_STORED = 5000;
const MAX_BODY_BYTES = 20_000;
const ALLOWED_ORIGINS = new Set([
  "https://buildwithfaizan.in",
  "https://www.buildwithfaizan.in",
  "https://buildwithfaizan.vercel.app",
]);

const hits = globalThis as unknown as { inquiryHits?: Map<string, number[]> };

function allowedOrigin(origin: string) {
  if (ALLOWED_ORIGINS.has(origin)) return true;
  return process.env.NODE_ENV !== "production" && origin === "http://localhost:3000";
}

function clientKey(request: Request) {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp && realIp.length < 80) return realIp;
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first && first.length < 80 ? first : "local";
}

function limited(key: string) {
  hits.inquiryHits ??= new Map();
  const now = Date.now();
  const recent = (hits.inquiryHits.get(key) ?? []).filter((stamp) => now - stamp < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.inquiryHits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.inquiryHits.set(key, recent);
  return false;
}

function clean(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

async function notifyInquiry(input: {
  name: string;
  email: string;
  company: string;
  inquiryType: string;
  message: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return;

  const { name, email, company, inquiryType, message } = input;
  const text = [
    `Name: ${name}`,
    `Email: ${email}`,
    ...(company ? [`Company: ${company}`] : []),
    `Inquiry Type: ${inquiryType}`,
    "",
    "Message:",
    message,
    "",
    "View all leads in Neon:",
    "https://console.neon.tech/app/projects/red-lake-28527204",
  ].join("\n");

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.INQUIRY_FROM_EMAIL || "BuildWithFaizan <onboarding@resend.dev>",
        to: [process.env.INQUIRY_NOTIFY_EMAIL || "faizankhan.contact@gmail.com"],
        reply_to: email,
        subject: `New inquiry from ${name}${company ? ` (${company})` : ""}`,
        text,
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error(`Inquiry notification email failed: ${res.status} ${detail}`);
    }
  } catch (err) {
    console.error("Inquiry notification email failed:", err);
  }
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return Response.json({ error: "Send the inquiry as JSON." }, { status: 415 });
  }

  const origin = request.headers.get("origin");
  if (origin && !allowedOrigin(origin)) {
    return Response.json({ error: "Origin is not allowed." }, { status: 403 });
  }

  const length = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > MAX_BODY_BYTES) {
    return Response.json({ error: "Message is too large." }, { status: 413 });
  }

  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    return Response.json({ error: "Message is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Send the inquiry as JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "Send the inquiry as JSON." }, { status: 400 });
  }

  const record = body as Record<string, unknown>;
  if (clean(record.website, 80)) {
    return Response.json({ ok: true, id: "received" });
  }

  if (limited(clientKey(request))) {
    return Response.json({ error: "Too many inquiries from this connection. Try again later." }, { status: 429 });
  }

  const name = clean(record.name, 80);
  const email = clean(record.email, 120).toLowerCase();
  const company = clean(record.company, 120);
  const inquiryType = clean(record.inquiryType, 40);
  const message = typeof record.message === "string" ? record.message.trim().slice(0, 4000) : "";

  if (name.length < 2) return Response.json({ error: "Enter your name." }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: "Enter a valid email." }, { status: 400 });
  }
  if (company.length < 1) return Response.json({ error: "Enter a company or organization." }, { status: 400 });
  if (!TYPES.has(inquiryType)) return Response.json({ error: "Choose an inquiry type." }, { status: 400 });
  if (message.length < 20) {
    return Response.json({ error: "Add a message of at least 20 characters." }, { status: 400 });
  }

  const countRows = await sql<{ count: string | number }>("select count(*)::int as count from inquiries");
  const count = Number(countRows[0]?.count ?? 0);
  if (count >= MAX_STORED) {
    return Response.json({ error: "Inquiry storage is full. Email directly instead." }, { status: 503 });
  }

  const id = randomUUID();
  await sql(
    "insert into inquiries (id, name, email, company, inquiry_type, message) values ($1, $2, $3, $4, $5, $6)",
    [id, name, email, company, inquiryType, message],
  );

  await notifyInquiry({ name, email, company, inquiryType, message });

  return Response.json({ ok: true, id: id.slice(0, 8) });
}
