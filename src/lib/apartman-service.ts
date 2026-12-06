import { INITIAL_DEMO_STORE, type DemoStore } from "./demo-data";
import { computeDuesStatus } from "./format";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "./supabase/client";
import type {
  Apartment,
  ApartmentInput,
  ApartmentWithResidents,
  AppUserRole,
  BuildingSettings,
  BuildingSettingsInput,
  BulkDuesInput,
  CashTransaction,
  CashTransactionInput,
  DuesPaymentInput,
  DuesRecord,
  DuesRecordWithApartment,
  RegionalBenchmark,
  RenovationProject,
  RenovationProjectInput,
  RenovationProjectWithDetails,
  RenovationQuote,
  RenovationQuoteInput,
  RenovationQuoteWithVotes,
  RenovationVote,
  Resident,
  ResidentInput,
  UserProfile,
} from "@/types/database";

const DEMO_STORAGE_KEY = "apartman_aidat_demo_v2";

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
    const parsed = JSON.parse(raw) as Partial<DemoStore>;
    return {
      ...structuredClone(INITIAL_DEMO_STORE),
      ...parsed,
    };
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

function normalizeCashTransaction(row: CashTransaction): CashTransaction {
  return {
    ...row,
    amount: Number(row.amount),
    period_year: Number(row.period_year),
    period_month: Number(row.period_month),
  };
}

function normalizeBuildingSettings(row: BuildingSettings): BuildingSettings {
  return {
    ...row,
    opening_balance: Number(row.opening_balance),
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

export interface TreasurySummary {
  openingBalance: number;
  cumulativeBalance: number;
  periodDuesIncome: number;
  periodExtraIncome: number;
  periodTotalIncome: number;
  periodTotalExpense: number;
  periodNet: number;
}

export interface DashboardPayload {
  mode: "supabase" | "demo";
  currentUserRole: AppUserRole;
  currentProfile: UserProfile | null;
  profiles: UserProfile[];
  buildingSettings: BuildingSettings;
  apartments: ApartmentWithResidents[];
  duesRecords: DuesRecordWithApartment[];
  cashTransactions: CashTransaction[];
  treasury: TreasurySummary;
  renovationProjects: RenovationProjectWithDetails[];
  regionalBenchmarks: RegionalBenchmark[];
  phase1SchemaMissing: boolean;
  privacySchemaMissing: boolean;
  phase2SchemaMissing: boolean;
}

function buildRenovationProjects(
  projects: RenovationProject[],
  quotes: RenovationQuote[],
  votes: RenovationVote[],
  currentUserId: string | null
): RenovationProjectWithDetails[] {
  const quotesByProject = new Map<string, RenovationQuote[]>();
  for (const q of quotes) {
    const normalized: RenovationQuote = {
      ...q,
      amount: Number(q.amount),
      duration_days: q.duration_days !== null ? Number(q.duration_days) : null,
      warranty_months: q.warranty_months !== null ? Number(q.warranty_months) : null,
    };
    const list = quotesByProject.get(q.project_id) ?? [];
    list.push(normalized);
    quotesByProject.set(q.project_id, list);
  }

  return projects.map((proj) => {
    const projVotes = votes.filter((v) => v.project_id === proj.id);
    const userVote = currentUserId
      ? projVotes.find((v) => v.user_id === currentUserId)
      : undefined;

    const projQuotes: RenovationQuoteWithVotes[] = (quotesByProject.get(proj.id) ?? [])
      .map((q) => ({
        ...q,
        voteCount: projVotes.filter((v) => v.quote_id === q.id).length,
        isUserVote: userVote?.quote_id === q.id,
      }))
      .sort((a, b) => b.voteCount - a.voteCount || a.amount - b.amount);

    return {
      ...proj,
      final_cost: proj.final_cost !== null ? Number(proj.final_cost) : null,
      quotes: projQuotes,
      totalVotes: projVotes.length,
      userVotedQuoteId: userVote?.quote_id ?? null,
    };
  });
}

function normalizeBenchmark(row: RegionalBenchmark): RegionalBenchmark {
  return {
    ...row,
    apartment_count: Number(row.apartment_count),
    total_cost: Number(row.total_cost),
    completed_year: Number(row.completed_year),
  };
}

function computeTreasury(
  openingBalance: number,
  allDues: DuesRecord[],
  allCash: CashTransaction[],
  periodYear: number,
  periodMonth: number,
  overrideDuesTotals?: { totalDuesPaidAll: number; periodDuesIncome: number }
): TreasurySummary {
  const totalDuesPaidAll =
    overrideDuesTotals?.totalDuesPaidAll ??
    allDues.reduce((sum, d) => sum + Number(d.amount_paid), 0);
  const totalExtraAll = allCash
    .filter((t) => t.tx_type === "ek_gelir")
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const totalExpenseAll = allCash
    .filter((t) => t.tx_type === "gider")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const periodDuesIncome =
    overrideDuesTotals?.periodDuesIncome ??
    allDues
      .filter((d) => d.period_year === periodYear && d.period_month === periodMonth)
      .reduce((sum, d) => sum + Number(d.amount_paid), 0);

  const periodExtraIncome = allCash
    .filter(
      (t) =>
        t.period_year === periodYear &&
        t.period_month === periodMonth &&
        t.tx_type === "ek_gelir"
    )
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const periodTotalExpense = allCash
    .filter(
      (t) =>
        t.period_year === periodYear &&
        t.period_month === periodMonth &&
        t.tx_type === "gider"
    )
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const periodTotalIncome = periodDuesIncome + periodExtraIncome;

  return {
    openingBalance,
    cumulativeBalance: openingBalance + totalDuesPaidAll + totalExtraAll - totalExpenseAll,
    periodDuesIncome,
    periodExtraIncome,
    periodTotalIncome,
    periodTotalExpense,
    periodNet: periodTotalIncome - periodTotalExpense,
  };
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
    const allDues = store.dues_records.map(normalizeDuesRecord);
    const duesRecords: DuesRecordWithApartment[] = allDues
      .filter((d) => d.period_year === periodYear && d.period_month === periodMonth)
      .map((d) => {
        const apt = aptMap.get(d.apartment_id);
        const primaryResident =
          apt?.residents.find((r) => r.is_active && r.is_primary_contact) ??
          apt?.residents.find((r) => r.is_active) ??
          null;
        return {
          ...d,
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

    const allCash = store.cash_transactions.map(normalizeCashTransaction);
    const cashTransactions = allCash
      .filter((t) => t.period_year === periodYear && t.period_month === periodMonth)
      .sort((a, b) => b.tx_date.localeCompare(a.tx_date));

    const settings = normalizeBuildingSettings(store.building_settings);
    const currentProfile =
      store.user_profiles.find((p) => p.role === store.demo_active_role) ??
      store.user_profiles[0] ??
      null;

    const treasury = computeTreasury(
      settings.opening_balance,
      allDues,
      allCash,
      periodYear,
      periodMonth
    );

    const isResidentMode = store.demo_active_role === "sakin";
    const visibleApartments = isResidentMode
      ? apartments.filter((a) => a.id === currentProfile?.apartment_id)
      : apartments;
    const visibleDuesRecords = isResidentMode
      ? duesRecords.filter((d) => d.apartment_id === currentProfile?.apartment_id)
      : duesRecords;

    const renovationProjects = buildRenovationProjects(
      store.renovation_projects,
      store.renovation_quotes,
      store.renovation_votes,
      currentProfile?.user_id ?? null
    );
    const regionalBenchmarks = store.regional_benchmarks.map(normalizeBenchmark);

    return {
      mode: "demo",
      currentUserRole: store.demo_active_role,
      currentProfile,
      profiles: store.user_profiles,
      buildingSettings: settings,
      apartments: visibleApartments,
      duesRecords: visibleDuesRecords,
      cashTransactions,
      treasury,
      renovationProjects,
      regionalBenchmarks,
      phase1SchemaMissing: false,
      privacySchemaMissing: false,
      phase2SchemaMissing: false,
    };
  }

  const [aptResult, resResult, duesResult] = await Promise.all([
    supabase.from("apartments").select("*").order("block").order("floor").order("door_number"),
    supabase.from("residents").select("*").order("is_active", { ascending: false }).order("full_name"),
    supabase.from("dues_records").select("*"),
  ]);

  if (aptResult.error) throw new Error(aptResult.error.message);
  if (resResult.error) throw new Error(resResult.error.message);
  if (duesResult.error) throw new Error(duesResult.error.message);

  // Faz 1 ve Gizlilik (004) tabloları/fonksiyonları henüz SQL Editor'de çalıştırılmadıysa uygulamanın çökmesini önle
  let phase1SchemaMissing = false;
  let privacySchemaMissing = false;
  let phase2SchemaMissing = false;
  let currentProfile: UserProfile | null = null;
  let profiles: UserProfile[] = [];
  let buildingSettings: BuildingSettings = {
    id: 1,
    building_name: "Apartmanım",
    city: "İstanbul",
    district: "Kadıköy",
    opening_balance: 0,
    updated_at: new Date().toISOString(),
  };
  let allCash: CashTransaction[] = [];
  let overrideDuesTotals: { totalDuesPaidAll: number; periodDuesIncome: number } | undefined;
  let renovationProjects: RenovationProjectWithDetails[] = [];
  let regionalBenchmarks: RegionalBenchmark[] = [];

  const profileRpc = await supabase.rpc("ensure_my_profile");
  if (profileRpc.error) {
    phase1SchemaMissing = true;
  } else {
    currentProfile = profileRpc.data as UserProfile;

    const [
      settingsRes,
      cashRes,
      profilesRes,
      treasuryRpc,
      renoProjRes,
      renoQuotesRes,
      renoVotesRes,
      benchmarksRes,
    ] = await Promise.all([
      supabase.from("building_settings").select("*").eq("id", 1).maybeSingle(),
      supabase.from("cash_transactions").select("*").order("tx_date", { ascending: false }),
      supabase.from("user_profiles").select("*").order("created_at", { ascending: true }),
      supabase.rpc("get_building_treasury_totals", {
        p_year: periodYear,
        p_month: periodMonth,
      }),
      supabase
        .from("renovation_projects")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("renovation_quotes").select("*").order("amount", { ascending: true }),
      supabase.from("renovation_votes").select("*"),
      supabase
        .from("regional_renovation_benchmarks")
        .select("*")
        .order("completed_year", { ascending: false }),
    ]);

    if (settingsRes.data) {
      buildingSettings = normalizeBuildingSettings(settingsRes.data as BuildingSettings);
    }
    if (cashRes.data) {
      allCash = (cashRes.data as CashTransaction[]).map(normalizeCashTransaction);
    }
    if (profilesRes.data) {
      profiles = profilesRes.data as UserProfile[];
    }
    if (treasuryRpc.error) {
      privacySchemaMissing = true;
    } else if (Array.isArray(treasuryRpc.data) && treasuryRpc.data[0]) {
      overrideDuesTotals = {
        totalDuesPaidAll: Number(treasuryRpc.data[0].total_dues_collected_all) || 0,
        periodDuesIncome: Number(treasuryRpc.data[0].period_dues_collected) || 0,
      };
    }

    if (renoProjRes.error || renoQuotesRes.error || renoVotesRes.error || benchmarksRes.error) {
      phase2SchemaMissing = true;
    } else {
      renovationProjects = buildRenovationProjects(
        (renoProjRes.data ?? []) as RenovationProject[],
        (renoQuotesRes.data ?? []) as RenovationQuote[],
        (renoVotesRes.data ?? []) as RenovationVote[],
        currentProfile?.user_id ?? null
      );
      regionalBenchmarks = ((benchmarksRes.data ?? []) as RegionalBenchmark[]).map(
        normalizeBenchmark
      );
    }
  }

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
  const allDues = ((duesResult.data ?? []) as DuesRecord[]).map(normalizeDuesRecord);

  const duesRecords: DuesRecordWithApartment[] = allDues
    .filter((d) => d.period_year === periodYear && d.period_month === periodMonth)
    .map((d) => {
      const apt = aptMap.get(d.apartment_id);
      const primaryResident =
        apt?.residents.find((r) => r.is_active && r.is_primary_contact) ??
        apt?.residents.find((r) => r.is_active) ??
        null;
      return {
        ...d,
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

  const cashTransactions = allCash.filter(
    (t) => t.period_year === periodYear && t.period_month === periodMonth
  );

  return {
    mode: "supabase",
    currentUserRole: currentProfile?.role ?? "yonetici",
    currentProfile,
    profiles,
    buildingSettings,
    apartments,
    duesRecords,
    cashTransactions,
    treasury: computeTreasury(
      buildingSettings.opening_balance,
      allDues,
      allCash,
      periodYear,
      periodMonth,
      overrideDuesTotals
    ),
    renovationProjects,
    regionalBenchmarks,
    phase1SchemaMissing,
    privacySchemaMissing,
    phase2SchemaMissing,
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

function sanitizeFileName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "_")
    .replace(/_+/g, "_");
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Dosya okunamadı."));
    reader.readAsDataURL(file);
  });
}

export async function createCashTransaction(
  input: CashTransactionInput
): Promise<CashTransaction> {
  const [yearStr, monthStr] = input.tx_date.split("-");
  const periodYear = Number(yearStr) || new Date().getFullYear();
  const periodMonth = Number(monthStr) || new Date().getMonth() + 1;

  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    const now = new Date().toISOString();
    let invoicePath: string | null = null;
    let invoiceName: string | null = null;

    if (input.invoice_file) {
      invoiceName = input.invoice_file.name;
      invoicePath = await fileToDataUrl(input.invoice_file);
    }

    const created: CashTransaction = {
      id: `tx-${crypto.randomUUID()}`,
      tx_type: input.tx_type,
      category: input.category,
      title: input.title.trim(),
      vendor_name: input.vendor_name?.trim() || null,
      amount: input.amount,
      tx_date: input.tx_date,
      period_year: periodYear,
      period_month: periodMonth,
      payment_method: input.payment_method,
      invoice_path: invoicePath,
      invoice_name: invoiceName,
      notes: input.notes?.trim() || null,
      created_by: "demo-admin-1",
      created_at: now,
      updated_at: now,
    };
    store.cash_transactions.push(created);
    writeDemoStore(store);
    return created;
  }

  let invoicePath: string | null = null;
  let invoiceName: string | null = null;

  if (input.invoice_file) {
    invoiceName = input.invoice_file.name;
    const safeName = sanitizeFileName(input.invoice_file.name);
    const objectPath = `${periodYear}/${String(periodMonth).padStart(2, "0")}/${crypto.randomUUID()}-${safeName}`;
    const { error: uploadError } = await supabase.storage
      .from("invoices")
      .upload(objectPath, input.invoice_file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Fatura yüklenemedi: ${uploadError.message}`);
    }
    invoicePath = objectPath;
  }

  const { data: authData } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("cash_transactions")
    .insert({
      tx_type: input.tx_type,
      category: input.category,
      title: input.title.trim(),
      vendor_name: input.vendor_name?.trim() || null,
      amount: input.amount,
      tx_date: input.tx_date,
      period_year: periodYear,
      period_month: periodMonth,
      payment_method: input.payment_method,
      invoice_path: invoicePath,
      invoice_name: invoiceName,
      notes: input.notes?.trim() || null,
      created_by: authData.user?.id ?? null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return normalizeCashTransaction(data as CashTransaction);
}

export async function deleteCashTransaction(tx: CashTransaction): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    store.cash_transactions = store.cash_transactions.filter((t) => t.id !== tx.id);
    writeDemoStore(store);
    return;
  }

  if (tx.invoice_path) {
    await supabase.storage.from("invoices").remove([tx.invoice_path]);
  }

  const { error } = await supabase.from("cash_transactions").delete().eq("id", tx.id);
  if (error) throw new Error(error.message);
}

export async function getInvoiceAccessUrl(tx: CashTransaction): Promise<string | null> {
  if (!tx.invoice_path) return null;

  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    return tx.invoice_path;
  }

  const { data, error } = await supabase.storage
    .from("invoices")
    .createSignedUrl(tx.invoice_path, 300);

  if (error) throw new Error(`Fatura linki alınamadı: ${error.message}`);
  return data.signedUrl;
}

export async function updateBuildingSettings(
  input: BuildingSettingsInput
): Promise<BuildingSettings> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    const updated: BuildingSettings = {
      id: 1,
      building_name: input.building_name.trim(),
      city: input.city.trim(),
      district: input.district.trim(),
      opening_balance: input.opening_balance,
      updated_at: new Date().toISOString(),
    };
    store.building_settings = updated;
    writeDemoStore(store);
    return updated;
  }

  const { data, error } = await supabase
    .from("building_settings")
    .upsert({
      id: 1,
      building_name: input.building_name.trim(),
      city: input.city.trim(),
      district: input.district.trim(),
      opening_balance: input.opening_balance,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return normalizeBuildingSettings(data as BuildingSettings);
}

export async function updateUserProfileRole(
  userId: string,
  role: AppUserRole,
  apartmentId: string | null,
  fullName: string | null
): Promise<UserProfile> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    const idx = store.user_profiles.findIndex((p) => p.user_id === userId);
    if (idx === -1) throw new Error("Kullanıcı bulunamadı.");
    const updated: UserProfile = {
      ...store.user_profiles[idx],
      role,
      apartment_id: apartmentId,
      full_name: fullName?.trim() || null,
      updated_at: new Date().toISOString(),
    };
    store.user_profiles[idx] = updated;
    writeDemoStore(store);
    return updated;
  }

  const { data, error } = await supabase
    .from("user_profiles")
    .update({
      role,
      apartment_id: apartmentId,
      full_name: fullName?.trim() || null,
    })
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as UserProfile;
}

export function setDemoActiveRole(role: AppUserRole): void {
  const store = readDemoStore();
  store.demo_active_role = role;
  writeDemoStore(store);
}

export async function createRenovationProject(
  input: RenovationProjectInput
): Promise<RenovationProject> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    const now = new Date().toISOString();
    const created: RenovationProject = {
      id: `reno-${crypto.randomUUID()}`,
      title: input.title.trim(),
      category: input.category,
      description: input.description?.trim() || null,
      status: "oylamada",
      voting_deadline: input.voting_deadline || null,
      selected_quote_id: null,
      final_cost: null,
      shared_to_benchmark: false,
      created_by: "demo-admin-1",
      created_at: now,
      updated_at: now,
    };
    store.renovation_projects.unshift(created);
    writeDemoStore(store);
    return created;
  }

  const { data: authData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("renovation_projects")
    .insert({
      title: input.title.trim(),
      category: input.category,
      description: input.description?.trim() || null,
      status: "oylamada",
      voting_deadline: input.voting_deadline || null,
      created_by: authData.user?.id ?? null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as RenovationProject;
}

export async function deleteRenovationProject(projectId: string): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    store.renovation_projects = store.renovation_projects.filter((p) => p.id !== projectId);
    store.renovation_quotes = store.renovation_quotes.filter((q) => q.project_id !== projectId);
    store.renovation_votes = store.renovation_votes.filter((v) => v.project_id !== projectId);
    writeDemoStore(store);
    return;
  }

  const { error } = await supabase.from("renovation_projects").delete().eq("id", projectId);
  if (error) throw new Error(error.message);
}

export async function createRenovationQuote(
  input: RenovationQuoteInput
): Promise<RenovationQuote> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    const now = new Date().toISOString();
    let attachmentPath: string | null = null;
    let attachmentName: string | null = null;
    if (input.attachment_file) {
      attachmentName = input.attachment_file.name;
      attachmentPath = await fileToDataUrl(input.attachment_file);
    }

    const created: RenovationQuote = {
      id: `quote-${crypto.randomUUID()}`,
      project_id: input.project_id,
      vendor_name: input.vendor_name.trim(),
      vendor_phone: input.vendor_phone?.trim() || null,
      amount: input.amount,
      duration_days: input.duration_days,
      warranty_months: input.warranty_months,
      scope_summary: input.scope_summary?.trim() || null,
      attachment_path: attachmentPath,
      attachment_name: attachmentName,
      created_at: now,
      updated_at: now,
    };
    store.renovation_quotes.push(created);
    writeDemoStore(store);
    return created;
  }

  let attachmentPath: string | null = null;
  let attachmentName: string | null = null;

  if (input.attachment_file) {
    attachmentName = input.attachment_file.name;
    const safeName = sanitizeFileName(input.attachment_file.name);
    const objectPath = `quotes/${input.project_id}/${crypto.randomUUID()}-${safeName}`;
    const { error: uploadError } = await supabase.storage
      .from("invoices")
      .upload(objectPath, input.attachment_file, {
        cacheControl: "3600",
        upsert: false,
      });
    if (uploadError) throw new Error(`Teklif belgesi yüklenemedi: ${uploadError.message}`);
    attachmentPath = objectPath;
  }

  const { data, error } = await supabase
    .from("renovation_quotes")
    .insert({
      project_id: input.project_id,
      vendor_name: input.vendor_name.trim(),
      vendor_phone: input.vendor_phone?.trim() || null,
      amount: input.amount,
      duration_days: input.duration_days,
      warranty_months: input.warranty_months,
      scope_summary: input.scope_summary?.trim() || null,
      attachment_path: attachmentPath,
      attachment_name: attachmentName,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as RenovationQuote;
}

export async function deleteRenovationQuote(quote: RenovationQuote): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    store.renovation_quotes = store.renovation_quotes.filter((q) => q.id !== quote.id);
    store.renovation_votes = store.renovation_votes.filter((v) => v.quote_id !== quote.id);
    writeDemoStore(store);
    return;
  }

  if (quote.attachment_path) {
    await supabase.storage.from("invoices").remove([quote.attachment_path]);
  }
  const { error } = await supabase.from("renovation_quotes").delete().eq("id", quote.id);
  if (error) throw new Error(error.message);
}

export async function getQuoteAttachmentUrl(quote: RenovationQuote): Promise<string | null> {
  if (!quote.attachment_path) return null;
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    return quote.attachment_path;
  }
  const { data, error } = await supabase.storage
    .from("invoices")
    .createSignedUrl(quote.attachment_path, 300);
  if (error) throw new Error(`Teklif belgesi açılamadı: ${error.message}`);
  return data.signedUrl;
}

export async function castRenovationVote(projectId: string, quoteId: string): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    const activeProfile =
      store.user_profiles.find((p) => p.role === store.demo_active_role) ??
      store.user_profiles[0];
    const uid = activeProfile?.user_id ?? "demo-user";
    const now = new Date().toISOString();
    const existingIdx = store.renovation_votes.findIndex(
      (v) => v.project_id === projectId && v.user_id === uid
    );
    if (existingIdx !== -1) {
      store.renovation_votes[existingIdx] = {
        ...store.renovation_votes[existingIdx],
        quote_id: quoteId,
        updated_at: now,
      };
    } else {
      store.renovation_votes.push({
        id: `vote-${crypto.randomUUID()}`,
        project_id: projectId,
        quote_id: quoteId,
        user_id: uid,
        created_at: now,
        updated_at: now,
      });
    }
    writeDemoStore(store);
    return;
  }

  const { data: authData } = await supabase.auth.getUser();
  const uid = authData.user?.id;
  if (!uid) throw new Error("Oy vermek için giriş yapmalısınız.");

  const { error } = await supabase.from("renovation_votes").upsert(
    {
      project_id: projectId,
      quote_id: quoteId,
      user_id: uid,
    },
    { onConflict: "project_id,user_id" }
  );

  if (error) throw new Error(error.message);
}

export async function selectWinningQuote(projectId: string, quoteId: string): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    store.renovation_projects = store.renovation_projects.map((p) =>
      p.id === projectId
        ? { ...p, status: "onaylandi", selected_quote_id: quoteId, updated_at: new Date().toISOString() }
        : p
    );
    writeDemoStore(store);
    return;
  }

  const { error } = await supabase
    .from("renovation_projects")
    .update({ status: "onaylandi", selected_quote_id: quoteId })
    .eq("id", projectId);

  if (error) throw new Error(error.message);
}

export async function completeRenovationProject(
  project: RenovationProject,
  finalCost: number,
  shareAnonymously: boolean,
  settings: BuildingSettings,
  apartmentCount: number
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  const safeAptCount = Math.max(1, apartmentCount);

  if (!supabase || !isSupabaseConfigured()) {
    const store = readDemoStore();
    const now = new Date().toISOString();
    store.renovation_projects = store.renovation_projects.map((p) =>
      p.id === project.id
        ? {
            ...p,
            status: "tamamlandi",
            final_cost: finalCost,
            shared_to_benchmark: shareAnonymously || p.shared_to_benchmark,
            updated_at: now,
          }
        : p
    );

    if (shareAnonymously && !project.shared_to_benchmark) {
      store.regional_benchmarks.unshift({
        id: `bench-${crypto.randomUUID()}`,
        city: settings.city,
        district: settings.district,
        category: project.category,
        work_title: project.title,
        apartment_count: safeAptCount,
        total_cost: finalCost,
        completed_year: new Date().getFullYear(),
        source_label: "Anonim Apartman Paylaşımı",
        notes: project.description,
        created_at: now,
      });
    }

    writeDemoStore(store);
    return;
  }

  const { error } = await supabase
    .from("renovation_projects")
    .update({
      status: "tamamlandi",
      final_cost: finalCost,
      shared_to_benchmark: shareAnonymously || project.shared_to_benchmark,
    })
    .eq("id", project.id);

  if (error) throw new Error(error.message);

  if (shareAnonymously && !project.shared_to_benchmark) {
    const { error: benchError } = await supabase.from("regional_renovation_benchmarks").insert({
      city: settings.city,
      district: settings.district,
      category: project.category,
      work_title: project.title,
      apartment_count: safeAptCount,
      total_cost: finalCost,
      completed_year: new Date().getFullYear(),
      source_label: "Anonim Apartman Paylaşımı",
      notes: project.description,
    });
    if (benchError) throw new Error(benchError.message);
  }
}

export function resetDemoStore(): void {
  writeDemoStore(structuredClone(INITIAL_DEMO_STORE));
}
