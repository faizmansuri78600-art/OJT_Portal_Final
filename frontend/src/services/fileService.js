import api from "./api.js";

// OWNER: Junaid. Private files (resume, proof, report, certificate) need the login token, so a plain <a href> cannot open them.
// Fetch the file as a Blob, then open or save it with the helpers below.
// GET /files/:folder/:name  (folder: resumes | proofs | logos | reports | diary | certificates)
export const fetchPrivateFile = (folder, name) => api.get(`/files/${folder}/${name}`, { responseType: "blob" }).then((r) => r.data);

export async function openPrivateFile(folder, name) {
  // The tab is opened BEFORE the download, otherwise the browser's popup blocker silently blocks it.
  const tab = window.open("", "_blank");
  if (tab) tab.opener = null;
  try {
    const blob = await fetchPrivateFile(folder, name);
    const url = URL.createObjectURL(blob);
    if (tab) tab.location.href = url;
    else saveBlob(blob, name); // popups fully blocked: download instead
  } catch (err) {
    tab?.close();
    // with responseType "blob" the server's error JSON is also a Blob: turn it back into JSON
    if (err?.response?.data instanceof Blob) {
      try { err.response.data = JSON.parse(await err.response.data.text()); } catch { /* keep as is */ }
    }
    throw err;
  }
}

export function saveBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// The API returns private file links as paths like "/files/resumes/abc.pdf". Open one of those:
//   <Button onClick={() => openByApiPath(profile.resumeUrl)}>View resume</Button>
export async function openByApiPath(apiPath) {
  const parts = String(apiPath || "").split("/").filter(Boolean);
  if (parts.length < 3 || parts[0] !== "files") throw new Error("Invalid file path");
  return openPrivateFile(parts[1], parts.slice(2).join("/"));
}
