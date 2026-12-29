/**
 * Warm-lead helpers for tracked outreach links.
 * Add this file to the existing Apps Script project that already defines CONFIG.
 * Reuses CONFIG.TELEGRAM_BOT_TOKEN, CONFIG.TELEGRAM_CHAT_ID,
 * CONFIG.NOTION_TOKEN or CONFIG.NOTION_API_KEY, and CONFIG.OUTREACH_API_KEY.
 * Optional: CONFIG.OUTREACH_API_BASE (defaults to https://buildwithfaizan.in).
 * Notion and Gmail access are read-only.
 */

// Paste the same OUTREACH_API_KEY value you saved in Vercel here.
var WARMLEADS_API_KEY = "PASTE_YOUR_OUTREACH_API_KEY_HERE";

var WARMLEADS_DATABASE_ID = "44463c57-8683-814f-8418-ff4df6a56faa";
var WARMLEADS_MORNING = "warmleadsSendMorningNote";
var WARMLEADS_WEEKLY = "warmleadsSendWeeklySummary";
var WARMLEADS_DEAD = "warmleadsCheckDeadLinks";
var WARMLEADS_DEAD_DAYS = 4;

function warmleadsSetup() {
  warmleadsEnsureTrigger_(WARMLEADS_MORNING, function (builder) {
    return builder.timeBased().everyDays(1).atHour(8).inTimezone("Asia/Kolkata");
  });
  warmleadsEnsureTrigger_(WARMLEADS_WEEKLY, function (builder) {
    return builder.timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(8).inTimezone("Asia/Kolkata");
  });
  warmleadsEnsureTrigger_(WARMLEADS_DEAD, function (builder) {
    return builder.timeBased().everyDays(1).atHour(9).inTimezone("Asia/Kolkata");
  });
  Logger.log(warmleadsFetchStats_() ? "Warm leads scheduled and connected to the site." : "Scheduled, but the site connection failed. Check the key above.");
}

function warmleadsRegisterSlug(slug, sentAt) {
  var clean = warmleadsCleanSlug_(slug);
  if (!clean) return;
  var registered = warmleadsReadJson_("WARMLEADS_REGISTERED", {});
  registered[clean] = sentAt || new Date().toISOString();
  warmleadsWriteJson_("WARMLEADS_REGISTERED", registered);
}

function warmleadsSendMorningNote() {
  var token = warmleadsNotionToken_();
  if (!token) return;

  var since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  var rows = warmleadsQueryRecentOpens_(token, since);
  if (!rows.length) return;

  var lines = ["Warm leads from the last 24 hours:"];
  for (var i = 0; i < rows.length; i++) {
    var row = rows[i];
    lines.push(
      "- " +
        row.company +
        ": " +
        row.opens +
        " open" +
        (row.opens === 1 ? "" : "s") +
        (row.lastOpen ? " · last " + row.lastOpen : ""),
    );
  }
  warmleadsSendTelegram_(lines.join("\n"));
}

function warmleadsSendWeeklySummary() {
  var stats = warmleadsFetchStats_();
  if (!stats) return;

  var lines = ["Weekly outreach timing"];
  if (!stats.bestWindows || !stats.bestWindows.length) {
    lines.push("Not enough opens yet for a reliable best-time window.");
  } else {
    lines.push("Best windows:");
    for (var i = 0; i < stats.bestWindows.length; i++) {
      lines.push("- " + stats.bestWindows[i]);
    }
  }
  warmleadsSendTelegram_(lines.join("\n"));
}

function warmleadsCheckDeadLinks() {
  var stats = warmleadsFetchStats_();
  if (!stats) return;

  var sent = warmleadsCollectSentLinks_(stats);
  var warned = warmleadsReadJson_("WARMLEADS_DEAD_WARNED", {});
  var cutoff = Date.now() - WARMLEADS_DEAD_DAYS * 24 * 60 * 60 * 1000;
  var lines = [];

  for (var slug in sent) {
    if (!Object.prototype.hasOwnProperty.call(sent, slug)) continue;
    if (warned[slug]) continue;
    var sentAt = Date.parse(sent[slug]);
    if (!sentAt || sentAt > cutoff) continue;
    var open = stats.slugs && stats.slugs[slug] ? stats.slugs[slug].opens : 0;
    if (open > 0) continue;
    lines.push("- /go/" + slug + " sent " + WARMLEADS_DEAD_DAYS + "+ days ago with no opens. Try another channel or contact.");
    warned[slug] = new Date().toISOString();
  }

  if (!lines.length) return;
  warmleadsWriteJson_("WARMLEADS_DEAD_WARNED", warned);
  warmleadsSendTelegram_(["Dead-link warning:"].concat(lines).join("\n"));
}

function warmleadsCollectSentLinks_(stats) {
  var found = warmleadsReadJson_("WARMLEADS_REGISTERED", {});
  var registered = (stats && stats.registered) || {};
  for (var slug in registered) {
    if (!Object.prototype.hasOwnProperty.call(registered, slug)) continue;
    if (!found[slug] || Date.parse(found[slug]) > Date.parse(registered[slug])) {
      found[slug] = registered[slug];
    }
  }
  var threads = GmailApp.search("in:sent newer_than:30d buildwithfaizan.in", 0, 100);
  for (var i = 0; i < threads.length; i++) {
    var messages = threads[i].getMessages();
    for (var j = 0; j < messages.length; j++) {
      var message = messages[j];
      if (!message.isDraft() && message.getFrom()) {
        var body = String(message.getPlainBody() || "") + " " + String(message.getBody() || "") + " " + String(message.getSubject() || "");
        var slugs = warmleadsExtractSlugs_(body);
        var sentAt = message.getDate().toISOString();
        for (var k = 0; k < slugs.length; k++) {
          if (!found[slugs[k]] || Date.parse(found[slugs[k]]) > Date.parse(sentAt)) {
            found[slugs[k]] = sentAt;
          }
        }
      }
    }
  }
  return found;
}

function warmleadsExtractSlugs_(text) {
  var slugs = [];
  var pattern = /buildwithfaizan\.in\/go\/([a-z0-9]+(?:-[a-z0-9]+)*)/gi;
  var match;
  while ((match = pattern.exec(text))) {
    var slug = String(match[1] || "").toLowerCase();
    if (slug && slugs.indexOf(slug) === -1) slugs.push(slug);
  }
  return slugs;
}

function warmleadsFetchStats_() {
  if (typeof CONFIG === "undefined" || !CONFIG) return null;
  var key = String(CONFIG.OUTREACH_API_KEY || WARMLEADS_API_KEY || "").trim();
  if (!key || key.indexOf("PASTE_YOUR_") === 0) {
    Logger.log("Add your OUTREACH_API_KEY at the top of this file.");
    return null;
  }
  var base = String(CONFIG.OUTREACH_API_BASE || "https://buildwithfaizan.in").replace(/\/$/, "");
  var response = UrlFetchApp.fetch(base + "/api/outreach-stats", {
    method: "get",
    headers: { Authorization: "Bearer " + key },
    muteHttpExceptions: true,
  });
  if (response.getResponseCode() >= 300) {
    Logger.log("Outreach stats request failed: HTTP " + response.getResponseCode());
    return null;
  }
  return JSON.parse(response.getContentText() || "{}");
}

function warmleadsEnsureTrigger_(handler, build) {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === handler) return;
  }
  build(ScriptApp.newTrigger(handler)).create();
}

function warmleadsNotionToken_() {
  if (typeof CONFIG === "undefined" || !CONFIG) return "";
  return String(CONFIG.NOTION_TOKEN || CONFIG.NOTION_API_KEY || "").trim();
}

function warmleadsQueryRecentOpens_(token, sinceIso) {
  var results = [];
  var cursor = null;
  do {
    var payload = {
      page_size: 100,
      filter: {
        property: "Last Link Open",
        date: { on_or_after: sinceIso },
      },
    };
    if (cursor) payload.start_cursor = cursor;

    var response = UrlFetchApp.fetch(
      "https://api.notion.com/v1/databases/" + WARMLEADS_DATABASE_ID + "/query",
      {
        method: "post",
        contentType: "application/json",
        headers: {
          Authorization: "Bearer " + token,
          "Notion-Version": "2022-06-28",
        },
        payload: JSON.stringify(payload),
        muteHttpExceptions: true,
      },
    );
    if (response.getResponseCode() >= 300) return results;

    var body = JSON.parse(response.getContentText() || "{}");
    var pages = body.results || [];
    for (var i = 0; i < pages.length; i++) {
      var props = pages[i].properties || {};
      var company = warmleadsTitle_(props.Company);
      if (!company) continue;
      results.push({
        company: company,
        opens: (props["Link Opens"] && props["Link Opens"].number) || 0,
        lastOpen:
          props["Last Link Open"] && props["Last Link Open"].date
            ? props["Last Link Open"].date.start
            : "",
      });
    }
    cursor = body.has_more ? body.next_cursor : null;
  } while (cursor);

  results.sort(function (a, b) {
    return b.opens - a.opens;
  });
  return results;
}

function warmleadsTitle_(property) {
  var parts = (property && property.title) || [];
  var text = "";
  for (var i = 0; i < parts.length; i++) {
    text += parts[i].plain_text || "";
  }
  return text.trim();
}

function warmleadsSendTelegram_(text) {
  if (typeof CONFIG === "undefined" || !CONFIG) return;
  var bot = String(CONFIG.TELEGRAM_BOT_TOKEN || "").trim();
  var chat = String(CONFIG.TELEGRAM_CHAT_ID || "").trim();
  if (!bot || !chat) return;

  UrlFetchApp.fetch("https://api.telegram.org/bot" + bot + "/sendMessage", {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({
      chat_id: chat,
      text: text,
      disable_web_page_preview: true,
    }),
    muteHttpExceptions: true,
  });
}

function warmleadsCleanSlug_(slug) {
  var clean = String(slug || "")
    .trim()
    .toLowerCase();
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(clean) ? clean : "";
}

function warmleadsReadJson_(key, fallback) {
  var raw = PropertiesService.getScriptProperties().getProperty(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch (error) {
    return fallback;
  }
}

function warmleadsWriteJson_(key, value) {
  PropertiesService.getScriptProperties().setProperty(key, JSON.stringify(value));
}
