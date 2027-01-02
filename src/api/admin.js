import api from "./client";

export async function createProduct(payload) {
  const { data } = await api.post("/products", payload);
  return data.data;
}

export async function updateProduct(id, payload) {
  const { data } = await api.patch(`/products/${id}`, payload);
  return data.data;
}

// Switch one size on/off. Off = shoppers see "not available, get in touch".
export async function setVariantAvailability(productId, variantId, isAvailable) {
  const { data } = await api.patch(`/products/${productId}/variants/${variantId}`, { isAvailable });
  return data.data;
}

// What a pack costs. `sizes` is [{ variantId, packPrice, steps: [{ minQty, price }] }],
// and the server answers with every size at its new prices.
export async function setPrices(productId, sizes) {
  const { data } = await api.put(`/products/${productId}/prices`, { sizes });
  return data.data;
}

export async function deleteProduct(productId) {
  const { data } = await api.delete(`/products/${productId}`);
  return data.data;
}

export async function addBatch(productId, payload) {
  const { data } = await api.post(`/products/${productId}/batches`, payload);
  return data.data;
}

export async function updateBatchQuantity(productId, batchId, quantity) {
  const { data } = await api.patch(`/products/${productId}/batches/${batchId}`, { quantity });
  return data.data;
}

export async function deleteBatch(productId, batchId) {
  const { data } = await api.delete(`/products/${productId}/batches/${batchId}`);
  return data.data;
}

export async function listAllOrders(status) {
  const { data } = await api.get("/orders", { params: status ? { status } : {} });
  return data.data;
}

export async function updateOrderStatus(orderId, status) {
  const { data } = await api.patch(`/orders/${orderId}/status`, { status });
  return data.data;
}

export async function deleteOrder(orderId) {
  const { data } = await api.delete(`/orders/${orderId}`);
  return data;
}

export async function assignDistributor(orderId, distributorId) {
  const { data } = await api.patch(`/orders/${orderId}/assign-distributor`, { distributorId });
  return data.data;
}

export async function changeDistributorType(distributorId, distributorType) {
  const { data } = await api.patch(`/admin/distributors/${distributorId}/type`, { distributorType });
  return data.data;
}

export async function listDistributors(status, distributorType) {
  const params = {};
  if (status) params.status = status;
  if (distributorType) params.distributorType = distributorType;
  const { data } = await api.get("/admin/distributors", { params });
  return data.data;
}

export async function approveDistributor(id, territoryId) {
  const { data } = await api.patch(`/admin/distributors/${id}/approve`, { territoryId });
  return data.data;
}

export async function rejectDistributor(id) {
  const { data } = await api.patch(`/admin/distributors/${id}/reject`);
  return data.data;
}

export async function listTerritories() {
  const { data } = await api.get("/admin/distributors/territories/all");
  return data.data;
}

export async function salesReport(params) {
  const { data } = await api.get("/reports/sales", { params });
  return data.data;
}

export async function inventoryReport(params) {
  const { data } = await api.get("/reports/inventory", { params });
  return data.data;
}

export async function repRevenueBreakdown(params) {
  const { data } = await api.get("/reports/rep-revenue", { params });
  return data.data;
}

export async function userTotals() {
  const { data } = await api.get("/reports/user-totals");
  return data.data;
}

export async function monthlyRevenue() {
  const { data } = await api.get("/reports/monthly-revenue");
  return data.data;
}
export async function listCustomers(distributorId) {
  const { data } = await api.get("/admin/customers", distributorId ? { params: { distributorId } } : {});
  return data.data;
}

export async function reassignCustomerDistributor(customerId, distributorId) {
  const { data } = await api.patch(`/admin/customers/${customerId}/distributor`, { distributorId });
  return data.data;
}

export async function getCustomerHistory(customerId) {
  const { data } = await api.get(`/admin/customers/${customerId}/history`);
  return data.data;
}

// Answers with { code, expiresAt }. The code can't be looked up again later.
export async function makePasswordCode(customerId) {
  const { data } = await api.post(`/admin/customers/${customerId}/password-code`);
  return data.data;
}

export async function removeCustomer(customerId) {
  const { data } = await api.delete(`/admin/customers/${customerId}`);
  return data;
}

export async function removeDistributor(distributorId) {
  const { data } = await api.delete(`/admin/distributors/${distributorId}`);
  return data;
}

export async function listTrash() {
  const { data } = await api.get("/admin/distributors/trash");
  return data.data;
}

export async function restoreUser(userId) {
  const { data } = await api.patch(`/admin/distributors/trash/${userId}/restore`);
  return data;
}

export async function listDeletedOrders() {
  const { data } = await api.get("/orders/trash");
  return data.data;
}

export async function restoreOrder(orderId) {
  const { data } = await api.patch(`/orders/${orderId}/restore`);
  return data;
}

export async function getDistributorHistory(distributorId) {
  const { data } = await api.get(`/admin/distributors/${distributorId}/history`);
  return data.data;
}

export async function getDistributorHierarchySalesReps(distributorId) {
  const { data } = await api.get(`/admin/distributors/${distributorId}/hierarchy/sales-reps`);
  return data.data;
}

export async function getDistributorHierarchyCustomers(distributorId) {
  const { data } = await api.get(`/admin/distributors/${distributorId}/hierarchy/customers`);
  return data.data;
}

// A sales rep's own approval-anchored cycles (e.g. "approved the 15th" ->
// cycles run 15th-to-14th) — replaces the old shared year/month picker.
export async function listRepCycles(distributorId) {
  const { data } = await api.get(`/admin/distributors/${distributorId}/target-overview/cycles`);
  return data.data;
}

export async function getTargetOverviewForRep(distributorId, cycleIndex) {
  const { data } = await api.get(`/admin/distributors/${distributorId}/target-overview`, {
    params: { cycle: cycleIndex },
  });
  return data.data;
}

export async function reassignSalesRep(salesRepDistributorId, newDistributorId) {
  const { data } = await api.patch(`/admin/distributors/${salesRepDistributorId}/reassign`, { newDistributorId });
  return data.data;
}

export async function getRepOrdersByMonth(distributorId) {
  const { data } = await api.get(`/admin/distributors/${distributorId}/orders-by-month`);
  return data.data;
}

export async function listAllSalesReps() {
  const { data } = await api.get(`/admin/distributors/sales-reps/all`);
  return data.data;
}

export async function auditHierarchyLinks() {
  const { data } = await api.get(`/admin/distributors/hierarchy/audit`);
  return data.data;
}

export async function setDistributorBatch(distributorId, batch) {
  const { data } = await api.patch(`/admin/distributors/${distributorId}/batch`, { batch });
  return data.data;
}
