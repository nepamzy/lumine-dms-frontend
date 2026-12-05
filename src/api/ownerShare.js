import api from "./client";

export async function getRevenueShare() {
  const { data } = await api.get("/owner/revenue-share");
  return data.data;
}
export async function listRevenueShareBanks() {
  const { data } = await api.get("/owner/revenue-share/banks");
  return data.data;
}
export async function resolveRevenueShareAccount(bankCode, accountNumber) {
  const { data } = await api.post("/owner/revenue-share/resolve", { bankCode, accountNumber });
  return data.data;
}
export async function saveRevenueShareAccount(bankCode, accountNumber) {
  const { data } = await api.put("/owner/revenue-share/account", { bankCode, accountNumber });
  return data.data;
}
