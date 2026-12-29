import {
  DEFAULT_TELEGRAM_CHAT_ID,
  buildReadyLinks,
  parseLinkCommand,
  slugFromCompanyName,
  telegramBotToken,
  telegramChatId,
} from "@/lib/outreach";
import { registerOutreachSlug } from "@/lib/outreach-stats";

type TelegramUpdate = {
  message?: {
    text?: string;
    chat?: { id?: number | string };
  };
};

export async function handleTelegramLinkCommand(rawBody: string): Promise<boolean> {
  let update: TelegramUpdate;
  try {
    update = JSON.parse(rawBody) as TelegramUpdate;
  } catch {
    return false;
  }

  const text = update.message?.text ?? "";
  const company = parseLinkCommand(text);
  if (company == null) return false;

  const chatId = String(update.message?.chat?.id ?? "");
  if (chatId !== telegramChatId() && chatId !== DEFAULT_TELEGRAM_CHAT_ID) {
    return false;
  }

  if (!company) {
    await reply(chatId, "Send /link <company name> to get email, LinkedIn, and resume links.");
    return true;
  }

  const slug = slugFromCompanyName(company);
  if (!slug) {
    await reply(chatId, "That company name could not be turned into a link slug.");
    return true;
  }

  await registerOutreachSlug(slug, company);
  const links = buildReadyLinks(slug);
  await reply(
    chatId,
    [
      `Links for ${company} (/${slug}):`,
      `Email: ${links.email}`,
      `LinkedIn: ${links.linkedin}`,
      `Resume: ${links.resume}`,
    ].join("\n"),
  );
  return true;
}

async function reply(chatId: string, text: string) {
  const token = telegramBotToken();
  if (!token) {
    console.error("telegram-relay: missing TELEGRAM_BOT_TOKEN for /link reply");
    return;
  }
  const apiBase = process.env.TELEGRAM_API_BASE?.trim() || "https://api.telegram.org";
  const response = await fetch(`${apiBase.replace(/\/$/, "")}/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
    }),
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error(`telegram-relay: /link reply failed ${response.status} ${detail}`);
  }
}
