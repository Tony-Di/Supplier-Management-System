import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { LINK_MINUTES } from "./passwordAccounts";
import type { Mail, MailImage } from "./mailer";

const APP_NAME = "SEG Global Sourcing";

// The white SEG Solar logo of the sidebar (src/assets/seg-logo-white.svg) at
// twice its shown size, as a PNG because Outlook does not draw SVG.
const LOGO: MailImage = {
  cid: "seg-logo",
  filename: "seg-solar.png",
  contentType: "image/png",
  content: readFileSync(fileURLToPath(new URL("./assets/seg-logo-email.png", import.meta.url))),
};

/** The page that opens an emailed link. The token is in the fragment, so it never reaches a server log. */
export function passwordLinkUrl(origin: string, token: string): string {
  return `${origin}/#set-password=${token}`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
}

const EXPIRY = `The link works once and expires in ${LINK_MINUTES} minutes.`;

// The colours of the sign-in page (src/styles.css). An email cannot read the stylesheet.
const INK = "#1E1E1E";
const RED = "#E00700";
const MUTED = "#6b7280";
const PAGE = "#EFF2F7";
const LINE = "#D9DEE5";
const FONT = "Segoe UI,Microsoft YaHei,PingFang SC,Helvetica,Arial,sans-serif";

const TABLE = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';

// The HTML is laid out with tables and inline styles, because Outlook draws
// email with Word's engine, which ignores most CSS layout. Its one picture,
// the logo, travels inside the email.
function compose(to: string, subject: string, title: string, greeting: string, lines: string[], action: string, url: string, closing: string): Mail {
  const text = [greeting, "", ...lines, EXPIRY, "", `${action}: ${url}`, "", closing].join("\n");
  const paragraph = (line: string) => `<p style="margin:0 0 12px">${escapeHtml(line)}</p>`;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${PAGE}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(lines[0])}</div>
<table ${TABLE} width="100%" bgcolor="${PAGE}" style="background:${PAGE}">
<tr><td align="center" style="padding:32px 16px">
<table ${TABLE} width="560" style="width:560px;max-width:100%;font-family:${FONT};color:${INK}">
<tr><td bgcolor="${INK}" style="background:${INK};padding:22px 32px;border-bottom:4px solid ${RED}">
<table ${TABLE}><tr>
<td style="padding-right:16px"><img src="cid:${LOGO.cid}" width="190" height="32" alt="SEG Solar" style="display:block;border:0;width:190px;height:32px;font-family:${FONT};font-size:20px;font-weight:700;color:#ffffff"></td>
<td style="border-left:3px solid ${RED};padding-left:12px;font-family:${FONT};font-size:12px;font-weight:600;letter-spacing:0.08em;color:#B8B8B8">GLOBAL SOURCING</td>
</tr></table>
</td></tr>
<tr><td bgcolor="#ffffff" style="background:#ffffff;padding:32px 32px 28px;border:1px solid ${LINE};border-top:0;font-family:${FONT};font-size:14px;line-height:1.6;color:${INK}">
<h1 style="margin:0 0 22px;font-size:22px;line-height:1.3;font-weight:700;color:${INK}">${escapeHtml(title)}</h1>
${[greeting, ...lines].map(paragraph).join("\n")}
<table ${TABLE} style="margin:24px 0 20px"><tr>
<td bgcolor="${RED}" style="background:${RED};border-radius:6px"><a href="${escapeHtml(url)}" style="display:inline-block;padding:13px 26px;font-family:${FONT};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none">${escapeHtml(action)}</a></td>
</tr></table>
<table ${TABLE} width="100%"><tr>
<td bgcolor="#F6F7F9" style="background:#F6F7F9;border-left:3px solid ${RED};padding:11px 14px;font-family:${FONT};font-size:13px;line-height:1.6;color:${INK}">${escapeHtml(EXPIRY)}</td>
</tr></table>
<p style="margin:20px 0 0;font-size:12px;line-height:1.6;color:${MUTED}">If the button does not work, copy this address into your browser:<br><span style="word-break:break-all">${escapeHtml(url)}</span></p>
</td></tr>
<tr><td style="padding:18px 32px 0;font-family:${FONT};font-size:12px;line-height:1.6;color:${MUTED}">
<p style="margin:0 0 6px">${escapeHtml(closing)}</p>
<p style="margin:0">${escapeHtml(`${APP_NAME} sent this email automatically.`)}</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
  return { to, subject, text, html, images: [LOGO] };
}

export function signUpMail(to: string, name: string, url: string): Mail {
  return compose(
    to,
    `Set your password — ${APP_NAME}`,
    "Finish creating your account",
    `Hello ${name},`,
    [`Open the link below to set your password and finish creating your ${APP_NAME} account.`],
    "Set your password",
    url,
    "If you did not ask for an account, ignore this email.",
  );
}

export function resetMail(to: string, name: string, url: string): Mail {
  return compose(
    to,
    `Reset your password — ${APP_NAME}`,
    "Reset your password",
    `Hello ${name},`,
    [`Someone asked to set a new password for your ${APP_NAME} account (${to}).`],
    "Choose a new password",
    url,
    "If it was not you, ignore this email. Your password stays the same.",
  );
}
