// One way of writing a Nigerian number, so "0803 000 0015", "+234 803 000 0015"
// and "08030000015" are all the same person.
export function localPhone(value) {
  return String(value || "")
    .replace(/[^\d+]/g, "")
    .replace(/^\+?234(?=\d{10}$)/, "0");
}

// A problem worth telling someone about before they send a form, or null.
export function phoneProblem(value) {
  const n = localPhone(value);
  if (/^0[789][01]\d{8}$/.test(n)) return null;
  if (/^\+/.test(n) && n.length >= 9) return null; // a number from another country
  return "That doesn't look like a full phone number. It should have 11 digits, like 08012345678.";
}
