import usePublicContent from "../../hooks/usePublicContent.js";
import { getPage } from "../../services/publicService.js";
import Loader from "../../components/common/Loader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import PageSections from "../../components/common/PageSections.jsx";

// OWNER: Junaid
// Route: /about   All text comes from the API (P2).
export default function About() {
  const { data, loading, error, reload } = usePublicContent(() => getPage("about"), []);
  if (loading) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  return <PageSections sections={data.sections} />;
}
