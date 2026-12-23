
import ErrorPage from "./ErrorPage.jsx";

export default function Forbidden() {
  return (
    <ErrorPage
      code="403"
      title="Forbidden"
      description="You don’t have permission to access this page. This area is restricted to authorised users only."
      type="forbidden"
    />
  );
}
