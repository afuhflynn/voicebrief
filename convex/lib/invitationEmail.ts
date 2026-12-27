export interface InvitationEmailInput {
  invitationId: string;
  organizationName: string;
  inviterName: string;
  inviterEmail: string;
  recipientEmail: string;
  role: string;
  expiresAt?: Date | string | number;
  siteUrl: string;
}

export interface BuiltInvitationEmail {
  acceptUrl: string;
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatRole(role: string): string {
  const labels: Record<string, string> = {
    owner: "Owner",
    admin: "Admin",
    member: "Member",
    viewer: "Viewer",
  };
  return role
    .split(",")
    .map((part) => {
      const trimmed = part.trim();
      return (
        labels[trimmed] ??
        (trimmed ? trimmed[0].toUpperCase() + trimmed.slice(1) : trimmed)
      );
    })
    .filter(Boolean)
    .join(", ");
}

function formatExpiry(expiresAt?: Date | string | number): string | null {
  if (expiresAt === undefined) return null;
  const date = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);
  if (Number.isNaN(date.getTime())) return null;
  return `${new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(date)} UTC`;
}

export function buildInvitationUrl(
  siteUrl: string,
  invitationId: string,
): string {
  const base = siteUrl.trim().replace(/\/+$/, "") || "http://localhost:3000";
  const url = new URL("/accept-invitation", `${base}/`);
  url.searchParams.set("id", invitationId);
  return url.toString();
}

/**
 * Editorial, email-client-safe VoiceBrief workspace invitation.
 * Inline styles and table layout keep it consistent across major mail clients.
 */
export function buildInvitationEmail(
  input: InvitationEmailInput,
): BuiltInvitationEmail {
  const acceptUrl = buildInvitationUrl(input.siteUrl, input.invitationId);
  const roleLabel = formatRole(input.role) || "Member";
  const expiryLabel = formatExpiry(input.expiresAt);
  const subject = `${input.inviterName} invited you to join ${input.organizationName} on VoiceBrief`;

  const intro = `${input.inviterName} (${input.inviterEmail}) invited you to join the ${input.organizationName} workspace on VoiceBrief as ${roleLabel}.`;

  const text = [
    "VoiceBrief",
    "",
    "You're invited to a shared workspace",
    "",
    intro,
    "",
    "Accept your invitation:",
    acceptUrl,
    "",
    expiryLabel
      ? `This invitation expires on ${expiryLabel}.`
      : "This invitation expires in 7 days.",
    "",
    `This email was sent to ${input.recipientEmail}. If you were not expecting this invitation, you can safely ignore it.`,
    "",
    "VoiceBrief turns meeting audio into searchable transcripts, quote-grounded decisions, and assignable action items.",
  ].join("\n");

  const safeOrganization = escapeHtml(input.organizationName);
  const safeInviter = escapeHtml(input.inviterName);
  const safeInviterEmail = escapeHtml(input.inviterEmail);
  const safeRole = escapeHtml(roleLabel);
  const safeRecipient = escapeHtml(input.recipientEmail);
  const safeUrl = escapeHtml(acceptUrl);
  const safeExpiry = expiryLabel
    ? `This invitation expires on ${escapeHtml(expiryLabel)}.`
    : "This invitation expires in 7 days.";

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f1ea;color:#1f2421;font-family:Georgia,'Times New Roman',serif;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
      ${escapeHtml(input.inviterName)} invited you to join ${safeOrganization} on VoiceBrief.
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f4f1ea;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#fffdf8;border:1px solid #e4ded1;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="padding:28px 36px 20px;border-bottom:1px solid #ece6da;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="vertical-align:middle;padding-right:10px;">
                      <span style="display:inline-block;width:30px;height:30px;line-height:30px;text-align:center;border-radius:6px;background-color:#2f5d50;color:#fffdf8;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:700;">V</span>
                    </td>
                    <td style="vertical-align:middle;font-size:21px;font-weight:600;letter-spacing:-0.02em;color:#1f2421;">VoiceBrief</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:36px;">
                <p style="margin:0 0 10px;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#2f5d50;">Workspace invitation</p>
                <h1 style="margin:0 0 18px;font-size:30px;line-height:1.2;font-weight:500;letter-spacing:-0.02em;color:#1f2421;">You're invited to join ${safeOrganization}</h1>
                <p style="margin:0 0 18px;font-size:16px;line-height:1.65;color:#4b514c;">
                  ${safeInviter} <span style="color:#7a7f79;">(${safeInviterEmail})</span> invited you to collaborate in the <strong style="color:#1f2421;">${safeOrganization}</strong> workspace as <strong style="color:#1f2421;">${safeRole}</strong>.
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0;">
                  <tr>
                    <td style="border-radius:8px;background-color:#2f5d50;">
                      <a href="${safeUrl}" style="display:inline-block;padding:14px 26px;border-radius:8px;color:#fffdf8;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:700;text-decoration:none;">Accept invitation</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 10px;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.6;color:#666c66;">
                  Or paste this link into your browser:
                </p>
                <p style="margin:0 0 22px;word-break:break-all;font-family:Courier,monospace;font-size:12px;line-height:1.6;color:#2f5d50;">
                  <a href="${safeUrl}" style="color:#2f5d50;text-decoration:underline;">${safeUrl}</a>
                </p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f4f1ea;border-radius:8px;">
                  <tr>
                    <td style="padding:14px 16px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#5d635d;">
                      <strong style="color:#1f2421;">What you'll get:</strong> shared meeting recordings, speaker-diarized transcripts, quote-grounded decisions, and assignable action items.<br /><br />
                      ${safeExpiry} Sign in with <strong style="color:#1f2421;">${safeRecipient}</strong> to accept or decline.
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 36px 26px;border-top:1px solid #ece6da;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.6;color:#7a7f79;">
                This invitation was sent to ${safeRecipient}. If you were not expecting it, you can safely ignore this email.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { acceptUrl, subject, html, text };
}
