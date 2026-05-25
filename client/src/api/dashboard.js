import axios from 'axios';

const dashboardApi = axios.create({
  baseURL: 'http://localhost:5000/api',
});

export async function fetchDashboard(role, params = {}) {
  const response = await dashboardApi.get(`/dashboard/${role}`, { params });
  return response.data;
}
