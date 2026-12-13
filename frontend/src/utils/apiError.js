// One place that turns an axios error into text for the screen. Never shows stack traces or raw objects.
export function getApiError(err) {
  const res = err && err.response;
  if (!res) {
    return { message: "Cannot reach the server. Check your connection and try again.", status: 0, code: "NETWORK" };
  }
  const body = res.data || {};
  return { message: body.message || "Something went wrong. Please try again.", status: res.status, code: body.code || "ERROR" };
}

export const errorMessage = (err) => getApiError(err).message;
