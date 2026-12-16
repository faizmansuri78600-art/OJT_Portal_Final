import { useCallback, useState } from "react";
import { getErrorMessage } from "../services/api.js";

// For buttons and forms that WRITE data (POST / PUT / PATCH / DELETE). useFetch is for reading.
//   const save = useMutation(studentService.updateMyProfile);
//   const onSubmit = async () => { const ok = await save.run(body); if (ok) toast.success("Saved"); };
//   <Button loading={save.loading}>Save</Button>   <Notice type="error">{save.error}</Notice>
// run() returns { data } on success and null on error (the message is in `error`), so it never throws into the page.
export default function useMutation(fn) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const run = useCallback(async (...args) => {
    setLoading(true);
    setError("");
    try {
      return { data: await fn(...args) };
    } catch (err) {
      setError(getErrorMessage(err));
      return null;
    } finally {
      setLoading(false);
    }
  }, [fn]);
  return { run, loading, error, clearError: () => setError("") };
}
