/** The branded HTML version of a plain-text message. Paragraphs are split by blank lines; a "label: 123456" paragraph
 *  becomes the large code box. Everything is escaped, and only links to our own site are clickable.
 *  No images or remote files: mail apps block them. */
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function mailHtml(subject: string, body: string, siteUrl: string): string {
  const fa = /[\u0600-\u06FF]/.test(subject);
  const dir = fa ? "rtl" : "ltr", align = fa ? "right" : "left";
  const site = esc(siteUrl);
  const link = (line: string) => (line === siteUrl || line.startsWith(siteUrl + "/")
    ? `<a href="${esc(line)}" dir="ltr" style="color:#8a6a1f;font-weight:bold">${esc(line.replace(/^https?:\/\//, ""))}</a>`
    : esc(line));
  const blocks = body.split(/\n{2,}/).map((p) => {
    const code = /^([^\n:]{1,40}):\s*(\d{6})$/.exec(p);
    if (code) return `<div style="margin:24px 0;padding:18px;border-radius:14px;background:#0b0e27;text-align:center">
<div style="color:#b9bcd6;font-size:13px">${esc(code[1]!)}</div>
<div dir="ltr" style="margin-top:8px;color:#e8c682;font-size:34px;font-weight:bold;letter-spacing:8px;font-family:Consolas,Menlo,monospace">${code[2]}</div></div>`;
    return `<p style="margin:0 0 16px">${p.split("\n").map(link).join("<br>")}</p>`;
  }).join("\n");
  return `<!doctype html><html lang="${fa ? "fa" : "en"}" dir="${dir}"><body style="margin:0;padding:0;background:#f2f2f7">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f2f7;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="max-width:520px;background:#ffffff;border-radius:18px;overflow:hidden;font-family:Tahoma,Arial,sans-serif">
<tr><td style="background:#0b0e27;padding:22px;text-align:center;color:#e8c682;font-size:20px;font-weight:bold">&#10022; ${fa ? "شباهنگ استودیو" : "Shabahang Studio"}</td></tr>
<tr><td style="padding:28px 26px 12px;color:#23253a;font-size:15px;line-height:2;text-align:${align}">
${blocks}
</td></tr>
<tr><td style="padding:14px 26px 22px;border-top:1px solid #ececf3;color:#8b8da3;font-size:12px;text-align:center"><a href="${site}" style="color:#8b8da3">${site.replace(/^https?:\/\//, "")}</a></td></tr>
</table></td></tr></table></body></html>`;
}
