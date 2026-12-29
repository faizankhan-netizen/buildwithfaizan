import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildAlertText,
  destinationFor,
  deviceType,
  formatLocation,
  homepageUrl,
  isBotUserAgent,
  isGoHost,
  isPrefetch,
  isValidSlug,
  parseOutreachPath,
  resumeDestination,
  rewriteGoPath,
  shouldIgnoreOpen,
  visitorHash,
} from "../src/lib/outreach.ts";

describe("slug validation", () => {
  it("accepts company slugs with letters, digits, and hyphens", () => {
    assert.equal(isValidSlug("allo"), true);
    assert.equal(isValidSlug("Allo"), true);
    assert.equal(isValidSlug("acme-2"), true);
  });

  it("rejects empty, long, or unsafe slugs", () => {
    assert.equal(isValidSlug(""), false);
    assert.equal(isValidSlug("-allo"), false);
    assert.equal(isValidSlug("allo-"), false);
    assert.equal(isValidSlug("allo--x"), false);
    assert.equal(isValidSlug("allo/resume"), false);
    assert.equal(isValidSlug("a".repeat(49)), false);
    assert.equal(isValidSlug("allo_inc"), false);
  });
});

describe("path parsing", () => {
  it("parses portfolio and resume variants", () => {
    assert.deepEqual(parseOutreachPath(["allo"]), { slug: "allo", variant: "portfolio" });
    assert.deepEqual(parseOutreachPath(["Allo", "resume"]), { slug: "allo", variant: "resume" });
  });

  it("rejects unknown nested paths", () => {
    assert.equal(parseOutreachPath(["allo", "cv"]), null);
    assert.equal(parseOutreachPath(["bad_slug"]), null);
    assert.equal(parseOutreachPath([]), null);
  });
});

describe("bot and prefetch filtering", () => {
  it("flags preview bots and empty agents", () => {
    assert.equal(isBotUserAgent("LinkedInBot/1.0"), true);
    assert.equal(isBotUserAgent("facebookexternalhit/1.1"), true);
    assert.equal(isBotUserAgent("Slackbot-LinkExpanding 1.0"), true);
    assert.equal(isBotUserAgent("WhatsApp/2.23.20.0"), true);
    assert.equal(
      isBotUserAgent(
        "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36 WhatsApp/2.23.20.0",
      ),
      false,
    );
    assert.equal(isBotUserAgent(""), true);
    assert.equal(
      isBotUserAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
      ),
      false,
    );
  });

  it("ignores HEAD, prefetch, and crawlers", () => {
    const browser = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36";
    assert.equal(
      shouldIgnoreOpen(new Request("https://buildwithfaizan.in/go/allo", { method: "HEAD", headers: { "user-agent": browser } })),
      true,
    );
    assert.equal(
      shouldIgnoreOpen(
        new Request("https://buildwithfaizan.in/go/allo", {
          headers: { "user-agent": browser, "sec-purpose": "prefetch" },
        }),
      ),
      true,
    );
    assert.equal(
      shouldIgnoreOpen(
        new Request("https://buildwithfaizan.in/go/allo", {
          headers: { "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" },
        }),
      ),
      true,
    );
    assert.equal(
      shouldIgnoreOpen(new Request("https://buildwithfaizan.in/go/allo", { headers: { "user-agent": browser } })),
      false,
    );
  });

  it("detects prefetch headers", () => {
    const headers = new Headers({ purpose: "prefetch" });
    assert.equal(isPrefetch(headers), true);
  });
});

describe("destination and host routing", () => {
  it("sends production opens to the portfolio homepage", () => {
    assert.equal(homepageUrl("https://buildwithfaizan.in/go/allo", "buildwithfaizan.in"), "https://buildwithfaizan.in/");
    assert.equal(destinationFor("portfolio", "https://buildwithfaizan.in/go/allo", "buildwithfaizan.in"), "https://buildwithfaizan.in/");
  });

  it("falls back to the homepage when no resume URL is configured", () => {
    assert.equal(resumeDestination("https://buildwithfaizan.in/", ""), "https://buildwithfaizan.in/");
    assert.equal(
      resumeDestination("https://buildwithfaizan.in/", "https://example.com/resume.pdf"),
      "https://example.com/resume.pdf",
    );
    assert.equal(resumeDestination("https://buildwithfaizan.in/", "javascript:alert(1)"), "https://buildwithfaizan.in/");
  });

  it("rewrites go subdomain paths without touching the main site helper", () => {
    assert.equal(isGoHost("go.buildwithfaizan.in"), true);
    assert.equal(isGoHost("buildwithfaizan.in"), false);
    assert.equal(rewriteGoPath("/allo"), "/go/allo");
    assert.equal(rewriteGoPath("/allo/resume"), "/go/allo/resume");
    assert.equal(rewriteGoPath("/"), "/");
  });
});

describe("alert helpers", () => {
  it("classifies devices and locations", () => {
    assert.equal(deviceType("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)"), "mobile");
    assert.equal(deviceType("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)"), "tablet");
    assert.equal(deviceType("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"), "desktop");
    assert.equal(formatLocation({ city: "Bengaluru", country: "IN" }), "Bengaluru, IN");
  });

  it("hashes visitors without exposing the raw IP", () => {
    const hash = visitorHash("203.0.113.10", "Mozilla/5.0", "salt");
    assert.equal(hash.includes("203.0.113.10"), false);
    assert.equal(hash.length, 64);
    assert.equal(hash, visitorHash("203.0.113.10", "Mozilla/5.0", "salt"));
  });

  it("flags hot links and new cities", () => {
    const text = buildAlertText({
      slug: "allo",
      variant: "resume",
      location: "Pune, IN",
      device: "mobile",
      opensToday: 3,
      newCity: true,
    });
    assert.match(text, /Outreach open: allo \(resume\)/);
    assert.match(text, /Opens today: 3/);
    assert.match(text, /Flag: 3\+ opens today/);
    assert.match(text, /Flag: new city \(possible forward\)/);
    assert.doesNotMatch(text, /\d+\.\d+\.\d+\.\d+/);
  });
});
