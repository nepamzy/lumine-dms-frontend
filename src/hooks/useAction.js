import { useState } from "react";
import { apiErrorMessage } from "../utils/apiError";

// Runs something that changes data on the server and keeps track of whether
// it's busy and what went wrong. `run` answers true when it worked.
export default function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const run = async (work, message = "That didn't work. Please try again.") => {
    setBusy(true);
    setError(null);
    try {
      await work();
      return true;
    } catch (err) {
      setError(apiErrorMessage(err, message));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}
