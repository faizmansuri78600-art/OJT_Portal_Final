
import ErrorPage from "./ErrorPage.jsx";

export default function NotFound() {
  return (
    <ErrorPage
      code="404"
      title="Page Not Found"
      description="Sorry, the page you’re looking for doesn’t exist or may have been moved."
      type="not-found"
    />
  );
}
