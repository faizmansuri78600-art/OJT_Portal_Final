import { useState } from "react";

// Backend list shape: { items, page, limit, total }.  const pg = usePagination(10); pass pg.page / pg.limit to the service.
export default function usePagination(initialLimit = 10) {
  const [page, setPage] = useState(1);
  const [limit] = useState(initialLimit);
  return { page, limit, setPage, reset: () => setPage(1) };
}
