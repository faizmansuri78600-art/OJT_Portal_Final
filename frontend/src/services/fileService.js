import api from "./api.js";

// OWNER: Junaid. Private files (resume, proof, report, certificate) need the login token, so a plain <a href> cannot open them.
// Fetch the file as a Blob, then open or save it with the helpers below.
// GET /files/:folder/:name  (folder: resumes | proofs | logos | reports | diary | certificates)
export const fetchPrivateFile = (folder, name) => api.get(`/files/${folder}/${name}`, { responseType: "blob" }).then((r) => r.data);

export async function openPrivateFile(folder, name) {
  const blob = await fetchPrivateFile(folder, name);
  window.open(URL.createObjectURL(blob), "_blank", "noopener");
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
