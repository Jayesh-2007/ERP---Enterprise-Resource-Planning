import axios from 'axios';

export const apiClient = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

export async function fetchHealth() {
  const { data } = await apiClient.get('/health');
  return data;
}
