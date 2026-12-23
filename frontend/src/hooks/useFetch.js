
import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorMessage } from "../services/api.js";

export default function useFetch(
  fetcher,
  deps = [],
  { enabled = true } = {}
) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState("");
  const [errorStatus, setErrorStatus] = useState(0);

  const latest = useRef(0);
  const fetcherRef = useRef(fetcher);

  fetcherRef.current = fetcher;

  const run = useCallback(async () => {
    const id = ++latest.current;

    setLoading(true);
    setError("");
    setErrorStatus(0);

    try {
      const result = await fetcherRef.current();

      if (id === latest.current) {
        setData(result);
      }
    } catch (err) {
      if (id === latest.current) {
        setError(getErrorMessage(err));
        setErrorStatus(err?.response?.status || 0);
      }
    } finally {
      if (id === latest.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (enabled) {
      run();
    } else {
      setLoading(false);
    }

    return () => {
      latest.current += 1;
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);

  return {
    data,
    loading,
    error,
    errorStatus,
    reload: run,
    setData,
  };
}
