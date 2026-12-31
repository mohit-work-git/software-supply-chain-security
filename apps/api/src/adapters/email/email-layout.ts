export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function emailText(heading: string, lines: string[]): string {
  return ["Supply Chain Security", "", heading, "", ...lines].join("\n");
}

export function wrapEmailHtml(heading: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#eef4f4;font-family:Segoe UI,Arial,sans-serif;color:#12202b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #cfdcda;border-radius:12px;">
      <tr>
        <td style="padding:20px 24px;background:#0f6e6b;color:#f4fbfb;border-radius:12px 12px 0 0;font-size:16px;font-weight:600;">
          Supply Chain Security
        </td>
      </tr>
      <tr>
        <td style="padding:24px;">
          <p style="margin:0 0 12px;font-size:18px;font-weight:600;">${escapeHtml(heading)}</p>
          ${bodyHtml}
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function highlightedValueHtml(value: string): string {
  return `<p style="margin:0 0 20px;padding:16px;background:#e7f0ef;border-radius:8px;text-align:center;font-size:22px;letter-spacing:0.08em;font-weight:700;color:#0f6e6b;">
            ${escapeHtml(value)}
          </p>`;
}

export function mutedParagraphHtml(text: string): string {
  return `<p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#5b6b78;">${escapeHtml(text)}</p>`;
}

export function footerParagraphHtml(text: string): string {
  return `<p style="margin:0;font-size:13px;line-height:1.5;color:#5b6b78;">${escapeHtml(text)}</p>`;
}
