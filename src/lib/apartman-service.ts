import { INITIAL_DEMO_STORE, type DemoStore } from "./demo-data";
import { computeDuesStatus } from "./format";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "./supabase/client";
import type {
  Apartment,
  ApartmentInput,
  ApartmentWithResidents,
  BulkDuesInput,
  DuesPaymentInput,
  DuesRecord,
  DuesRecordWithApartment,
  Resident,
  ResidentInput,
} from "@/types/database";

const DEMO_STORAGE_KEY = "apartman_aidat_demo_v1";

function readDemoStore(): DemoStore {
  if (typeof window === "undefined") {
    return structuredClone(INITIAL_DEMO_STORE);
  }
  const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
  if (!raw) {
    const initial = structuredClone(INITIAL_DEMO_STORE);
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    return JSON.parse(raw) as DemoStore;
  } catch {
    const initial = structuredClone(INITIAL_DEMO_STORE);
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
}

function writeDemoStore(store: DemoStore): void {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(store));
  }
}

function normalizeApartment(row: Apartment): Apartment {
  return {
    ...row,
    floor: Number(row.floor),
    area_sqm: row.area_sqm !== null ? Number(row.area_sqm) : null,
    share_ratio: Number(row.share_ratio),
    monthly_dues: Number(row.monthly_dues),
  };
}

function normalizeDuesRecord(row: DuesRecord): DuesRecord {
  return {
    ...row,
    period_year: Number(row.period_year),
    period_month: Number(row.period_month),
    amount_due: Number(row.amount_due),
    amount_paid: Number(row.amount_paid),
  };
}

function sortApartments(list: ApartmentWithResidents[]): ApartmentWithResidents[] {
  return [...list].sort((a, b) => {
    const blockCmp = a.block.localeCompare(b.block, "tr");
    if (blockCmp !== 0) return blockCmp;
    if (a.floor !== b.floor) return a.floor - b.floor;
    return a.door_number.localeCompare(b.door_number, "tr", { numeric: true });
  });
}

export interface DashboardPayload {
  mode: "supabase" | "demo";
  apartments: ApartmentWithResidents[];
  duesRecords: DuesRecordWithApartment[];
}

export async function fetchDashboardData(
  periodYear: number,
  periodMonth: number
): Promise<DashboardPayload> {
  const supabase = getSupabaseBrowserClient();

  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    const residentsByApt = new Map<string, Resident[]>();
    for (const res of store.residents) {
      const list = residentsByApt.get(res.apartment_id) ?? [];
      list.push(res);
      residentsByApt.set(res.apartment_id, list);
    }

    const apartments: ApartmentWithResidents[] = sortApartments(
      store.apartments.map((apt) => ({
        ...normalizeApartment(apt),
        residents: residentsByApt.get(apt.id) ?? [],
      }))
    );

    const aptMap = new Map(apartments.map((a) => [a.id, a]));
    const duesRecords: DuesRecordWithApartment[] = store.dues_records
      .filter((d) => d.period_year === periodYear && d.period_month === periodMonth)
      .map((d) => {
        const apt = aptMap.get(d.apartment_id);
        const primaryResident =
          apt?.residents.find((r) => r.is_active && r.is_primary_contact) ??
          apt?.residents.find((r) => r.is_active) ??
          null;
        return {
          ...normalizeDuesRecord(d),
          apartment: apt!,
          primaryResident,
        };
      })
      .filter((d) => Boolean(d.apartment))
      .sort((a, b) => {
        const blockCmp = a.apartment.block.localeCompare(b.apartment.block, "tr");
        if (blockCmp !== 0) return blockCmp;
        return a.apartment.door_number.localeCompare(b.apartment.door_number, "tr", {
          numeric: true,
        });
      });

    return {
      mode: "demo",
      apartments,
      duesRecords,
    };
  }

  const [aptResult, resResult, duesResult] = await Promise.all([
    supabase.from("apartments").select("*").order("block").order("floor").order("door_number"),
    supabase.from("residents").select("*").order("is_active", { ascending: false }).order("full_name"),
    supabase
      .from("dues_records")
      .select("*")
      .eq("period_year", periodYear)
      .eq("period_month", periodMonth),
  ]);

  if (aptResult.error) throw new Error(aptResult.error.message);
  if (resResult.error) throw new Error(resResult.error.message);
  if (duesResult.error) throw new Error(duesResult.error.message);

  const residentsByApt = new Map<string, Resident[]>();
  for (const res of (resResult.data ?? []) as Resident[]) {
    const list = residentsByApt.get(res.apartment_id) ?? [];
    list.push(res);
    residentsByApt.set(res.apartment_id, list);
  }

  const apartments: ApartmentWithResidents[] = sortApartments(
    ((aptResult.data ?? []) as Apartment[]).map((apt) => ({
      ...normalizeApartment(apt),
      residents: residentsByApt.get(apt.id) ?? [],
    }))
  );

  const aptMap = new Map(apartments.map((a) => [a.id, a]));
  const duesRecords: DuesRecordWithApartment[] = ((duesResult.data ?? []) as DuesRecord[])
    .map((d) => {
      const apt = aptMap.get(d.apartment_id);
      const primaryResident =
        apt?.residents.find((r) => r.is_active && r.is_primary_contact) ??
        apt?.residents.find((r) => r.is_active) ??
        null;
      return {
        ...normalizeDuesRecord(d),
        apartment: apt!,
        primaryResident,
      };
    })
    .filter((d) => Boolean(d.apartment))
    .sort((a, b) => {
      const blockCmp = a.apartment.block.localeCompare(b.apartment.block, "tr");
      if (blockCmp !== 0) return blockCmp;
      return a.apartment.door_number.localeCompare(b.apartment.door_number, "tr", {
        numeric: true,
      });
    });

  return {
    mode: "supabase",
    apartments,
    duesRecords,
  };
}

export async function createApartment(input: ApartmentInput): Promise<Apartment> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    const duplicate = store.apartments.some(
      (a) =>
        a.block.toLowerCase() === input.block.trim().toLowerCase() &&
        a.door_number.trim() === input.door_number.trim()
    );
    if (duplicate) {
      throw new Error(`${input.block} Blok Daire ${input.door_number} zaten kayıtlı.`);
    }
    const now = new Date().toISOString();
    const created: Apartment = {
      id: `apt-${crypto.randomUUID()}`,
      ...input,
      block: input.block.trim().toUpperCase(),
      door_number: input.door_number.trim(),
      created_at: now,
      updated_at: now,
    };
    store.apartments.push(created);
    writeDemoStore(store);
    return created;
  }

  const { data, error } = await supabase
    .from("apartments")
    .insert({
      ...input,
      block: input.block.trim().toUpperCase(),
      door_number: input.door_number.trim(),
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return normalizeApartment(data as Apartment);
}

export async function updateApartment(id: string, input: ApartmentInput): Promise<Apartment> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    const idx = store.apartments.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error("Daire bulunamadı.");
    const duplicate = store.apartments.some(
      (a) =>
        a.id !== id &&
        a.block.toLowerCase() === input.block.trim().toLowerCase() &&
        a.door_number.trim() === input.door_number.trim()
    );
    if (duplicate) {
      throw new Error(`${input.block} Blok Daire ${input.door_number} zaten kayıtlı.`);
    }
    const updated: Apartment = {
      ...store.apartments[idx],
      ...input,
      block: input.block.trim().toUpperCase(),
      door_number: input.door_number.trim(),
      updated_at: new Date().toISOString(),
    };
    store.apartments[idx] = updated;
    writeDemoStore(store);
    return updated;
  }

  const { data, error } = await supabase
    .from("apartments")
    .update({
      ...input,
      block: input.block.trim().toUpperCase(),
      door_number: input.door_number.trim(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return normalizeApartment(data as Apartment);
}

export async function deleteApartment(id: string): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    store.apartments = store.apartments.filter((a) => a.id !== id);
    store.residents = store.residents.filter((r) => r.apartment_id !== id);
    store.dues_records = store.dues_records.filter((d) => d.apartment_id !== id);
    writeDemoStore(store);
    return;
  }

  const { error } = await supabase.from("apartments").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function createResident(input: ResidentInput): Promise<Resident> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    const now = new Date().toISOString();

    if (input.is_primary_contact && input.is_active) {
      store.residents = store.residents.map((r) =>
        r.apartment_id === input.apartment_id ? { ...r, is_primary_contact: false } : r
      );
    }

    const created: Resident = {
      id: `res-${crypto.randomUUID()}`,
      ...input,
      full_name: input.full_name.trim(),
      created_at: now,
      updated_at: now,
    };
    store.residents.push(created);

    if (input.is_active) {
      store.apartments = store.apartments.map((a) =>
        a.id === input.apartment_id ? { ...a, is_occupied: true, updated_at: now } : a
      );
    }

    writeDemoStore(store);
    return created;
  }

  if (input.is_primary_contact && input.is_active) {
    await supabase
      .from("residents")
      .update({ is_primary_contact: false })
      .eq("apartment_id", input.apartment_id);
  }

  const { data, error } = await supabase
    .from("residents")
    .insert({
      ...input,
      full_name: input.full_name.trim(),
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  if (input.is_active) {
    await supabase
      .from("apartments")
      .update({ is_occupied: true })
      .eq("id", input.apartment_id);
  }

  return data as Resident;
}

export async function updateResident(id: string, input: ResidentInput): Promise<Resident> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    const idx = store.residents.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error("Sakin kaydı bulunamadı.");
    const now = new Date().toISOString();

    if (input.is_primary_contact && input.is_active) {
      store.residents = store.residents.map((r) =>
        r.apartment_id === input.apartment_id && r.id !== id
          ? { ...r, is_primary_contact: false }
          : r
      );
    }

    const updated: Resident = {
      ...store.residents[idx],
      ...input,
      full_name: input.full_name.trim(),
      updated_at: now,
    };
    store.residents[idx] = updated;
    writeDemoStore(store);
    return updated;
  }

  if (input.is_primary_contact && input.is_active) {
    await supabase
      .from("residents")
      .update({ is_primary_contact: false })
      .eq("apartment_id", input.apartment_id)
      .neq("id", id);
  }

  const { data, error } = await supabase
    .from("residents")
    .update({
      ...input,
      full_name: input.full_name.trim(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Resident;
}

export async function deleteResident(id: string): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    store.residents = store.residents.filter((r) => r.id !== id);
    writeDemoStore(store);
    return;
  }

  const { error } = await supabase.from("residents").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function generateMonthlyDues(
  apartments: Apartment[],
  input: BulkDuesInput
): Promise<number> {
  if (apartments.length === 0) return 0;

  const supabase = getSupabaseBrowserClient();
  const title = input.title.trim() || "Aylık Aidat";

  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    const now = new Date().toISOString();
    let createdCount = 0;

    for (const apt of apartments) {
      const exists = store.dues_records.some(
        (d) =>
          d.apartment_id === apt.id &&
          d.period_year === input.period_year &&
          d.period_month === input.period_month &&
          d.title === title
      );
      if (exists) continue;

      const amountDue =
        input.override_amount !== undefined && input.override_amount !== null
          ? input.override_amount
          : apt.monthly_dues;

      store.dues_records.push({
        id: `due-${crypto.randomUUID()}`,
        apartment_id: apt.id,
        period_year: input.period_year,
        period_month: input.period_month,
        title,
        amount_due: amountDue,
        amount_paid: 0,
        due_date: input.due_date,
        paid_at: null,
        payment_method: null,
        status: computeDuesStatus(amountDue, 0, input.due_date),
        notes: null,
        created_at: now,
        updated_at: now,
      });
      createdCount += 1;
    }

    writeDemoStore(store);
    return createdCount;
  }

  const rows = apartments.map((apt) => {
    const amountDue =
      input.override_amount !== undefined && input.override_amount !== null
        ? input.override_amount
        : apt.monthly_dues;
    return {
      apartment_id: apt.id,
      period_year: input.period_year,
      period_month: input.period_month,
      title,
      amount_due: amountDue,
      amount_paid: 0,
      due_date: input.due_date,
      status: computeDuesStatus(amountDue, 0, input.due_date),
    };
  });

  const { data, error } = await supabase
    .from("dues_records")
    .upsert(rows, {
      onConflict: "apartment_id,period_year,period_month,title",
      ignoreDuplicates: true,
    })
    .select("id");

  if (error) throw new Error(error.message);
  return data?.length ?? 0;
}

export async function recordDuesPayment(
  record: DuesRecord,
  input: DuesPaymentInput
): Promise<DuesRecord> {
  const nextPaid = Math.max(0, input.amount_paid);
  const nextStatus = computeDuesStatus(record.amount_due, nextPaid, record.due_date);
  const paidAt = nextPaid > 0 ? new Date().toISOString() : null;

  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    const idx = store.dues_records.findIndex((d) => d.id === record.id);
    if (idx === -1) throw new Error("Aidat kaydı bulunamadı.");

    const updated: DuesRecord = {
      ...store.dues_records[idx],
      amount_paid: nextPaid,
      payment_method: nextPaid > 0 ? input.payment_method : null,
      paid_at: paidAt,
      status: nextStatus,
      notes: input.notes ?? store.dues_records[idx].notes,
      updated_at: new Date().toISOString(),
    };
    store.dues_records[idx] = updated;
    writeDemoStore(store);
    return updated;
  }

  const { data, error } = await supabase
    .from("dues_records")
    .update({
      amount_paid: nextPaid,
      payment_method: nextPaid > 0 ? input.payment_method : null,
      paid_at: paidAt,
      status: nextStatus,
      notes: input.notes ?? record.notes,
    })
    .eq("id", record.id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return normalizeDuesRecord(data as DuesRecord);
}

export async function deleteDuesRecord(id: string): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    store.dues_records = store.dues_records.filter((d) => d.id !== id);
    writeDemoStore(store);
    return;
  }

  const { error } = await supabase.from("dues_records").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export function resetDemoStore(): void {
  writeDemoStore(structuredClone(INITIAL_DEMO_STORE));
}
