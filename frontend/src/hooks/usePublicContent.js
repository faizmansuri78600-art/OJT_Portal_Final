import { useEffect, useRef, useState } from "react";
import { getApiError } from "../utils/apiError.js";

// Loads data with loading + error states and a reload() for the Retry button (S65, no endless spinner).
//   const { data, loading, error, errorStatus, reload } = usePublicContent(() => getSite(), []);
export default function usePublicContent(fetcher, deps = []) {
  const fetchRef = useRef(fetcher);
  fetchRef.current = fetcher;
  const [state, setState] = useState({ data: null, loading: true, error: null, errorStatus: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null, errorStatus: null }));
    Promise.resolve()
      .then(() => fetchRef.current())
      .then((data) => alive && setState({ data, loading: false, error: null, errorStatus: null }))
      .catch((err) => {
        const e = getApiError(err);
        if (alive) setState({ data: null, loading: false, error: e.message, errorStatus: e.status });
      });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  return { ...state, reload: () => setTick((t) => t + 1) };
}
