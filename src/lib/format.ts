import type {
  AppUserRole,
  CashCategory,
  DuesStatus,
  PaymentMethod,
  RenovationCategory,
  RenovationStatus,
  ResidentRole,
} from "@/types/database";

export const TURKISH_MONTHS = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
] as const;

export const CASH_CATEGORIES: { value: CashCategory; label: string; type: "gider" | "ek_gelir" }[] = [
  { value: "elektrik_su", label: "Elektrik / Su", type: "gider" },
  { value: "temizlik", label: "Temizlik & Bakım", type: "gider" },
  { value: "asansor", label: "Asansör Bakım", type: "gider" },
  { value: "tamirat_tadilat", label: "Tamirat & Tadilat", type: "gider" },
  { value: "yakit", label: "Yakıt / Isınma", type: "gider" },
  { value: "yonetim_diger", label: "Yönetim & Diğer", type: "gider" },
  { value: "ek_gelir", label: "Ek Gelir (Kira / Depozito / İade)", type: "ek_gelir" },
];

export const RENOVATION_CATEGORIES: { value: RenovationCategory; label: string }[] = [
  { value: "cati_izolasyon", label: "Çatı & Su İzolasyonu" },
  { value: "dis_cephe", label: "Dış Cephe & Mantolama" },
  { value: "asansor", label: "Asansör Revizyonu" },
  { value: "tesisat_kazan", label: "Ana Tesisat & Kazan / Hidrofor" },
  { value: "ic_boya_merdiven", label: "Merdiven & İç Alan Boya" },
  { value: "bahce_cevre", label: "Bahçe & Çevre Düzenleme" },
  { value: "diger", label: "Diğer Büyük Tadilat" },
];

export function getRenovationCategoryLabel(category: RenovationCategory): string {
  return RENOVATION_CATEGORIES.find((c) => c.value === category)?.label ?? category;
}

export function getRenovationStatusMeta(status: RenovationStatus): {
  label: string;
  badgeClass: string;
} {
  switch (status) {
    case "oylamada":
      return {
        label: "Sakin Oylamasında",
        badgeClass: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20",
      };
    case "onaylandi":
      return {
        label: "Teklif Onaylandı",
        badgeClass: "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20",
      };
    case "tamamlandi":
      return {
        label: "Tamamlandı",
        badgeClass: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20",
      };
    case "iptal":
    default:
      return {
        label: "İptal",
        badgeClass: "bg-slate-100 text-slate-600 ring-1 ring-slate-500/20",
      };
  }
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0);
}

export function formatDateTR(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(parsed);
}

export function getMonthLabel(month: number): string {
  return TURKISH_MONTHS[month - 1] ?? `${month}. Ay`;
}

export function getRoleLabel(role: ResidentRole): string {
  return role === "malik" ? "Malik (Ev Sahibi)" : "Kiracı";
}

export function getAppRoleLabel(role: AppUserRole): string {
  return role === "yonetici" ? "Yönetici" : "Apartman Sakini";
}

export function getCashCategoryLabel(category: CashCategory): string {
  return CASH_CATEGORIES.find((c) => c.value === category)?.label ?? category;
}

export function getPaymentMethodLabel(method: PaymentMethod | null): string {
  switch (method) {
    case "nakit":
      return "Nakit";
    case "havale_eft":
      return "Havale / EFT";
    case "kredi_karti":
      return "Kredi Kartı";
    case "otomatik":
      return "Otomatik Ödeme";
    default:
      return "—";
  }
}

export function getDuesStatusMeta(status: DuesStatus): {
  label: string;
  badgeClass: string;
} {
  switch (status) {
    case "odendi":
      return {
        label: "Ödendi",
        badgeClass: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20",
      };
    case "kismi":
      return {
        label: "Kısmi Ödeme",
        badgeClass: "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20",
      };
    case "gecikti":
      return {
        label: "Gecikti",
        badgeClass: "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20",
      };
    case "bekliyor":
    default:
      return {
        label: "Bekliyor",
        badgeClass: "bg-slate-100 text-slate-700 ring-1 ring-slate-500/20",
      };
  }
}

export function computeDuesStatus(
  amountDue: number,
  amountPaid: number,
  dueDate: string
): DuesStatus {
  if (amountPaid >= amountDue && amountDue > 0) {
    return "odendi";
  }
  if (amountPaid > 0 && amountPaid < amountDue) {
    return "kismi";
  }
  const today = new Date().toISOString().slice(0, 10);
  if (dueDate < today) {
    return "gecikti";
  }
  return "bekliyor";
}
