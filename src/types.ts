import { Timestamp } from 'firebase/firestore';

export const OWNER_EMAIL = 'sarang.semut3135@gmail.com';

export type RoleType = 'owner' | 'event_admin' | 'treasurer' | 'timekeeper';

export type ViewType =
  | 'home'
  | 'register'
  | 'userPortal'
  | 'userPortalDashboard'
  | 'adminLogin'
  | 'adminDashboard'
  | 'adminEvents'
  | 'adminCategories'
  | 'adminRaces'
  | 'adminRegs'
  | 'adminPayments'
  | 'adminHeats'
  | 'adminResults'
  | 'adminStandings'
  | 'adminAccounts'
  | 'adminCertificates';

export interface RoleMeta {
  label: string;
  badgeClass: string;
  defaultView: ViewType;
  allowedViews: ViewType[];
}

export const ROLE_CONFIG: Record<RoleType, RoleMeta> = {
  owner: {
    label: 'Pemilik WebApp',
    badgeClass: 'bg-orange-500 text-white shadow-sm',
    defaultView: 'adminDashboard',
    allowedViews: [
      'adminDashboard',
      'adminEvents',
      'adminCategories',
      'adminRaces',
      'adminRegs',
      'adminPayments',
      'adminHeats',
      'adminResults',
      'adminStandings',
      'adminAccounts',
      'adminCertificates',
    ],
  },
  event_admin: {
    label: 'Admin Event',
    badgeClass: 'bg-sky-600 text-white shadow-sm',
    defaultView: 'adminDashboard',
    allowedViews: [
      'adminDashboard',
      'adminCategories',
      'adminRaces',
      'adminRegs',
      'adminPayments',
      'adminHeats',
      'adminResults',
      'adminStandings',
      'adminAccounts',
      'adminCertificates',
    ],
  },
  treasurer: {
    label: 'Bendahara',
    badgeClass: 'bg-emerald-500 text-white shadow-sm',
    defaultView: 'adminPayments',
    allowedViews: ['adminDashboard', 'adminRegs', 'adminPayments'],
  },
  timekeeper: {
    label: 'Juri Waktu',
    badgeClass: 'bg-amber-500 text-white shadow-sm',
    defaultView: 'adminResults',
    allowedViews: ['adminHeats', 'adminResults', 'adminStandings'],
  },
};

export interface SwimEvent {
  id: string;
  name: string;
  desc?: string;
  date: string;
  location: string;
  baseFee: number;
  useRacePrice?: boolean;
  bundleEnabled?: boolean;
  bundleMinRaces?: number;
  bundlePrice?: number;
  bundleExtraPrice?: number;
  bundleWaiveBase?: boolean;
  lanes: number;
  status: 'Draft' | 'Buka' | 'Ditutup' | 'Selesai';
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  waGroupLink?: string;
  bannerUrl?: string;
  createdAt?: Timestamp | number | null;
}

export interface EventTemplate {
  id: string;
  event_id: string;
  type: 'juara_umum' | 'juara_seri' | 'peserta';
  imageUrl: string;
  updatedAt?: Timestamp | number | null;
}

export interface AgeCategory {
  id: string;
  event_id: string;
  name: string;
  minAge: number;
  maxAge: number;
}

export interface RaceNumber {
  id: string;
  event_id: string;
  order: number;
  name: string;
  distance: number;
  stroke: string;
  catId: string;
  gender: 'Putra' | 'Putri' | 'Mix';
  system: 'Timed Finals' | 'Prelims & Finals';
  price: number;
  quota: number;
  isRelay?: boolean;
  status: 'Aktif' | 'Nonaktif';
}

export interface Athlete {
  id: string;
  event_id: string;
  nama: string;
  gender: 'Putra' | 'Putri';
  tgl_lahir: string;
  klub: string;
  createdAt?: Timestamp | number | null;
}

export interface AthletePrivateContact {
  event_id: string;
  tempat_lahir: string;
  pelatih: string;
  ortu: string;
  whatsapp: string;
  email?: string;
}

export interface Registration {
  id: string;
  nomor_registrasi: string;
  atlet_id: string;
  event_id: string;
  total_tagihan: number;
  status_bayar: 'Belum Bayar' | 'Verifikasi' | 'Lunas' | 'Ditolak';
  bukti_bayar_url?: string | null;
  createdAt?: Timestamp | number | null;
  verifiedAt?: Timestamp | number | null;
}

export interface RegItem {
  id: string;
  event_id: string;
  regId: string;
  raceNumberId: string;
  seedTime: string;
  relayMembers: string[];
}

export interface Heat {
  id: string;
  event_id: string;
  race_id: string;
  round: 'Penyisihan' | 'Final';
  heat_no: number | 'FINAL';
  createdAt?: Timestamp | number | null;
}

export interface HeatLane {
  id: string;
  event_id: string;
  heat_id: string;
  race_id: string;
  nomor_lintasan: number;
  atlet_id: string | null;
  seed_time: string;
  relay_members: string[];
  waktu: string;
  status_hasil: 'Finish' | 'DNS' | 'DNF' | 'DSQ';
}

export interface StaffAccount {
  id: string;
  name: string;
  email: string;
  username: string;
  authType?: 'google' | 'password';
  role: 'event_admin' | 'treasurer' | 'timekeeper';
  event_id: string;
  createdBy: string;
  createdAt?: Timestamp | number | null;
}

export interface ToastState {
  visible: boolean;
  msg: string;
  type: 'info' | 'success' | 'error';
}

export interface AdminSession {
  role: RoleType;
  name: string;
  email: string;
  eventId: string;
}
