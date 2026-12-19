import { apiClient } from './client.js';

export async function signupApi(payload) {
  const { data } = await apiClient.post('/auth/signup', payload);
  return data;
}

export async function loginApi(payload) {
  const { data } = await apiClient.post('/auth/login', payload);
  return data;
}

export async function fetchMeApi() {
  const { data } = await apiClient.get('/auth/me');
  return data;
}

export async function updateProfileApi(payload) {
  const { data } = await apiClient.patch('/auth/profile', payload);
  return data;
}

export async function fetchStaffApi() {
  const { data } = await apiClient.get('/auth/staff');
  return data;
}
