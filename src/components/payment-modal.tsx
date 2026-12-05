"use client";

import { useState } from "react";
import { formatCurrency } from "@/lib/format";
import type { DuesPaymentInput, DuesRecordWithApartment, PaymentMethod } from "@/types/database";
import { Modal } from "./ui-modal";

interface PaymentModalProps {
  open: boolean;
  record: DuesRecordWithApartment | null;
  onClose: () => void;
  onSubmit: (record: DuesRecordWithApartment, input: DuesPaymentInput) => Promise<void>;
}

function PaymentForm({
  record,
  onClose,
  onSubmit,
}: {
  record: DuesRecordWithApartment;
  onClose: () => void;
  onSubmit: (record: DuesRecordWithApartment, input: DuesPaymentInput) => Promise<void>;
}) {
  const [amountPaid, setAmountPaid] = useState(
    String(record.amount_paid > 0 ? record.amount_paid : record.amount_due)
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    record.payment_method ?? "havale_eft"
  );
  const [notes, setNotes] = useState(record.notes ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remaining = Math.max(0, record.amount_due - (Number(amountPaid) || 0));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPaid = Number(amountPaid);
    if (Number.isNaN(numericPaid) || numericPaid < 0) {
      setError("Geçerli bir ödeme tutarı girin.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(record, {
        amount_paid: numericPaid,
        payment_method: paymentMethod,
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ödeme kaydedilemedi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
        <div>
          <div className="text-xs text-slate-500">Tahakkuk Tutarı</div>
          <div className="font-semibold text-slate-900">{formatCurrency(record.amount_due)}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Yeni Kalan Borç</div>
          <div className="font-semibold text-rose-600">{formatCurrency(remaining)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">
            Ödenen Toplam Tutar (₺) *
          </label>
          <input
            type="number"
            min="0"
            step="10"
            value={amountPaid}
            onChange={(e) => setAmountPaid(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Ödeme Yöntemi</label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="havale_eft">Havale / EFT</option>
            <option value="nakit">Nakit</option>
            <option value="kredi_karti">Kredi Kartı</option>
            <option value="otomatik">Otomatik Ödeme</option>
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-700">Açıklama / Makbuz Notu</label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Dekont no, kısmi ödeme açıklaması vb."
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
        />
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={() => setAmountPaid(String(record.amount_due))}
          className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100"
        >
          Tamamını Doldur ({formatCurrency(record.amount_due)})
        </button>
        <div className="flex items-center gap-2">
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
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
          >
            {submitting ? "Kaydediliyor..." : "Tahsilatı Kaydet"}
          </button>
        </div>
      </div>
    </form>
  );
}

export function PaymentModal({ open, record, onClose, onSubmit }: PaymentModalProps) {
  if (!record) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Tahsilat / Ödeme Güncelle"
      subtitle={`${record.apartment.block} Blok • Daire ${record.apartment.door_number} — ${record.title}`}
    >
      {open ? (
        <PaymentForm
          key={record.id}
          record={record}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      ) : null}
    </Modal>
  );
}
