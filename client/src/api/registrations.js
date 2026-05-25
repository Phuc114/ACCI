import axios from 'axios';

const registrationsApi = axios.create({
  baseURL: 'http://localhost:5000/api',
});

export async function fetchRegistrations(params = {}) {
  const response = await registrationsApi.get('/registrations', { params });
  return response.data;
}

export async function fetchRegistrationMeta() {
  const response = await registrationsApi.get('/registrations/meta');
  return response.data;
}

export async function fetchRegistrationDetail(registrationId) {
  const response = await registrationsApi.get(`/registrations/${registrationId}`);
  return response.data;
}

export async function createRegistration(payload) {
  const response = await registrationsApi.post('/registrations', payload);
  return response.data;
}

export async function updateRegistration(registrationId, payload) {
  const response = await registrationsApi.put(`/registrations/${registrationId}`, payload);
  return response.data;
}

export async function deleteRegistration(registrationId) {
  const response = await registrationsApi.delete(`/registrations/${registrationId}`);
  return response.data;
}
