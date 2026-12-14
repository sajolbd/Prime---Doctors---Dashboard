export type WeekDay = 'sat' | 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri';

export type ConsultMode = 'physical' | 'online' | 'both';

export interface Speciality {
  id: string;
  name_en: string;
  name_bn: string;
  description_en: string;
  description_bn: string;
  icon: string;
}

export interface Symptom {
  id: string;
  keywords_en: string[];
  keywords_bn: string[];
  specialityId: string;
  emergency?: boolean;
  popular?: boolean;
}

export interface ScheduleRow {
  day: WeekDay;
  start: string; // "17:00"
  end: string; // "21:00"
  capacity?: number;
}

export interface Doctor {
  id: string;
  name_en: string;
  name_bn: string;
  photo?: string;
  bmdcNo: string;
  degrees: string[];
  specialityId: string;
  fee: number;
  mode: ConsultMode;
  division: string;
  district: string;
  area: string;
  schedule: ScheduleRow[];
  experienceYears: number;
  gender: 'male' | 'female';
  languages: string[];
  bio_en: string;
  bio_bn: string;
}

export interface PagedDoctors {
  items: Doctor[];
  total: number;
  page: number;
  totalPages: number;
}

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface Appointment {
  id: string;
  doctorId: string;
  date: string; // YYYY-MM-DD
  slot: string; // "17:00-21:00"
  serial: number;
  patientName: string;
  phone: string;
  age?: number;
  gender?: 'male' | 'female' | 'other';
  problem: string;
  mode: 'physical' | 'online';
  status: AppointmentStatus;
  createdAt: string;
}

export type AdminRole = 'admin' | 'staff';

export type AdminPermission =
  | 'appointments'
  | 'doctors'
  | 'specialities'
  | 'symptoms'
  | 'messages'
  | 'cms'
  | 'reports'
  | 'commissions'
  | 'admins'
  | 'audit_logs';

export const STAFF_PERMISSION_META: { key: AdminPermission; label: string; description: string }[] = [
  { key: 'appointments', label: 'Appointments', description: 'View, confirm, cancel & assign serials' },
  { key: 'doctors', label: 'Doctors', description: 'Add, edit & remove doctors' },
  { key: 'specialities', label: 'Specialities', description: 'Manage medical specialities' },
  { key: 'symptoms', label: 'Symptoms', description: 'Manage counselling symptom keywords' },
  { key: 'messages', label: 'Messages', description: 'Reply to patient counselling chats' },
  { key: 'cms', label: 'CMS', description: 'Edit site hero, banner & contact info' },
];

export interface AdminUser {
  id?: string;
  name?: string;
  username: string;
  role: AdminRole;
  phone?: string;
  permissions?: AdminPermission[];
  lastLoginAt?: string;
}

export interface AuditLogEntry {
  id: string;
  actorUsername: string;
  actorRole: AdminRole;
  action: string;
  target?: string;
  details?: string;
  createdAt: string;
}

export interface DoctorIncomeRow {
  doctorId: string;
  doctorName: string;
  specialityName: string;
  fee: number;
  commissionPercent: number;
  totalAppointments: number;
  billableAppointments: number;
  grossFees: number;
  platformIncome: number;
}

export interface ReportSummary {
  totals: {
    totalAppointments: number;
    pendingCount: number;
    confirmedCount: number;
    completedCount: number;
    cancelledCount: number;
    grossFees: number;
    platformIncome: number;
  };
  byDoctor: DoctorIncomeRow[];
}

export interface DemoStaff {
  id: string;
  name: string;
  role: AdminRole;
  phone: string;
  active: boolean;
  username?: string;
  permissions?: AdminPermission[];
  lastLoginAt?: string;
  createdAt?: string;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  from: 'patient' | 'agent';
  text: string;
  at: string;
}

export interface ChatSession {
  id: string;
  patientName: string;
  phone: string;
  status: 'open' | 'closed';
  specialityId?: string;
  contextProblem: string;
  createdAt: string;
  lastMessageAt: string;
  agentUnread: number;
}

export type CmsContent = Record<string, Record<string, string>>;

/** Division > district > area tree derived from doctor chambers. */
export interface LocationNode {
  division: string;
  districts: { district: string; areas: string[] }[];
}
