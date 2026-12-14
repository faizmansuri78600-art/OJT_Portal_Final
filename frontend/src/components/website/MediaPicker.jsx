import { Input } from "../common/Field.jsx";

// OWNER: Junaid (Media Library). Contract used by Faizan, Safwan and Ayesha: <MediaPicker label value onChange />
//   value = mediaId string ("MF001") or "" ; onChange(mediaId)
// TEMPORARY version: a plain text box for the media id so other pages can be built now.
// Junaid replaces the inside with a modal that lists images from websiteService.listMedia(). Keep the props unchanged.
export default function MediaPicker({ label = "Image", value = "", onChange, error }) {
  return <Input label={label} value={value} onChange={(e) => onChange(e.target.value)} error={error} hint="Media id from the Media Library (for example MF001)" />;
}
