import { useEffect, useState } from "react";
import { fetchPrivateFile, openPrivateFile } from "../../services/fileService.js";

// OWNER: Hafsa. Small helpers used only by the Company module pages.

// The database stores disk paths ("uploads/logos/x.png"); some endpoints return API links ("/files/logos/x.png").
// This accepts both and returns { folder, name } for fileService.
export function splitStoredPath(value) {
  const parts = String(value || "").replace(/\\/g, "/").split("/").filter(Boolean);
  if (parts[0] === "files" || parts[0] === "uploads") parts.shift();
  return parts.length >= 2 ? { folder: parts[0], name: parts.slice(1).join("/") } : null;
}

// Opens a private file (logo, proof, resume) in a new tab with the login token.
export async function openCompanyFile(value) {
  const file = splitStoredPath(value);
  if (!file) throw new Error("This file is not available.");
  return openPrivateFile(file.folder, file.name);
}

// Loads a private image (company logo) as a blob URL for an <img>. Returns "" while loading or when there is none.
export function useStoredImage(value) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const file = splitStoredPath(value);
    if (!file) { setUrl(""); return undefined; }
    let alive = true;
    let objectUrl = "";
    fetchPrivateFile(file.folder, file.name)
      .then((blob) => {
        if (!alive) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => { if (alive) setUrl(""); });
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [value]);
  return url;
}

// Backend validation answers { data: ['"title" length must be at least 3 characters long', ...], code: 'VALIDATION_ERROR' }.
// Turns that into { title: 'Title length must be ...' } so each message appears under its own field.
export function fieldErrorsFromApi(err, labels = {}) {
  const list = err?.response?.data?.data;
  const out = {};
  if (!Array.isArray(list)) return out;
  list.forEach((raw) => {
    const message = String(raw);
    const match = /^"([^"]+)"\s*(.*)$/.exec(message);
    if (!match) return;
    const [, field, rest] = match;
    if (out[field]) return;
    const label = labels[field] || field;
    out[field] = `${label} ${rest}`.trim();
  });
  return out;
}

// Filter options only. The statuses shown in tables always come from the API through <StatusBadge />.
export const APPLICATION_STATUS_OPTIONS = ["Applied", "Under Review", "Selected", "Offer Accepted", "Rejected", "Withdrawn", "Offer Declined"];
export const ATTENDANCE_STATUS_OPTIONS = ["Present", "Half Day", "Absent"];

// "Name (roll number)" label used in selects.
export const studentLabel = (student) => (student ? `${student.name}${student.rollNumber ? ` (${student.rollNumber})` : ""}` : "-");
