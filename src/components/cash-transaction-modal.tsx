"use client";

import { useState } from "react";
import { FileUp } from "lucide-react";
import { CASH_CATEGORIES } from "@/lib/format";
import type {
  CashCategory,
  CashTransactionInput,
  CashTransactionType,
  PaymentMethod,
} from "@/types/database";
import { Modal } from "./ui-modal";

interface CashTransactionModalProps {
  open: boolean;
  periodYear: number;
  periodMonth: number;
  onClose: () => void;
  onSubmit: (input: CashTransactionInput) => Promise<void>;
}

function CashTransactionForm({
  periodYear,
  periodMonth,
  onClose,
  onSubmit,
}: Omit<CashTransactionModalProps, "open">) {
  const defaultDate = `${periodYear}-${String(periodMonth).padStart(2, "0")}-05`;

  const [txType, setTxType] = useState<CashTransactionType>("gider");
  const [category, setCategory] = useState<CashCategory>("tamirat_tadilat");
  const [title, setTitle] = useState("");
  const [vendorName, setVendorName] = useState("");
  const [amount, setAmount] = useState("");
  const [txDate, setTxDate] = useState(defaultDate);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("havale_eft");
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTypeChange = (nextType: CashTransactionType) => {
    setTxType(nextType);
    if (nextType === "ek_gelir") {
      setCategory("ek_gelir");
    } else if (category === "ek_gelir") {
      setCategory("tamirat_tadilat");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!title.trim()) {
      setError("İşlem başlığı zorunludur.");
      return;
    }
    if (Number.isNaN(numAmount) || numAmount <= 0) {
      setError("Geçerli bir tutar girin.");
      return;
    }
    if (invoiceFile && invoiceFile.size > 10 * 1024 * 1024) {
      setError("Fatura dosyası en fazla 10 MB olabilir.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        tx_type: txType,
        category,
        title: title.trim(),
        vendor_name: vendorName.trim() || null,
        amount: numAmount,
        tx_date: txDate,
        payment_method: paymentMethod,
        notes: notes.trim() || null,
        invoice_file: invoiceFile,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kasa hareketi kaydedilemedi.");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredCategories = CASH_CATEGORIES.filter((c) => c.type === txType);

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => handleTypeChange("gider")}
          className={`rounded-lg py-2 text-xs font-semibold transition ${
            txType === "gider"
              ? "bg-white text-rose-700 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Gider / Harcama
        </button>
        <button
          type="button"
          onClick={() => handleTypeChange("ek_gelir")}
          className={`rounded-lg py-2 text-xs font-semibold transition ${
            txType === "ek_gelir"
              ? "bg-white text-emerald-700 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Ek Gelir (Aidat Dışı)
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Kategori *</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as CashCategory)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
          >
            {filteredCategories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">İşlem Tarihi *</label>
          <input
            type="date"
            value={txDate}
            onChange={(e) => setTxDate(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-700">
          İşlem / Harcama Başlığı *
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Örn: Çatı Oluk Tamiri veya Asansör Bakımı"
          required
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Tutar (₺) *</label>
          <input
            type="number"
            min="1"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="1500"
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Firma / Usta</label>
          <input
            type="text"
            value={vendorName}
            onChange={(e) => setVendorName(e.target.value)}
            placeholder="Örn: Yılmaz Tesisat"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Ödeme Yöntemi</label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
          >
            <option value="havale_eft">Havale / EFT</option>
            <option value="nakit">Nakit</option>
            <option value="kredi_karti">Kredi Kartı</option>
            <option value="otomatik">Otomatik Ödeme</option>
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-700">
          Fatura / Makbuz Belgesi (PDF, PNG, JPG - Maks 10 MB)
        </label>
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-3 text-sm text-slate-600 transition hover:border-emerald-400 hover:bg-emerald-50/30">
          <FileUp className="h-5 w-5 shrink-0 text-emerald-600" />
          <span className="truncate">
            {invoiceFile
              ? `${invoiceFile.name} (${Math.round(invoiceFile.size / 1024)} KB)`
              : "Fatura dosyası seçin (isteğe bağlı, sakinler görüntüleyebilir)"}
          </span>
          <input
            type="file"
            accept=".pdf,image/png,image/jpeg,image/webp"
            onChange={(e) => setInvoiceFile(e.target.files?.[0] ?? null)}
            className="hidden"
          />
        </label>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-700">Notlar</label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Yapılan iş detayı, garanti veya fatura notu..."
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
        />
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Vazgeç
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
        >
          {submitting ? "Kaydediliyor..." : "Kaydet"}
        </button>
      </div>
    </form>
  );
}

export function CashTransactionModal({
  open,
  periodYear,
  periodMonth,
  onClose,
  onSubmit,
}: CashTransactionModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Kasa Hareketi & Fatura Ekle"
      subtitle="Apartman gideri, tadilat harcaması veya ek gelir ekleyin ve faturasını yükleyin."
      maxWidthClass="max-w-xl"
    >
      {open ? (
        <CashTransactionForm
          key={`${periodYear}-${periodMonth}`}
          periodYear={periodYear}
          periodMonth={periodMonth}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      ) : null}
    </Modal>
  );
}
