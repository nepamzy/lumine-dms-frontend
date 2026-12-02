// Turns a failed API call into a message that tells the person the real
// problem. The old fallback ("Check your details") was shown for EVERY
// failure that had no message from the server — including when the server
// itself was down — so people with correct passwords thought they had the
// wrong ones.
export function apiErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  const message = err?.response?.data?.message;
  if (message) return message;

  // No response at all: server unreachable, asleep, or the phone is offline.
  if (!err?.response) {
    return "We can't reach Lumine right now. This isn't a problem with your details — please check your internet connection and try again in a minute.";
  }
  // The server answered, but with an error page instead of our own message.
  if (err.response.status >= 500) {
    return "Lumine is temporarily unavailable. This isn't a problem with your details — please try again in a few minutes.";
  }
  if (err.response.status === 429) {
    return "Too many attempts. Please wait a few minutes and try again.";
  }
  return fallback;
}
