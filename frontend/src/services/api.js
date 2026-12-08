const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const TOKEN_KEY = 'bookmydoc_token';
const USER_KEY = 'bookmydoc_user';

export function getStoredSession() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_KEY);
    return {
      token: token || null,
      user: rawUser ? JSON.parse(rawUser) : null,
    };
  } catch {
    return { token: null, user: null };
  }
}

export function saveStoredSession(token, user) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearStoredSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function request(path, { method = 'GET', body, params } = {}) {
  const { token } = getStoredSession();
  const url = new URL(`${API_BASE}${path}`, window.location.origin);

  if (params) {
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        url.searchParams.set(key, String(val));
      }
    });
  }

  const headers = {
    Accept: 'application/json',
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url.pathname + url.search, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || `Request failed with status ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return data;
}

export const api = {
  // Authentication
  registerPatient: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  getMe: () => request('/auth/me'),
  updateProfile: (payload) => request('/auth/profile', { method: 'PUT', body: payload }),

  // Doctors & Slots
  listDoctors: (params) => request('/doctors', { params }),
  getDoctorSlots: (doctorId, date) =>
    request(`/doctors/${doctorId}/slots`, { params: { date } }),
  updateMySchedule: (payload) =>
    request('/doctors/me/schedule', { method: 'PUT', body: payload }),

  // Appointments (CRUD)
  listAppointments: (params) => request('/appointments', { params }),
  createAppointment: (payload) => request('/appointments', { method: 'POST', body: payload }),
  updateAppointment: (id, payload) =>
    request(`/appointments/${id}`, { method: 'PUT', body: payload }),
  deleteAppointment: (id) => request(`/appointments/${id}`, { method: 'DELETE' }),

  // Previous Medical Records (CRUD)
  listMedicalRecords: (params) => request('/medical-records', { params }),
  createMedicalRecord: (payload) =>
    request('/medical-records', { method: 'POST', body: payload }),
  updateMedicalRecord: (id, payload) =>
    request(`/medical-records/${id}`, { method: 'PUT', body: payload }),
  deleteMedicalRecord: (id) =>
    request(`/medical-records/${id}`, { method: 'DELETE' }),

  // Digital Prescriptions (CRUD)
  listPrescriptions: (params) => request('/prescriptions', { params }),
  savePrescription: (payload) => request('/prescriptions', { method: 'POST', body: payload }),
  updatePrescription: (id, payload) =>
    request(`/prescriptions/${id}`, { method: 'PUT', body: payload }),
  deletePrescription: (id) => request(`/prescriptions/${id}`, { method: 'DELETE' }),

  // Payments
  listPayments: () => request('/payments'),
  checkoutPayment: (payload) => request('/payments/checkout', { method: 'POST', body: payload }),
  refundPayment: (id) => request(`/payments/${id}/refund`, { method: 'PUT' }),

  // Admin Operations
  getAdminOverview: () => request('/admin/overview'),
  adminListDoctors: () => request('/admin/doctors'),
  adminCreateDoctor: (payload) => request('/admin/doctors', { method: 'POST', body: payload }),
  adminUpdateDoctor: (id, payload) =>
    request(`/admin/doctors/${id}`, { method: 'PUT', body: payload }),
  adminDeleteDoctor: (id) => request(`/admin/doctors/${id}`, { method: 'DELETE' }),
  adminListPatients: () => request('/admin/patients'),
  adminDeletePatient: (id) => request(`/admin/patients/${id}`, { method: 'DELETE' }),
};
