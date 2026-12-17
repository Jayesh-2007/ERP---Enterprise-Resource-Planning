import { apiClient } from './client.js';

export async function listUsersApi(search = '') {
  const { data } = await apiClient.get('/users', {
    params: search ? { search } : undefined,
  });
  return data;
}

export async function getUserApi(userId) {
  const { data } = await apiClient.get(`/users/${userId}`);
  return data;
}

export async function updateUserAccessApi(userId, payload) {
  const { data } = await apiClient.patch(`/users/${userId}`, payload);
  return data;
}

export async function fetchRolesMetaApi() {
  const { data } = await apiClient.get('/users/meta/roles');
  return data;
}
