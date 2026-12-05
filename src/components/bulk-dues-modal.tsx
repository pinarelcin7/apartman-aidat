"use client";

import { useState } from "react";
import { TURKISH_MONTHS } from "@/lib/format";
import type { BulkDuesInput } from "@/types/database";
import { Modal } from "./ui-modal";

interface BulkDuesModalProps {
  open: boolean;
  periodYear: number;
  periodMonth: number;
  apartmentCount: number;
  onClose: () => void;
  onSubmit: (input: BulkDuesInput) => Promise<void>;
}

function BulkDuesForm({
  periodYear,
  periodMonth,
  apartmentCount,
  onClose,
  onSubmit,
}: Omit<BulkDuesModalProps, "open">) {
  const monthStr = String(periodMonth).padStart(2, "0");
  const [title, setTitle] = useState("Aylık Aidat");
  const [dueDate, setDueDate] = useState(`${periodYear}-${monthStr}-15`);
  const [useCustomAmount, setUseCustomAmount] = useState(false);
  const [overrideAmount, setOverrideAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueDate) {
      setError("Başlık ve son ödeme tarihi zorunludur.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        period_year: periodYear,
        period_month: periodMonth,
        title: title.trim(),
        due_date: dueDate,
        override_amount:
          useCustomAmount && overrideAmount.trim() !== "" ? Number(overrideAmount) : null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tahakkuk oluşturulamadı.");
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

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-700">Tahakkuk Başlığı *</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Örn: Aylık Aidat veya Yakıt Avansı"
          required
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-700">Son Ödeme Tarihi *</label>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          required
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
        <label className="flex cursor-pointer items-center justify-between text-sm font-medium text-slate-700">
          <span>Tüm dairelere sabit tutar uygula</span>
          <input
            type="checkbox"
            checked={useCustomAmount}
            onChange={(e) => setUseCustomAmount(e.target.checked)}
            className="h-4 w-4 accent-emerald-600"
          />
        </label>
        <p className="mt-1 text-xs text-slate-500">
          Kapalı bırakılırsa her daire için tanımlı standart aylık aidat tutarı kullanılır.
        </p>
        {useCustomAmount ? (
          <div className="mt-3">
            <input
              type="number"
              min="0"
              step="50"
              value={overrideAmount}
              onChange={(e) => setOverrideAmount(e.target.value)}
              placeholder="Sabit tutar (₺)"
              required
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500"
            />
          </div>
        ) : null}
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
          disabled={submitting || apartmentCount === 0}
          className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
        >
          {submitting ? "Oluşturuluyor..." : "Tahakkukları Oluştur"}
        </button>
      </div>
    </form>
  );
}

export function BulkDuesModal({
  open,
  periodYear,
  periodMonth,
  apartmentCount,
  onClose,
  onSubmit,
}: BulkDuesModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Toplu Dönem Aidatı Oluştur"
      subtitle={`${TURKISH_MONTHS[periodMonth - 1]} ${periodYear} dönemi için ${apartmentCount} daireye tahakkuk oluşturulur (mevcut kayıtlar korunur).`}
    >
      {open ? (
        <BulkDuesForm
          key={`${periodYear}-${periodMonth}`}
          periodYear={periodYear}
          periodMonth={periodMonth}
          apartmentCount={apartmentCount}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      ) : null}
    </Modal>
  );
}
