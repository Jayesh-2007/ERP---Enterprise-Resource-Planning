import { apiClient } from './client.js';

export async function listVendorsApi(search = '') {
  const { data } = await apiClient.get('/vendors', {
    params: search ? { search } : undefined,
  });
  return data;
}

export async function createVendorApi(payload) {
  const { data } = await apiClient.post('/vendors', payload);
  return data;
}

export async function updateVendorApi(id, payload) {
  const { data } = await apiClient.patch(`/vendors/${id}`, payload);
  return data;
}

export async function deleteVendorApi(id) {
  const { data } = await apiClient.delete(`/vendors/${id}`);
  return data;
}

export async function listPurchaseOrdersApi({ search = '', status = '', mine = false } = {}) {
  const params = {};
  if (search) params.search = search;
  if (status) params.status = status;
  if (mine) params.mine = 'true';
  const { data } = await apiClient.get('/purchase-orders', { params });
  return data;
}

export async function getPurchaseOrderApi(id) {
  const { data } = await apiClient.get(`/purchase-orders/${id}`);
  return data;
}

export async function createPurchaseOrderApi(payload) {
  const { data } = await apiClient.post('/purchase-orders', payload);
  return data;
}

export async function updatePurchaseOrderApi(id, payload) {
  const { data } = await apiClient.patch(`/purchase-orders/${id}`, payload);
  return data;
}

export async function confirmPurchaseOrderApi(id) {
  const { data } = await apiClient.post(`/purchase-orders/${id}/confirm`);
  return data;
}

export async function receivePurchaseOrderApi(id, payload) {
  const { data } = await apiClient.post(`/purchase-orders/${id}/receive`, payload);
  return data;
}

export async function cancelPurchaseOrderApi(id) {
  const { data } = await apiClient.post(`/purchase-orders/${id}/cancel`);
  return data;
}
