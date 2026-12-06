"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Database,
  Hammer,
  Home,
  Landmark,
  LogOut,
  RotateCcw,
  Settings,
  Shield,
  Users,
  Wallet,
} from "lucide-react";
import {
  castRenovationVote,
  completeRenovationProject,
  createApartment,
  createCashTransaction,
  createRenovationProject,
  createRenovationQuote,
  createResident,
  deleteApartment,
  deleteCashTransaction,
  deleteDuesRecord,
  deleteRenovationProject,
  deleteRenovationQuote,
  deleteResident,
  fetchDashboardData,
  generateMonthlyDues,
  recordDuesPayment,
  resetDemoStore,
  selectWinningQuote,
  setDemoActiveRole,
  type TreasurySummary,
  updateApartment,
  updateBuildingSettings,
  updateResident,
  updateUserProfileRole,
} from "@/lib/apartman-service";
import { formatCurrency, getAppRoleLabel, TURKISH_MONTHS } from "@/lib/format";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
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
  DuesRecordWithApartment,
  RegionalBenchmark,
  RenovationProjectInput,
  RenovationProjectWithDetails,
  RenovationQuote,
  RenovationQuoteInput,
  Resident,
  ResidentInput,
  UserProfile,
} from "@/types/database";
import { ApartmentModal } from "./apartment-modal";
import { ApartmentsResidentsView } from "./apartments-residents-view";
import { BulkDuesModal } from "./bulk-dues-modal";
import { CashTransactionModal } from "./cash-transaction-modal";
import { DuesTrackingView } from "./dues-tracking-view";
import { PaymentModal } from "./payment-modal";
import {
  CompleteRenovationModal,
  RenovationProjectModal,
  RenovationQuoteModal,
} from "./renovation-modals";
import { RenovationsView } from "./renovations-view";
import { ResidentModal } from "./resident-modal";
import { SettingsRolesModal } from "./settings-roles-modal";
import { SupabaseSetupModal } from "./supabase-setup-modal";
import { TreasuryView } from "./treasury-view";

type ActiveTab = "apartments" | "dues" | "treasury" | "renovations";

const DEFAULT_SETTINGS: BuildingSettings = {
  id: 1,
  building_name: "Apartman Aidat Yönetimi",
  city: "İstanbul",
  district: "Kadıköy",
  opening_balance: 0,
  updated_at: "",
};

const DEFAULT_TREASURY: TreasurySummary = {
  openingBalance: 0,
  cumulativeBalance: 0,
  periodDuesIncome: 0,
  periodExtraIncome: 0,
  periodTotalIncome: 0,
  periodTotalExpense: 0,
  periodNet: 0,
};

export function ApartmanDashboard() {
  const router = useRouter();
  const [periodYear, setPeriodYear] = useState(2026);
  const [periodMonth, setPeriodMonth] = useState(12);

  const [activeTab, setActiveTab] = useState<ActiveTab>("apartments");
  const [mode, setMode] = useState<"supabase" | "demo">("demo");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<AppUserRole>("yonetici");
  const [currentProfile, setCurrentProfile] = useState<UserProfile | null>(null);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [buildingSettings, setBuildingSettings] = useState<BuildingSettings>(DEFAULT_SETTINGS);
  const [apartments, setApartments] = useState<ApartmentWithResidents[]>([]);
  const [duesRecords, setDuesRecords] = useState<DuesRecordWithApartment[]>([]);
  const [cashTransactions, setCashTransactions] = useState<CashTransaction[]>([]);
  const [treasury, setTreasury] = useState<TreasurySummary>(DEFAULT_TREASURY);
  const [renovationProjects, setRenovationProjects] = useState<RenovationProjectWithDetails[]>([]);
  const [regionalBenchmarks, setRegionalBenchmarks] = useState<RegionalBenchmark[]>([]);
  const [phase1SchemaMissing, setPhase1SchemaMissing] = useState(false);
  const [privacySchemaMissing, setPrivacySchemaMissing] = useState(false);
  const [phase2SchemaMissing, setPhase2SchemaMissing] = useState(false);

  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Modal states
  const [apartmentModalOpen, setApartmentModalOpen] = useState(false);
  const [editingApartment, setEditingApartment] = useState<Apartment | null>(null);

  const [residentModalOpen, setResidentModalOpen] = useState(false);
  const [editingResident, setEditingResident] = useState<Resident | null>(null);
  const [residentDefaultApartmentId, setResidentDefaultApartmentId] = useState<string | undefined>(
    undefined
  );

  const [bulkDuesModalOpen, setBulkDuesModalOpen] = useState(false);
  const [paymentRecord, setPaymentRecord] = useState<DuesRecordWithApartment | null>(null);
  const [cashModalOpen, setCashModalOpen] = useState(false);
  const [renoProjectModalOpen, setRenoProjectModalOpen] = useState(false);
  const [quoteProject, setQuoteProject] = useState<RenovationProjectWithDetails | null>(null);
  const [completingProject, setCompletingProject] = useState<RenovationProjectWithDetails | null>(
    null
  );
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [setupModalOpen, setSetupModalOpen] = useState(false);

  const isAdmin = currentUserRole === "yonetici";

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 3500);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorBanner(null);
    try {
      const payload = await fetchDashboardData(periodYear, periodMonth);
      setMode(payload.mode);
      setCurrentUserRole(payload.currentUserRole);
      setCurrentProfile(payload.currentProfile);
      setProfiles(payload.profiles);
      setBuildingSettings(payload.buildingSettings);
      setApartments(payload.apartments);
      setDuesRecords(payload.duesRecords);
      setCashTransactions(payload.cashTransactions);
      setTreasury(payload.treasury);
      setRenovationProjects(payload.renovationProjects);
      setRegionalBenchmarks(payload.regionalBenchmarks);
      setPhase1SchemaMissing(payload.phase1SchemaMissing);
      setPrivacySchemaMissing(payload.privacySchemaMissing);
      setPhase2SchemaMissing(payload.phase2SchemaMissing);
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : "Veriler yüklenirken bir hata oluştu. Supabase tablolarınızı kontrol edin."
      );
    } finally {
      setLoading(false);
    }
  }, [periodYear, periodMonth]);

  useEffect(() => {
    let active = true;
    fetchDashboardData(periodYear, periodMonth)
      .then((payload) => {
        if (!active) return;
        setMode(payload.mode);
        setCurrentUserRole(payload.currentUserRole);
        setCurrentProfile(payload.currentProfile);
        setProfiles(payload.profiles);
        setBuildingSettings(payload.buildingSettings);
        setApartments(payload.apartments);
        setDuesRecords(payload.duesRecords);
        setCashTransactions(payload.cashTransactions);
        setTreasury(payload.treasury);
        setRenovationProjects(payload.renovationProjects);
        setRegionalBenchmarks(payload.regionalBenchmarks);
        setPhase1SchemaMissing(payload.phase1SchemaMissing);
        setPrivacySchemaMissing(payload.privacySchemaMissing);
        setPhase2SchemaMissing(payload.phase2SchemaMissing);
        setErrorBanner(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorBanner(
          err instanceof Error
            ? err.message
            : "Veriler yüklenirken bir hata oluştu. Supabase tablolarınızı kontrol edin."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [periodYear, periodMonth]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !isSupabaseConfigured()) return;

    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      if (!data.user) {
        router.replace("/giris");
        return;
      }
      setUserEmail(data.user.email ?? null);
    });

    return () => {
      active = false;
    };
  }, [router]);

  const stats = useMemo(() => {
    const totalApartments = apartments.length;
    const occupiedCount = apartments.filter((a) => a.is_occupied).length;
    const emptyCount = totalApartments - occupiedCount;

    const activeResidents = apartments.flatMap((a) => a.residents.filter((r) => r.is_active));
    const malikCount = activeResidents.filter((r) => r.role === "malik").length;
    const kiraciCount = activeResidents.filter((r) => r.role === "kiraci").length;

    const totalDue = duesRecords.reduce((sum, r) => sum + r.amount_due, 0);
    const totalPaid = duesRecords.reduce((sum, r) => sum + r.amount_paid, 0);
    const collectionPct = totalDue > 0 ? Math.round((totalPaid / totalDue) * 100) : 0;

    return {
      totalApartments,
      occupiedCount,
      emptyCount,
      activeResidentCount: activeResidents.length,
      malikCount,
      kiraciCount,
      totalDue,
      totalPaid,
      collectionPct,
    };
  }, [apartments, duesRecords]);

  // Apartment handlers
  const handleApartmentSubmit = async (input: ApartmentInput) => {
    if (editingApartment) {
      await updateApartment(editingApartment.id, input);
      showToast("Daire bilgileri güncellendi.");
    } else {
      await createApartment(input);
      showToast("Yeni daire eklendi.");
    }
    await loadData();
  };

  const handleDeleteApartment = async (apartment: Apartment) => {
    const confirmed = window.confirm(
      `${apartment.block} Blok Daire ${apartment.door_number} kaydını ve bağlı tüm sakin/aidat kayıtlarını silmek istediğinize emin misiniz?`
    );
    if (!confirmed) return;
    try {
      await deleteApartment(apartment.id);
      showToast(`${apartment.block} Blok Daire ${apartment.door_number} silindi.`);
      await loadData();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Daire silinemedi.");
    }
  };

  // Resident handlers
  const handleResidentSubmit = async (input: ResidentInput) => {
    if (editingResident) {
      await updateResident(editingResident.id, input);
      showToast("Sakin bilgileri güncellendi.");
    } else {
      await createResident(input);
      showToast("Yeni sakin daireye eklendi.");
    }
    await loadData();
  };

  const handleDeactivateResident = async (resident: Resident) => {
    const confirmed = window.confirm(
      `${resident.full_name} için bugünkü tarih ile ayrıldı işlemi yapılsın mı?`
    );
    if (!confirmed) return;
    try {
      await updateResident(resident.id, {
        apartment_id: resident.apartment_id,
        full_name: resident.full_name,
        role: resident.role,
        phone: resident.phone,
        email: resident.email,
        identity_no: resident.identity_no,
        move_in_date: resident.move_in_date,
        move_out_date: new Date().toISOString().slice(0, 10),
        is_active: false,
        is_primary_contact: false,
        notes: resident.notes,
      });
      showToast(`${resident.full_name} eski sakin olarak işaretlendi.`);
      await loadData();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Sakin durumu güncellenemedi.");
    }
  };

  const handleDeleteResident = async (resident: Resident) => {
    const confirmed = window.confirm(
      `${resident.full_name} kaydını kalıcı olarak silmek istiyor musunuz?`
    );
    if (!confirmed) return;
    try {
      await deleteResident(resident.id);
      showToast("Sakin kaydı silindi.");
      await loadData();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Sakin silinemedi.");
    }
  };

  // Dues handlers
  const handleBulkDuesSubmit = async (input: BulkDuesInput) => {
    const count = await generateMonthlyDues(apartments, input);
    showToast(
      count > 0
        ? `${count} daire için aidat tahakkuku oluşturuldu.`
        : "Seçili dönem için tüm dairelerde bu başlık zaten mevcut."
    );
    await loadData();
  };

  const handlePaymentSubmit = async (
    record: DuesRecordWithApartment,
    input: DuesPaymentInput
  ) => {
    await recordDuesPayment(record, input);
    showToast("Tahsilat bilgisi kaydedildi.");
    await loadData();
  };

  const handleQuickMarkPaid = async (record: DuesRecordWithApartment) => {
    try {
      await recordDuesPayment(record, {
        amount_paid: record.amount_due,
        payment_method: record.payment_method ?? "havale_eft",
        notes: record.notes,
      });
      showToast(`${record.apartment.block}-${record.apartment.door_number} ödendi işaretlendi.`);
      await loadData();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Ödeme güncellenemedi.");
    }
  };

  const handleDeleteDuesRecord = async (record: DuesRecordWithApartment) => {
    const confirmed = window.confirm(
      `${record.apartment.block} Blok Daire ${record.apartment.door_number} (${record.title}) kaydını silmek istiyor musunuz?`
    );
    if (!confirmed) return;
    try {
      await deleteDuesRecord(record.id);
      showToast("Aidat kaydı silindi.");
      await loadData();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Kayıt silinemedi.");
    }
  };

  // Treasury & Settings handlers
  const handleCreateCashTransaction = async (input: CashTransactionInput) => {
    await createCashTransaction(input);
    showToast("Kasa hareketi ve fatura kaydedildi.");
    await loadData();
  };

  const handleDeleteCashTransaction = async (tx: CashTransaction) => {
    const confirmed = window.confirm(`"${tx.title}" kaydını silmek istiyor musunuz?`);
    if (!confirmed) return;
    try {
      await deleteCashTransaction(tx);
      showToast("Kasa hareketi silindi.");
      await loadData();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Kasa hareketi silinemedi.");
    }
  };

  const handleSaveBuildingSettings = async (input: BuildingSettingsInput) => {
    await updateBuildingSettings(input);
    await loadData();
  };

  const handleSaveUserRole = async (
    userId: string,
    role: AppUserRole,
    apartmentId: string | null,
    fullName: string | null
  ) => {
    await updateUserProfileRole(userId, role, apartmentId, fullName);
    await loadData();
  };

  // Phase 2: Renovation handlers
  const handleCreateRenovationProject = async (input: RenovationProjectInput) => {
    await createRenovationProject(input);
    showToast("Tadilat projesi oluşturuldu.");
    await loadData();
  };

  const handleCreateRenovationQuote = async (input: RenovationQuoteInput) => {
    await createRenovationQuote(input);
    showToast("Usta teklifi eklendi.");
    await loadData();
  };

  const handleVoteQuote = async (projectId: string, quoteId: string) => {
    await castRenovationVote(projectId, quoteId);
    showToast("Tercihiniz kaydedildi.");
    await loadData();
  };

  const handleSelectWinningQuote = async (projectId: string, quoteId: string) => {
    const confirmed = window.confirm("Bu teklifi kazanan usta olarak onaylamak istiyor musunuz?");
    if (!confirmed) return;
    try {
      await selectWinningQuote(projectId, quoteId);
      showToast("Teklif onaylandı.");
      await loadData();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Teklif onaylanamadı.");
    }
  };

  const handleCompleteRenovation = async (
    project: RenovationProjectWithDetails,
    finalCost: number,
    shareAnonymously: boolean
  ) => {
    await completeRenovationProject(
      project,
      finalCost,
      shareAnonymously,
      buildingSettings,
      apartments.length || 10
    );
    showToast(
      shareAnonymously
        ? "Tadilat tamamlandı ve anonim kıyaslama havuzuna eklendi."
        : "Tadilat tamamlandı işaretlendi."
    );
    await loadData();
  };

  const handleDeleteRenovationProject = async (project: RenovationProjectWithDetails) => {
    const confirmed = window.confirm(`"${project.title}" projesi silinsin mi?`);
    if (!confirmed) return;
    try {
      await deleteRenovationProject(project.id);
      showToast("Tadilat projesi silindi.");
      await loadData();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Proje silinemedi.");
    }
  };

  const handleDeleteRenovationQuote = async (quote: RenovationQuote) => {
    const confirmed = window.confirm(`${quote.vendor_name} teklifi silinsin mi?`);
    if (!confirmed) return;
    try {
      await deleteRenovationQuote(quote);
      showToast("Teklif silindi.");
      await loadData();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Teklif silinemedi.");
    }
  };

  const handleSwitchDemoRole = async (role: AppUserRole) => {
    setDemoActiveRole(role);
    showToast(`Demo görünümü "${getAppRoleLabel(role)}" olarak değiştirildi.`);
    await loadData();
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.replace("/giris");
    router.refresh();
  };

  const handleResetDemo = async () => {
    const confirmed = window.confirm("Demo verileri başlangıç durumuna sıfırlansın mı?");
    if (!confirmed) return;
    resetDemoStore();
    showToast("Demo verileri sıfırlandı.");
    await loadData();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Üst Başlık */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                {buildingSettings.building_name || "Apartman Aidat Yönetimi"}
              </h1>
              <p className="text-xs text-slate-500">
                {buildingSettings.city} / {buildingSettings.district} • Daire, aidat ve şeffaf kasa
                takibi
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mode === "demo" ? (
              <>
                <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => handleSwitchDemoRole("yonetici")}
                    className={`rounded-lg px-2.5 py-1 font-medium transition ${
                      isAdmin ? "bg-white text-emerald-700 shadow-xs" : "text-slate-500"
                    }`}
                  >
                    Yönetici
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchDemoRole("sakin")}
                    className={`rounded-lg px-2.5 py-1 font-medium transition ${
                      !isAdmin ? "bg-white text-indigo-700 shadow-xs" : "text-slate-500"
                    }`}
                  >
                    Sakin
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Sıfırla
                </button>
              </>
            ) : (
              <span
                className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  isAdmin
                    ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20"
                    : "bg-sky-50 text-sky-700 ring-1 ring-sky-600/20"
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                {getAppRoleLabel(currentUserRole)}
              </span>
            )}

            {isAdmin ? (
              <button
                type="button"
                onClick={() => setSettingsModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <Settings className="h-3.5 w-3.5" />
                Ayarlar & Yetkiler
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setSetupModalOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                mode === "supabase"
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20 hover:bg-emerald-100"
                  : "bg-amber-50 text-amber-800 ring-1 ring-amber-600/20 hover:bg-amber-100"
              }`}
            >
              <Database className="h-3.5 w-3.5" />
              {mode === "supabase" ? "Supabase Bağlı" : "Demo Modu"}
            </button>

            {mode === "supabase" && userEmail ? (
              <div className="flex items-center gap-2">
                <span className="hidden rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 sm:inline-flex">
                  {userEmail}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-rose-50 hover:text-rose-700"
                  title="Oturumu Kapat"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Çıkış
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Bildirimler */}
        {toast ? (
          <div className="fixed right-5 bottom-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            {toast}
          </div>
        ) : null}

        {phase1SchemaMissing ? (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <strong>Faz 1 veritabanı tabloları henüz oluşturulmamış:</strong> Aylık kasa, fatura
              yükleme ve rol yetkilendirmesinin canlı Supabase üzerinde çalışması için{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                supabase/migrations/003_roles_treasury_invoices.sql
              </code>{" "}
              dosyasını Supabase SQL Editor&apos;de çalıştırın.
            </div>
          </div>
        ) : null}

        {!phase1SchemaMissing && privacySchemaMissing && isAdmin ? (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <strong>Sakin gizliliği kuralı henüz aktif değil:</strong> Sakinlerin birbirlerinin
              daire/aidat borçlarını görmemesi için{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                supabase/migrations/004_private_resident_dues_rls.sql
              </code>{" "}
              dosyasını Supabase SQL Editor&apos;de çalıştırın.
            </div>
          </div>
        ) : null}

        {!phase1SchemaMissing && phase2SchemaMissing ? (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <strong>Faz 2 tadilat tabloları henüz oluşturulmamış:</strong> Usta teklifleri,
              sakin oylaması ve civar harcama kıyaslaması için{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                supabase/migrations/005_renovations_voting_benchmarks.sql
              </code>{" "}
              dosyasını Supabase SQL Editor&apos;de çalıştırın.
            </div>
          </div>
        ) : null}

        {errorBanner ? (
          <div className="flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="text-xs font-semibold text-rose-700 underline"
            >
              Kapat
            </button>
          </div>
        ) : null}

        {/* Özet Kartları */}
        {isAdmin ? (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">Toplam Daire</span>
                <span className="rounded-lg bg-slate-100 p-1.5 text-slate-600">
                  <Home className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">{stats.totalApartments}</div>
              <div className="mt-1 text-xs text-slate-500">
                {stats.occupiedCount} dolu • {stats.emptyCount} boş
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">Aktif Sakinler</span>
                <span className="rounded-lg bg-indigo-50 p-1.5 text-indigo-600">
                  <Users className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">
                {stats.activeResidentCount}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {stats.malikCount} malik • {stats.kiraciCount} kiracı
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  {TURKISH_MONTHS[periodMonth - 1]} {periodYear} Tahakkuk
                </span>
                <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-600">
                  <Wallet className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">
                {formatCurrency(stats.totalDue)}
              </div>
              <div className="mt-1 text-xs text-emerald-600">
                Tahsil edilen: {formatCurrency(stats.totalPaid)} (%{stats.collectionPct})
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">Güncel Kasa Bakiyesi</span>
                <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700">
                  <Landmark className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">
                {formatCurrency(treasury.cumulativeBalance)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {TURKISH_MONTHS[periodMonth - 1]} harcama: {formatCurrency(treasury.periodTotalExpense)}
              </div>
            </div>
          </section>
        ) : (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">Dairem</span>
                <span className="rounded-lg bg-slate-100 p-1.5 text-slate-600">
                  <Home className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">
                {apartments[0]
                  ? `${apartments[0].block} Blok • No ${apartments[0].door_number}`
                  : "Atanmadı"}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {apartments[0]
                  ? `${apartments[0].floor}. Kat • ${apartments[0].apartment_type}`
                  : "Yönetici ataması bekleniyor"}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  {TURKISH_MONTHS[periodMonth - 1]} {periodYear} Aidatım
                </span>
                <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-600">
                  <Wallet className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">
                {formatCurrency(stats.totalDue)}
              </div>
              <div className="mt-1 text-xs text-emerald-600">
                Ödenen: {formatCurrency(stats.totalPaid)}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">Kalan Borcum</span>
                <span className="rounded-lg bg-rose-50 p-1.5 text-rose-600">
                  <AlertCircle className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-bold text-rose-600">
                {formatCurrency(Math.max(0, stats.totalDue - stats.totalPaid))}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Yalnızca kendi dairenize ait bakiye
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">Ortak Apartman Kasası</span>
                <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700">
                  <Landmark className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">
                {formatCurrency(treasury.cumulativeBalance)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {TURKISH_MONTHS[periodMonth - 1]} harcama: {formatCurrency(treasury.periodTotalExpense)}
              </div>
            </div>
          </section>
        )}

        {/* Sekme Çubuğu */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab("apartments")}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === "apartments"
                ? "border-emerald-600 text-emerald-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Building2 className="h-4 w-4" />
            {isAdmin ? "Daireler & Sakinler" : "Dairem & Bilgilerim"}
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
              {apartments.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("dues")}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === "dues"
                ? "border-emerald-600 text-emerald-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Wallet className="h-4 w-4" />
            {isAdmin ? "Aidat Takibi" : "Aidatlarım"}
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
              {duesRecords.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("treasury")}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === "treasury"
                ? "border-emerald-600 text-emerald-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Landmark className="h-4 w-4" />
            Aylık Kasa & Faturalar
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
              {cashTransactions.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("renovations")}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === "renovations"
                ? "border-emerald-600 text-emerald-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Hammer className="h-4 w-4" />
            Tadilatlar & Teklifler
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
              {renovationProjects.length}
            </span>
          </button>
        </div>

        {/* İçerik */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : activeTab === "apartments" ? (
          <ApartmentsResidentsView
            apartments={apartments}
            isAdmin={isAdmin}
            onAddApartment={() => {
              setEditingApartment(null);
              setApartmentModalOpen(true);
            }}
            onEditApartment={(apt) => {
              setEditingApartment(apt);
              setApartmentModalOpen(true);
            }}
            onDeleteApartment={handleDeleteApartment}
            onAddResident={(apartmentId) => {
              setEditingResident(null);
              setResidentDefaultApartmentId(apartmentId);
              setResidentModalOpen(true);
            }}
            onEditResident={(resident) => {
              setEditingResident(resident);
              setResidentDefaultApartmentId(resident.apartment_id);
              setResidentModalOpen(true);
            }}
            onDeactivateResident={handleDeactivateResident}
            onDeleteResident={handleDeleteResident}
          />
        ) : activeTab === "dues" ? (
          <DuesTrackingView
            periodYear={periodYear}
            periodMonth={periodMonth}
            onChangePeriod={(yr, mo) => {
              setPeriodYear(yr);
              setPeriodMonth(mo);
            }}
            records={duesRecords}
            apartmentCount={apartments.length}
            isAdmin={isAdmin}
            onOpenBulkCreate={() => setBulkDuesModalOpen(true)}
            onOpenPayment={(rec) => setPaymentRecord(rec)}
            onQuickMarkPaid={handleQuickMarkPaid}
            onDeleteRecord={handleDeleteDuesRecord}
          />
        ) : activeTab === "treasury" ? (
          <TreasuryView
            periodYear={periodYear}
            periodMonth={periodMonth}
            onChangePeriod={(yr, mo) => {
              setPeriodYear(yr);
              setPeriodMonth(mo);
            }}
            treasury={treasury}
            transactions={cashTransactions}
            isAdmin={isAdmin}
            onOpenAddTransaction={() => setCashModalOpen(true)}
            onDeleteTransaction={handleDeleteCashTransaction}
            onNotifyError={(msg) => setErrorBanner(msg)}
          />
        ) : (
          <RenovationsView
            projects={renovationProjects}
            benchmarks={regionalBenchmarks}
            settings={buildingSettings}
            isAdmin={isAdmin}
            onOpenNewProject={() => setRenoProjectModalOpen(true)}
            onOpenAddQuote={(proj) => setQuoteProject(proj)}
            onVoteQuote={handleVoteQuote}
            onSelectWinner={handleSelectWinningQuote}
            onOpenCompleteProject={(proj) => setCompletingProject(proj)}
            onDeleteProject={handleDeleteRenovationProject}
            onDeleteQuote={handleDeleteRenovationQuote}
            onNotifyError={(msg) => setErrorBanner(msg)}
          />
        )}
      </main>

      {/* Modallar */}
      <ApartmentModal
        open={apartmentModalOpen}
        apartment={editingApartment}
        onClose={() => setApartmentModalOpen(false)}
        onSubmit={handleApartmentSubmit}
      />

      <ResidentModal
        open={residentModalOpen}
        apartments={apartments}
        resident={editingResident}
        defaultApartmentId={residentDefaultApartmentId}
        onClose={() => setResidentModalOpen(false)}
        onSubmit={handleResidentSubmit}
      />

      <BulkDuesModal
        open={bulkDuesModalOpen}
        periodYear={periodYear}
        periodMonth={periodMonth}
        apartmentCount={apartments.length}
        onClose={() => setBulkDuesModalOpen(false)}
        onSubmit={handleBulkDuesSubmit}
      />

      <PaymentModal
        open={Boolean(paymentRecord)}
        record={paymentRecord}
        onClose={() => setPaymentRecord(null)}
        onSubmit={handlePaymentSubmit}
      />

      <CashTransactionModal
        open={cashModalOpen}
        periodYear={periodYear}
        periodMonth={periodMonth}
        onClose={() => setCashModalOpen(false)}
        onSubmit={handleCreateCashTransaction}
      />

      <RenovationProjectModal
        open={renoProjectModalOpen}
        onClose={() => setRenoProjectModalOpen(false)}
        onSubmit={handleCreateRenovationProject}
      />

      <RenovationQuoteModal
        open={Boolean(quoteProject)}
        project={quoteProject}
        onClose={() => setQuoteProject(null)}
        onSubmit={handleCreateRenovationQuote}
      />

      <CompleteRenovationModal
        open={Boolean(completingProject)}
        project={completingProject}
        settings={buildingSettings}
        apartmentCount={apartments.length || 10}
        onClose={() => setCompletingProject(null)}
        onSubmit={handleCompleteRenovation}
      />

      <SettingsRolesModal
        open={settingsModalOpen}
        settings={buildingSettings}
        profiles={profiles}
        apartments={apartments}
        currentUserId={currentProfile?.user_id}
        onClose={() => setSettingsModalOpen(false)}
        onSaveSettings={handleSaveBuildingSettings}
        onSaveUserRole={handleSaveUserRole}
      />

      <SupabaseSetupModal
        open={setupModalOpen}
        mode={mode}
        onClose={() => setSetupModalOpen(false)}
      />
    </div>
  );
}
