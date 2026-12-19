// Plain-text rule for all website text (Blueprint W5, R22, WM1).
// Removes script/style elements with their content, comments and every HTML tag (also broken or
// unfinished tags such as "<img src=x onerror=alert(1)"), control characters, and extra spaces.
// The result is plain text. React escapes it on display. If Faizan's utils/sanitizeText.js is merged
// later, this file can simply call it; nothing else needs to change.
function stripHtml(input) {
  if (input === null || input === undefined) return "";
  let text = String(input);
  let previous;
  do {
    previous = text;
    text = text
      .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<\/?[a-zA-Z!?][^>]*(>|$)/g, "");
  } while (text !== previous);
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

module.exports = stripHtml;
