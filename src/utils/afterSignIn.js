// Where to go after signing in: back to the page they were heading for, or
// their usual starting place. A page meant for another kind of account (left
// over from someone else using this phone) is ignored.
const NOT_FOR = {
  admin: /^\/(account|distributor)\b/,
  distributor: /^\/(admin|account)\b/,
  customer: /^\/(admin|distributor)\b/,
};

export function afterSignIn(user, from) {
  const usual = user.role === "admin" ? "/admin" : user.role === "distributor" ? "/distributor" : "/catalog";
  if (!from || !/^\/(?!\/)/.test(from) || NOT_FOR[user.role]?.test(from)) return usual;
  return from;
}
