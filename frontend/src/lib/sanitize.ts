import DOMPurify from "dompurify";

// Story content is authored as HTML by admins via the rich text editor.
// Sanitize before rendering with dangerouslySetInnerHTML so a compromised
// admin account (or a bug in the editor's output) can't inject a stored XSS
// payload that runs in every visitor's browser.
export function sanitizeHtml(html: string): string {
  if (typeof window === "undefined") {
    // DOMPurify needs a DOM; on the server just strip tags conservatively
    // rather than risk rendering unsanitized markup during SSR.
    return html.replace(/<[^>]*>/g, "");
  }
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      "p", "br", "strong", "em", "u", "s", "h2", "h3", "ul", "ol", "li",
      "blockquote", "a", "img", "code", "pre",
    ],
    ALLOWED_ATTR: ["href", "src", "alt", "title", "target", "rel"],
  });
}
