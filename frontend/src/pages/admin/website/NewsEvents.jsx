import NewsEventsManager from "../../../components/website/NewsEventsManager.jsx";
import { ROLES } from "../../../constants/roles.js";

// OWNER: Ayesha (the shared component). This page only renders it.
// Route: /admin/website/news
export default function NewsEvents() {
  return <NewsEventsManager role={ROLES.ADMIN} />;
}
