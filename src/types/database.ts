export type ResidentRole = "malik" | "kiraci";

export type AppUserRole = "yonetici" | "sakin";

export type DuesStatus = "bekliyor" | "kismi" | "odendi" | "gecikti";

export type PaymentMethod = "nakit" | "havale_eft" | "kredi_karti" | "otomatik";

export type CashTransactionType = "gider" | "ek_gelir";

export type CashCategory =
  | "elektrik_su"
  | "temizlik"
  | "asansor"
  | "tamirat_tadilat"
  | "yakit"
  | "yonetim_diger"
  | "ek_gelir";

export interface Apartment {
  id: string;
  block: string;
  floor: number;
  door_number: string;
  apartment_type: string;
  area_sqm: number | null;
  share_ratio: number;
  monthly_dues: number;
  is_occupied: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Resident {
  id: string;
  apartment_id: string;
  full_name: string;
  role: ResidentRole;
  phone: string | null;
  email: string | null;
  identity_no: string | null;
  move_in_date: string | null;
  move_out_date: string | null;
  is_active: boolean;
  is_primary_contact: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DuesRecord {
  id: string;
  apartment_id: string;
  period_year: number;
  period_month: number;
  title: string;
  amount_due: number;
  amount_paid: number;
  due_date: string;
  paid_at: string | null;
  payment_method: PaymentMethod | null;
  status: DuesStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface BuildingSettings {
  id: number;
  building_name: string;
  city: string;
  district: string;
  opening_balance: number;
  updated_at: string;
}

export interface UserProfile {
  user_id: string;
  email: string;
  full_name: string | null;
  role: AppUserRole;
  apartment_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CashTransaction {
  id: string;
  tx_type: CashTransactionType;
  category: CashCategory;
  title: string;
  vendor_name: string | null;
  amount: number;
  tx_date: string;
  period_year: number;
  period_month: number;
  payment_method: PaymentMethod | null;
  invoice_path: string | null;
  invoice_name: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApartmentWithResidents extends Apartment {
  residents: Resident[];
}

export interface DuesRecordWithApartment extends DuesRecord {
  apartment: Apartment;
  primaryResident?: Resident | null;
}

export interface ApartmentInput {
  block: string;
  floor: number;
  door_number: string;
  apartment_type: string;
  area_sqm: number | null;
  share_ratio: number;
  monthly_dues: number;
  is_occupied: boolean;
  notes: string | null;
}

export interface ResidentInput {
  apartment_id: string;
  full_name: string;
  role: ResidentRole;
  phone: string | null;
  email: string | null;
  identity_no: string | null;
  move_in_date: string | null;
  move_out_date: string | null;
  is_active: boolean;
  is_primary_contact: boolean;
  notes: string | null;
}

export interface DuesPaymentInput {
  amount_paid: number;
  payment_method: PaymentMethod;
  notes?: string | null;
}

export interface BulkDuesInput {
  period_year: number;
  period_month: number;
  title: string;
  due_date: string;
  override_amount?: number | null;
}

export interface CashTransactionInput {
  tx_type: CashTransactionType;
  category: CashCategory;
  title: string;
  vendor_name: string | null;
  amount: number;
  tx_date: string;
  payment_method: PaymentMethod | null;
  notes: string | null;
  invoice_file?: File | null;
}

export interface BuildingSettingsInput {
  building_name: string;
  city: string;
  district: string;
  opening_balance: number;
}
