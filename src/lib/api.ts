import type {
  AdminPermission,
  AdminRole,
  AdminUser,
  Appointment,
  AppointmentStatus,
  AuditLogEntry,
  ChatMessage,
  ChatSession,
  CmsContent,
  DemoStaff,
  Doctor,
  LocationNode,
  PagedDoctors,
  ReportSummary,
  Speciality,
  Symptom,
} from '@/types';

/**
 * BACKEND API LAYER — every call goes to this app's own /api/* which Next.js
 * rewrites (proxy) to the Express backend. Same-origin => cookies just work.
 *
 * Auth is dual-mode: the backend sets an httpOnly cookie AND returns the JWT
 * in the login response. The token is kept in localStorage and sent as an
 * Authorization: Bearer header, so sign-in survives browsers that block or
 * drop cookies (Safari ITP, Brave shields, strict Chrome settings).
 */

const TOKEN_KEY = 'pd_admin_token';

function readStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null; // storage unavailable
  }
}

function storeToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // storage unavailable — cookie auth still works
  }
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string) {
    super(`API ${status}: ${code}`);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const { method = 'GET', body } = options;
  const headers: Record<string, string> = {};
  const token = readStoredToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });

  if (!response.ok) {
    let code = 'http_error';
    try {
      const parsed = (await response.json()) as { error?: string };
      if (parsed?.error) code = parsed.error;
    } catch {
      // non-JSON error body
    }
    throw new ApiError(response.status, code);
  }

  return (await response.json()) as T;
}

function soft<T>(fallback: T, run: () => Promise<T>): Promise<T> {
  return run().catch((error) => {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403 || error.status === 404)) {
      return fallback;
    }
    throw error;
  });
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export async function adminLogin(username: string, password: string): Promise<AdminUser> {
  const data = await request<{ user: AdminUser; token?: string }>('/api/admin/login', {
    method: 'POST',
    body: { username, password },
  });
  if (data.token) storeToken(data.token);
  return data.user;
}

export async function getAdmin(): Promise<AdminUser | null> {
  return soft<AdminUser | null>(null, async () => {
    const data = await request<{ user: AdminUser | null }>('/api/admin/me');
    if (!data.user) storeToken(null); // stale token — drop it
    return data.user;
  });
}

export async function adminLogout(): Promise<void> {
  storeToken(null);
  await request('/api/admin/logout', { method: 'POST' }).catch(() => undefined);
}

export async function updateAdminProfile(input: { name: string; phone: string }): Promise<AdminUser> {
  const data = await request<{ user: AdminUser }>('/api/admin/profile', {
    method: 'PATCH',
    body: input,
  });
  return data.user;
}

export async function changeAdminPassword(currentPassword: string, newPassword: string): Promise<void> {
  await request('/api/admin/change-password', {
    method: 'POST',
    body: { currentPassword, newPassword },
  });
}

// ---------------------------------------------------------------------------
// Doctors
// ---------------------------------------------------------------------------

export async function getDoctors(params: { query?: string; page?: number; pageSize?: number } = {}): Promise<PagedDoctors> {
  const search = new URLSearchParams();
  if (params.query) search.set('query', params.query);
  if (params.page) search.set('page', String(params.page));
  if (params.pageSize) search.set('pageSize', String(params.pageSize));
  const qs = search.toString();
  return request<PagedDoctors>(`/api/doctors${qs ? `?${qs}` : ''}`);
}

export async function upsertDoctor(doctor: Partial<Doctor> & { id?: string }): Promise<Doctor> {
  const isUpdate = Boolean(doctor.id);
  return request<Doctor>(isUpdate ? `/api/doctors/${doctor.id}` : '/api/doctors', {
    method: isUpdate ? 'PUT' : 'POST',
    body: doctor,
  });
}

export async function deleteDoctor(id: string): Promise<boolean> {
  try {
    await request(`/api/doctors/${id}`, { method: 'DELETE' });
    return true;
  } catch (error) {
    if (error instanceof ApiError && error.code === 'has_appointments') return false;
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Specialities + symptoms
// ---------------------------------------------------------------------------

export async function getSpecialities(): Promise<Speciality[]> {
  return soft<Speciality[]>([], async () => {
    const data = await request<{ items: Speciality[] }>('/api/specialities');
    return data.items;
  });
}

export async function upsertSpeciality(speciality: Partial<Speciality> & { id?: string }): Promise<Speciality> {
  const isUpdate = Boolean(speciality.id);
  return request<Speciality>(isUpdate ? `/api/specialities/${speciality.id}` : '/api/specialities', {
    method: isUpdate ? 'PUT' : 'POST',
    body: speciality,
  });
}

export async function deleteSpeciality(id: string): Promise<boolean> {
  try {
    await request(`/api/specialities/${id}`, { method: 'DELETE' });
    return true;
  } catch (error) {
    if (error instanceof ApiError && error.code === 'in_use') return false;
    throw error;
  }
}

export async function getSymptoms(): Promise<Symptom[]> {
  return soft<Symptom[]>([], async () => {
    const data = await request<{ items: Symptom[] }>('/api/symptoms');
    return data.items;
  });
}

export async function upsertSymptom(symptom: Partial<Symptom> & { id?: string }): Promise<Symptom> {
  const isUpdate = Boolean(symptom.id);
  return request<Symptom>(isUpdate ? `/api/symptoms/${symptom.id}` : '/api/symptoms', {
    method: isUpdate ? 'PUT' : 'POST',
    body: symptom,
  });
}

export async function deleteSymptom(id: string): Promise<boolean> {
  await request(`/api/symptoms/${id}`, { method: 'DELETE' });
  return true;
}

export async function getLocations(): Promise<LocationNode[]> {
  return soft<LocationNode[]>([], async () => {
    const data = await request<{ items: LocationNode[] }>('/api/meta/locations');
    return data.items;
  });
}

// ---------------------------------------------------------------------------
// Appointments
// ---------------------------------------------------------------------------

export async function getAllAppointments(): Promise<Appointment[]> {
  return soft<Appointment[]>([], async () => {
    const data = await request<{ items: Appointment[] }>('/api/appointments');
    return data.items;
  });
}

export async function setAppointmentStatus(id: string, status: AppointmentStatus): Promise<Appointment | null> {
  return request<Appointment>(`/api/appointments/${id}/status`, {
    method: 'PATCH',
    body: { status },
  }).catch(() => null);
}

/** Admin: choose the serial number shown to the patient for an appointment. */
export async function setAppointmentSerial(id: string, serial: number): Promise<Appointment | null> {
  return request<Appointment>(`/api/appointments/${id}/serial`, {
    method: 'PATCH',
    body: { serial },
  }).catch(() => null);
}

// ---------------------------------------------------------------------------
// Staff
// ---------------------------------------------------------------------------

export async function getStaff(): Promise<DemoStaff[]> {
  return soft<DemoStaff[]>([], async () => {
    const data = await request<{ items: DemoStaff[] }>('/api/staff');
    return data.items;
  });
}

export async function createStaff(input: {
  name: string;
  role: AdminRole;
  phone: string;
  active: boolean;
  username: string;
  password: string;
  permissions?: AdminPermission[];
}): Promise<DemoStaff> {
  return request<DemoStaff>('/api/staff', { method: 'POST', body: input });
}

export async function updateStaff(
  id: string,
  input: {
    name: string;
    role: AdminRole;
    phone: string;
    active: boolean;
    password?: string;
    permissions?: AdminPermission[];
  },
): Promise<DemoStaff> {
  return request<DemoStaff>(`/api/staff/${id}`, { method: 'PUT', body: input });
}

export async function toggleStaffStatus(id: string, active: boolean): Promise<DemoStaff> {
  return request<DemoStaff>(`/api/staff/${id}/status`, { method: 'PATCH', body: { active } });
}

export async function changeStaffRole(id: string, role: AdminRole): Promise<DemoStaff> {
  return request<DemoStaff>(`/api/staff/${id}/role`, { method: 'PATCH', body: { role } });
}

export async function resetStaffPassword(id: string, password: string): Promise<void> {
  await request(`/api/staff/${id}/reset-password`, { method: 'PATCH', body: { password } });
}

export async function deleteStaff(id: string): Promise<void> {
  await request(`/api/staff/${id}`, { method: 'DELETE' });
}

// ---------------------------------------------------------------------------
// Commissions
// ---------------------------------------------------------------------------

export async function getCommissions(): Promise<Record<string, number>> {
  return soft<Record<string, number>>({}, () => request<Record<string, number>>('/api/commissions'));
}

export async function setCommission(doctorId: string, percent: number): Promise<void> {
  await request(`/api/commissions/${doctorId}`, { method: 'PUT', body: { percent } });
}

// ---------------------------------------------------------------------------
// Chats (messaging)
// ---------------------------------------------------------------------------

export async function getChatSessions(): Promise<ChatSession[]> {
  return soft<ChatSession[]>([], async () => {
    const data = await request<{ items: ChatSession[] }>('/api/chats');
    return data.items;
  });
}

export async function getChatMessages(sessionId: string): Promise<ChatMessage[]> {
  return soft<ChatMessage[]>([], async () => {
    const data = await request<{ items: ChatMessage[] }>(`/api/chats/${sessionId}/messages`);
    return data.items;
  });
}

export async function replyToChat(sessionId: string, text: string): Promise<ChatMessage> {
  return request<ChatMessage>(`/api/chats/${sessionId}/reply`, { method: 'POST', body: { text } });
}

export async function markChatRead(id: string): Promise<void> {
  await request(`/api/chats/${id}/read`, { method: 'PATCH' }).catch(() => undefined);
}

export async function closeChat(id: string): Promise<ChatSession | null> {
  return soft<ChatSession | null>(null, () => request<ChatSession>(`/api/chats/${id}/close`, { method: 'PATCH' }));
}

// ---------------------------------------------------------------------------
// CMS
// ---------------------------------------------------------------------------

export async function getCmsContent(): Promise<CmsContent> {
  return soft<CmsContent>({}, () => request<CmsContent>('/api/cms'));
}

export async function updateCmsSection(key: string, values: Record<string, string>): Promise<void> {
  await request(`/api/cms/${key}`, { method: 'PUT', body: { values } });
}

// ---------------------------------------------------------------------------
// Reports & Audit Logs (admin role only)
// ---------------------------------------------------------------------------

export async function getReportSummary(params: { from?: string; to?: string; doctorId?: string } = {}): Promise<ReportSummary> {
  const search = new URLSearchParams();
  if (params.from) search.set('from', params.from);
  if (params.to) search.set('to', params.to);
  if (params.doctorId) search.set('doctorId', params.doctorId);
  const qs = search.toString();
  return request<ReportSummary>(`/api/reports/summary${qs ? `?${qs}` : ''}`);
}

export async function getAuditLogs(action?: string): Promise<AuditLogEntry[]> {
  return soft<AuditLogEntry[]>([], async () => {
    const qs = action ? `?action=${encodeURIComponent(action)}` : '';
    const data = await request<{ items: AuditLogEntry[] }>(`/api/audit-logs${qs}`);
    return data.items;
  });
}
