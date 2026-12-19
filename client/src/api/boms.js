import { apiClient } from './client.js';

export async function listBomsApi({ search = '', finishedProductId = '' } = {}) {
  const params = {};
  if (search) params.search = search;
  if (finishedProductId) params.finishedProductId = finishedProductId;
  const { data } = await apiClient.get('/boms', { params });
  return data;
}

export async function getBomApi(id) {
  const { data } = await apiClient.get(`/boms/${id}`);
  return data;
}

export async function createBomApi(payload) {
  const { data } = await apiClient.post('/boms', payload);
  return data;
}

export async function updateBomApi(id, payload) {
  const { data } = await apiClient.patch(`/boms/${id}`, payload);
  return data;
}

export async function deleteBomApi(id) {
  const { data } = await apiClient.delete(`/boms/${id}`);
  return data;
}

export async function listWorkCentersApi(search = '') {
  const { data } = await apiClient.get('/work-centers', {
    params: search ? { search } : undefined,
  });
  return data;
}

export async function createWorkCenterApi(payload) {
  const { data } = await apiClient.post('/work-centers', payload);
  return data;
}

export async function updateWorkCenterApi(id, payload) {
  const { data } = await apiClient.patch(`/work-centers/${id}`, payload);
  return data;
}

export async function deleteWorkCenterApi(id) {
  const { data } = await apiClient.delete(`/work-centers/${id}`);
  return data;
}
