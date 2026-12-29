"use client";

import { useEffect } from "react";

const VISIT_COOKIE = "outreach_visit";
const SECTIONS = ["top", "analyzer", "rfx-demo", "work", "record", "inquire"] as const;

export function OutreachEngagement() {
  useEffect(() => {
    const visitId = readCookie(VISIT_COOKIE);
    if (!visitId) return;

    const seen = new Set<string>();
    const clicks = new Set<string>();
    const started = Date.now();
    let sent = false;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target.id) seen.add(entry.target.id);
        }
      },
      { threshold: 0.35 },
    );

    for (const id of SECTIONS) {
      const node = document.getElementById(id);
      if (node) observer.observe(node);
    }

    function onClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a");
      if (!link) return;
      const href = link.getAttribute("href") ?? "";
      if (href.includes("github.com")) clicks.add("github");
      else if (href.includes("linkedin.com")) clicks.add("linkedin");
      else if (href.includes("x.com")) clicks.add("x");
      else if (href.startsWith("mailto:")) clicks.add("email");
      else if (href.includes("drive.google.com")) clicks.add("demo");
    }

    function send() {
      if (sent) return;
      sent = true;
      const payload = JSON.stringify({
        visitId,
        sections: [...seen],
        clicks: [...clicks],
        dwellMs: Date.now() - started,
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/outreach-engagement", new Blob([payload], { type: "application/json" }));
        return;
      }
      void fetch("/api/outreach-engagement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      });
    }

    document.addEventListener("click", onClick);
    window.addEventListener("pagehide", send);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") send();
    });

    return () => {
      observer.disconnect();
      document.removeEventListener("click", onClick);
      window.removeEventListener("pagehide", send);
    };
  }, []);

  return null;
}

function readCookie(name: string): string {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]+)`));
  return match?.[1] ? decodeURIComponent(match[1]) : "";
}
