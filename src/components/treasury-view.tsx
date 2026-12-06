"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  FileText,
  Landmark,
  Plus,
  Receipt,
  Search,
  Trash2,
} from "lucide-react";
import { getInvoiceAccessUrl } from "@/lib/apartman-service";
import {
  CASH_CATEGORIES,
  formatCurrency,
  formatDateTR,
  getCashCategoryLabel,
  getPaymentMethodLabel,
  TURKISH_MONTHS,
} from "@/lib/format";
import type { TreasurySummary } from "@/lib/apartman-service";
import type { CashCategory, CashTransaction } from "@/types/database";

interface TreasuryViewProps {
  periodYear: number;
  periodMonth: number;
  onChangePeriod: (year: number, month: number) => void;
  treasury: TreasurySummary;
  transactions: CashTransaction[];
  isAdmin: boolean;
  onOpenAddTransaction: () => void;
  onDeleteTransaction: (tx: CashTransaction) => void;
  onNotifyError: (message: string) => void;
}

export function TreasuryView({
  periodYear,
  periodMonth,
  onChangePeriod,
  treasury,
  transactions,
  isAdmin,
  onOpenAddTransaction,
  onDeleteTransaction,
  onNotifyError,
}: TreasuryViewProps) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | CashCategory>("all");
  const [onlyWithInvoice, setOnlyWithInvoice] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("tr-TR");
    return transactions.filter((tx) => {
      if (categoryFilter !== "all" && tx.category !== categoryFilter) return false;
      if (onlyWithInvoice && !tx.invoice_path) return false;
      if (!q) return true;
      return (
        tx.title.toLocaleLowerCase("tr-TR").includes(q) ||
        (tx.vendor_name ?? "").toLocaleLowerCase("tr-TR").includes(q) ||
        (tx.notes ?? "").toLocaleLowerCase("tr-TR").includes(q)
      );
    });
  }, [transactions, categoryFilter, onlyWithInvoice, search]);

  const handleOpenInvoice = async (tx: CashTransaction) => {
    setOpeningId(tx.id);
    try {
      const url = await getInvoiceAccessUrl(tx);
      if (!url) {
        onNotifyError("Bu işlem için fatura dosyası bulunamadı.");
        return;
      }
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      onNotifyError(err instanceof Error ? err.message : "Fatura açılamadı.");
    } finally {
      setOpeningId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Araç Çubuğu */}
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

          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Gider başlığı, firma veya usta ara..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as "all" | CashCategory)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-500"
          >
            <option value="all">Tüm Kategoriler</option>
            {CASH_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50">
            <input
              type="checkbox"
              checked={onlyWithInvoice}
              onChange={(e) => setOnlyWithInvoice(e.target.checked)}
              className="h-3.5 w-3.5 accent-emerald-600"
            />
            Sadece faturalılar
          </label>
        </div>

        {isAdmin ? (
          <button
            type="button"
            onClick={onOpenAddTransaction}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Gider / Fatura Ekle
          </button>
        ) : null}
      </div>

      {/* Aylık Kasa Özet Kartları */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{TURKISH_MONTHS[periodMonth - 1]} Biriken (Gelir)</span>
            <ArrowUpRight className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-xl font-bold text-emerald-700">
            {formatCurrency(treasury.periodTotalIncome)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Aidat: {formatCurrency(treasury.periodDuesIncome)} • Ek:{" "}
            {formatCurrency(treasury.periodExtraIncome)}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{TURKISH_MONTHS[periodMonth - 1]} Harcanan (Gider)</span>
            <ArrowDownRight className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-2 text-xl font-bold text-rose-600">
            {formatCurrency(treasury.periodTotalExpense)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {transactions.filter((t) => t.tx_type === "gider").length} gider kalemi
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{TURKISH_MONTHS[periodMonth - 1]} Net Fark</span>
            <Receipt className="h-4 w-4 text-slate-500" />
          </div>
          <div
            className={`mt-2 text-xl font-bold ${
              treasury.periodNet >= 0 ? "text-emerald-700" : "text-rose-600"
            }`}
          >
            {treasury.periodNet >= 0 ? "+" : ""}
            {formatCurrency(treasury.periodNet)}
          </div>
          <div className="mt-1 text-xs text-slate-500">Dönem gelir − dönem gider</div>
        </div>

        <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/50 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
            <span>Güncel Kasa Bakiyesi</span>
            <Landmark className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-xl font-bold text-slate-900">
            {formatCurrency(treasury.cumulativeBalance)}
          </div>
          <div className="mt-1 text-xs text-emerald-800/80">
            Açılış ({formatCurrency(treasury.openingBalance)}) dahil toplam kasa
          </div>
        </div>
      </div>

      {/* Kasa Hareketleri & Faturalar Tablosu */}
      {filteredTransactions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Receipt className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-3 text-base font-semibold text-slate-800">
            Bu dönem için kasa hareketi veya fatura yok
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? '"Gider / Fatura Ekle" butonundan apartman harcamalarını ve faturalarını yükleyebilirsiniz.'
              : "Yönetim gider veya fatura eklediğinde burada şeffaf şekilde görüntülenecektir."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3.5">Tarih</th>
                  <th className="px-4 py-3.5">Kategori</th>
                  <th className="px-4 py-3.5">Açıklama & Firma / Usta</th>
                  <th className="px-4 py-3.5 text-right">Tutar</th>
                  <th className="px-4 py-3.5">Fatura / Belge</th>
                  {isAdmin ? <th className="px-4 py-3.5 text-right">İşlem</th> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="transition hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-600">
                      <div>{formatDateTR(tx.tx_date)}</div>
                      <div className="text-xs text-slate-400">
                        {getPaymentMethodLabel(tx.payment_method)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          tx.tx_type === "ek_gelir"
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
                            : "bg-slate-100 text-slate-700 ring-1 ring-slate-500/20"
                        }`}
                      >
                        {getCashCategoryLabel(tx.category)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">{tx.title}</div>
                      <div className="text-xs text-slate-500">
                        {tx.vendor_name ? `${tx.vendor_name}` : "Firma belirtilmemiş"}
                        {tx.notes ? ` • ${tx.notes}` : ""}
                      </div>
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right font-bold whitespace-nowrap ${
                        tx.tx_type === "ek_gelir" ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {tx.tx_type === "ek_gelir" ? "+" : "-"}
                      {formatCurrency(tx.amount)}
                    </td>
                    <td className="px-4 py-3.5">
                      {tx.invoice_path ? (
                        <button
                          type="button"
                          onClick={() => handleOpenInvoice(tx)}
                          disabled={openingId === tx.id}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          {openingId === tx.id ? "Açılıyor..." : tx.invoice_name ?? "Faturayı Gör"}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Belge yüklenmemiş</span>
                      )}
                    </td>
                    {isAdmin ? (
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(tx)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                          title="Hareketi Sil"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
