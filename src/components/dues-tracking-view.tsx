"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  CreditCard,
  PlusCircle,
  Search,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  formatCurrency,
  formatDateTR,
  getDuesStatusMeta,
  getPaymentMethodLabel,
  TURKISH_MONTHS,
} from "@/lib/format";
import type { DuesRecordWithApartment, DuesStatus } from "@/types/database";

interface DuesTrackingViewProps {
  periodYear: number;
  periodMonth: number;
  onChangePeriod: (year: number, month: number) => void;
  records: DuesRecordWithApartment[];
  apartmentCount: number;
  isAdmin: boolean;
  onOpenBulkCreate: () => void;
  onOpenPayment: (record: DuesRecordWithApartment) => void;
  onQuickMarkPaid: (record: DuesRecordWithApartment) => void;
  onDeleteRecord: (record: DuesRecordWithApartment) => void;
}

export function DuesTrackingView({
  periodYear,
  periodMonth,
  onChangePeriod,
  records,
  apartmentCount,
  isAdmin,
  onOpenBulkCreate,
  onOpenPayment,
  onQuickMarkPaid,
  onDeleteRecord,
}: DuesTrackingViewProps) {
  const [statusFilter, setStatusFilter] = useState<"all" | DuesStatus>("all");
  const [search, setSearch] = useState("");

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("tr-TR");
    return records.filter((rec) => {
      if (statusFilter !== "all" && rec.status !== statusFilter) return false;
      if (!q) return true;
      const label = `${rec.apartment.block} blok daire ${rec.apartment.door_number}`.toLocaleLowerCase(
        "tr-TR"
      );
      const resName = (rec.primaryResident?.full_name ?? "").toLocaleLowerCase("tr-TR");
      return (
        label.includes(q) ||
        resName.includes(q) ||
        rec.title.toLocaleLowerCase("tr-TR").includes(q)
      );
    });
  }, [records, statusFilter, search]);

  const totals = useMemo(() => {
    const due = records.reduce((sum, r) => sum + r.amount_due, 0);
    const paid = records.reduce((sum, r) => sum + r.amount_paid, 0);
    const remaining = Math.max(0, due - paid);
    const ratio = due > 0 ? Math.min(100, Math.round((paid / due) * 100)) : 0;
    return { due, paid, remaining, ratio };
  }, [records]);

  return (
    <div className="space-y-5">
      {/* Dönem ve Filtre Çubuğu */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
            <Calendar className="h-4 w-4 text-emerald-600" />
            <select
              value={periodMonth}
              onChange={(e) => onChangePeriod(periodYear, Number(e.target.value))}
              className="bg-transparent text-sm font-medium text-slate-800 outline-none"
            >
              {TURKISH_MONTHS.map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>
            <select
              value={periodYear}
              onChange={(e) => onChangePeriod(Number(e.target.value), periodMonth)}
              className="bg-transparent text-sm font-medium text-slate-800 outline-none"
            >
              {[2024, 2025, 2026, 2027].map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          {isAdmin ? (
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Daire veya muhatap ara..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white"
              />
            </div>
          ) : null}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | DuesStatus)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-500"
          >
            <option value="all">Tüm Durumlar</option>
            <option value="bekliyor">Bekliyor</option>
            <option value="kismi">Kısmi Ödeme</option>
            <option value="odendi">Ödendi</option>
            <option value="gecikti">Gecikti</option>
          </select>
        </div>

        {isAdmin ? (
          <button
            type="button"
            onClick={onOpenBulkCreate}
            disabled={apartmentCount === 0}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-40"
          >
            <PlusCircle className="h-4 w-4" />
            Dönem Aidatı Oluştur
          </button>
        ) : null}
      </div>

      {/* Tahsilat İlerleme Kartı */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              {TURKISH_MONTHS[periodMonth - 1]} {periodYear}{" "}
              {isAdmin ? "Tahsilat Durumu" : "Aidat Durumum"}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {isAdmin
                ? `Toplam ${records.length} tahakkuk kaydının %${totals.ratio} kadarı tahsil edildi.`
                : "Yalnızca kendi dairenize ait tahakkuk ve ödeme bilgileri gösterilir."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm">
            <div>
              <span className="text-xs text-slate-400">Tahakkuk</span>
              <div className="font-bold text-slate-900">{formatCurrency(totals.due)}</div>
            </div>
            <div>
              <span className="text-xs text-slate-400">Tahsil Edilen</span>
              <div className="font-bold text-emerald-600">{formatCurrency(totals.paid)}</div>
            </div>
            <div>
              <span className="text-xs text-slate-400">Kalan Alacak</span>
              <div className="font-bold text-rose-600">{formatCurrency(totals.remaining)}</div>
            </div>
          </div>
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-300"
            style={{ width: `${totals.ratio}%` }}
          />
        </div>
      </div>

      {/* Aidat Listesi */}
      {filteredRecords.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Wallet className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-3 text-base font-semibold text-slate-800">
            {!isAdmin && apartmentCount === 0
              ? "Hesabınıza henüz bir daire atanmamış"
              : "Bu dönem için aidat kaydı yok"}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? '"Dönem Aidatı Oluştur" butonuna tıklayarak tüm dairelere toplu tahakkuk tanımlayabilirsiniz.'
              : apartmentCount === 0
                ? "Yöneticiniz dairenizi hesabınıza tanımladığında kendi aidatlarınızı burada görebileceksiniz."
                : "Seçili dönem için dairenize ait henüz oluşturulmuş bir aidat kaydı bulunmuyor."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3.5">Daire</th>
                  <th className="px-4 py-3.5">Muhatap Sakin</th>
                  <th className="px-4 py-3.5">Kalem / Son Ödeme</th>
                  <th className="px-4 py-3.5 text-right">Tahakkuk</th>
                  <th className="px-4 py-3.5 text-right">Ödenen</th>
                  <th className="px-4 py-3.5 text-right">Kalan</th>
                  <th className="px-4 py-3.5">Durum</th>
                  {isAdmin ? <th className="px-4 py-3.5 text-right">İşlemler</th> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.map((rec) => {
                  const statusMeta = getDuesStatusMeta(rec.status);
                  const remaining = Math.max(0, rec.amount_due - rec.amount_paid);

                  return (
                    <tr key={rec.id} className="transition hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {rec.apartment.block} Blok • No {rec.apartment.door_number}
                      </td>
                      <td className="px-4 py-3.5">
                        {rec.primaryResident ? (
                          <div>
                            <div className="font-medium text-slate-800">
                              {rec.primaryResident.full_name}
                            </div>
                            <div className="text-xs text-slate-500">
                              {rec.primaryResident.role === "malik" ? "Malik" : "Kiracı"}
                              {rec.primaryResident.phone ? ` • ${rec.primaryResident.phone}` : ""}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Aktif muhatap atanmamış</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-slate-800">{rec.title}</div>
                        <div className="text-xs text-slate-500">
                          Son: {formatDateTR(rec.due_date)}
                          {rec.payment_method
                            ? ` • ${getPaymentMethodLabel(rec.payment_method)}`
                            : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium text-slate-800">
                        {formatCurrency(rec.amount_due)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium text-emerald-700">
                        {formatCurrency(rec.amount_paid)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-rose-600">
                        {formatCurrency(remaining)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      {isAdmin ? (
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            {rec.status !== "odendi" ? (
                              <button
                                type="button"
                                onClick={() => onQuickMarkPaid(rec)}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100"
                                title="Tamamını Ödendi İşaretle"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Ödendi
                              </button>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => onOpenPayment(rec)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                            >
                              <CreditCard className="h-3.5 w-3.5" />
                              Tahsilat
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteRecord(rec)}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              title="Kaydı Sil"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
