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

export interface AdminUser {
  username: string;
  role: AdminRole;
}

export interface DemoStaff {
  id: string;
  name: string;
  role: AdminRole;
  phone: string;
  active: boolean;
  username?: string;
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
