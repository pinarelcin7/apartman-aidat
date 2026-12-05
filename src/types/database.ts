export type ResidentRole = "malik" | "kiraci";

export type DuesStatus = "bekliyor" | "kismi" | "odendi" | "gecikti";

export type PaymentMethod = "nakit" | "havale_eft" | "kredi_karti" | "otomatik";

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
