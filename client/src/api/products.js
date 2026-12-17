import { apiClient } from './client.js';

export async function listProductsApi({ search = '', strategy = '' } = {}) {
  const params = {};
  if (search) params.search = search;
  if (strategy) params.strategy = strategy;
  const { data } = await apiClient.get('/products', { params });
  return data;
}

export async function getProductApi(id) {
  const { data } = await apiClient.get(`/products/${id}`);
  return data;
}

export async function createProductApi(payload) {
  const { data } = await apiClient.post('/products', payload);
  return data;
}

export async function updateProductApi(id, payload) {
  const { data } = await apiClient.patch(`/products/${id}`, payload);
  return data;
}

export async function adjustProductStockApi(id, payload) {
  const { data } = await apiClient.post(`/products/${id}/adjust-stock`, payload);
  return data;
}

export async function deleteProductApi(id) {
  const { data } = await apiClient.delete(`/products/${id}`);
  return data;
}

export async function fetchProductLedgerApi(id) {
  const { data } = await apiClient.get(`/products/${id}/ledger`);
  return data;
}
