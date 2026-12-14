import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorMessage } from "../services/api.js";

// Loads data from a service function and gives the three states every page needs.
//   const { data, loading, error, reload } = useFetch(() => studentService.getMyApplications({ page, limit: 10 }), [page]);
// Render with <DataState loading={loading} error={error} onRetry={reload} empty={!data?.items?.length}> ... </DataState>
export default function useFetch(fetcher, deps = [], { enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState("");
  const latest = useRef(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const run = useCallback(async () => {
    const id = ++latest.current;
    setLoading(true);
    setError("");
    try {
      const result = await fetcherRef.current();
      if (id === latest.current) setData(result);
    } catch (err) {
      if (id === latest.current) setError(getErrorMessage(err));
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);

  return { data, loading, error, reload: run, setData };
}
