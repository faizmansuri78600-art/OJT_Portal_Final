// WM1 / R22: website text is PLAIN text. Strip every HTML tag on the server, keep paragraphs
// (blank line between them), trim, and enforce a maximum length. React escapes on display.
const sanitizeHtml = require("sanitize-html");

const ENTITIES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };

function sanitizeText(input, maxLength) {
  if (input === null || input === undefined) return "";
  let text = String(input).replace(/\r\n?/g, "\n");
  // allowedTags: [] removes all tags; script/style content is dropped completely.
  text = sanitizeHtml(text, { allowedTags: [], allowedAttributes: {} });
  // sanitize-html escapes & < > ; we store plain text, so turn those entities back (display escapes again).
  text = text.replace(/&(amp|lt|gt|quot|#39);/g, (m) => ENTITIES[m]);
  text = text.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (Number.isInteger(maxLength) && maxLength > 0 && text.length > maxLength) text = text.slice(0, maxLength);
  return text;
}

module.exports = sanitizeText;
