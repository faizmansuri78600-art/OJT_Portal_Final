import NewsEventsManager from "../../components/website/NewsEventsManager.jsx";
import { ROLES } from "../../constants/roles.js";

// OWNER: Noziya (this page). The component itself is built by Ayesha.
// Route: /coordinator/news
export default function News() {
  return <NewsEventsManager role={ROLES.COORDINATOR} />;
}
