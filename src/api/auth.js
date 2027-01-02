import api, { setAccessToken } from "./client";
import { localPhone } from "../utils/phone";

export async function register(payload) {
  const { data } = await api.post("/auth/register", payload);
  return data.data;
}

async function signIn(email, password) {
  const { data } = await api.post("/auth/login", { email, password });
  setAccessToken(data.data.accessToken);
  return data.data.user;
}

// Phones add a space after a suggestion and capitals to the first letter, and
// people write their number in different ways. None of that is a wrong password.
export async function login(emailOrPhone, password) {
  const typed = String(emailOrPhone).trim();
  if (typed.includes("@")) return signIn(typed.toLowerCase(), password);
  try {
    return await signIn(typed, password);
  } catch (err) {
    const local = localPhone(typed);
    if (err.response?.status !== 401 || local === typed) throw err;
    return signIn(local, password);
  }
}

export async function refreshSession() {
  const { data } = await api.post("/auth/refresh");
  setAccessToken(data.data.accessToken);
  return data.data.accessToken;
}

export async function logout() {
  await api.post("/auth/logout");
  setAccessToken(null);
}
export async function updateProfile(updates) {
  const { data } = await api.patch("/auth/me", updates);
  return data.data;
}

export async function changePassword(currentPassword, newPassword) {
  const { data } = await api.post("/auth/change-password", { currentPassword, newPassword });
  return data.data;
}

export async function forgotPassword(email) {
  const { data } = await api.post("/auth/forgot-password", { email });
  return data;
}

export async function verifyResetOtp(email, code) {
  const { data } = await api.post("/auth/verify-reset-otp", { email, code });
  return data.data.resetToken;
}

export async function resetPassword(resetToken, newPassword) {
  const { data } = await api.post("/auth/reset-password", { resetToken, newPassword });
  setAccessToken(data.data.accessToken);
  return data.data.user;
}

export async function acknowledgePaymentNotice() {
  const { data } = await api.post("/auth/acknowledge-payment-notice");
  return data;
}

export async function updateLocation(latitude, longitude) {
  const { data } = await api.patch("/auth/me/location", { latitude, longitude });
  return data.data;
}

export async function getDistributorAgreement() {
  const { data } = await api.get("/auth/distributor-agreement");
  return data.data;
}

export async function getMyAgreement() {
  const { data } = await api.get("/auth/me/agreement");
  return data.data;
}

export async function signMyAgreement(payload) {
  const { data } = await api.post("/auth/me/agreement", payload);
  return data.data;
}
