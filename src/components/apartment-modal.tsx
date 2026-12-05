"use client";

import { useState } from "react";
import type { Apartment, ApartmentInput } from "@/types/database";
import { Modal } from "./ui-modal";

interface ApartmentModalProps {
  open: boolean;
  apartment: Apartment | null;
  onClose: () => void;
  onSubmit: (input: ApartmentInput) => Promise<void>;
}

const APARTMENT_TYPES = ["1+0 (Stüdyo)", "1+1", "2+1", "3+1", "4+1", "Dubleks", "Dükkan"];

function ApartmentForm({
  apartment,
  onClose,
  onSubmit,
}: Omit<ApartmentModalProps, "open">) {
  const [block, setBlock] = useState(apartment?.block ?? "A");
  const [floor, setFloor] = useState(apartment ? String(apartment.floor) : "1");
  const [doorNumber, setDoorNumber] = useState(apartment?.door_number ?? "");
  const [apartmentType, setApartmentType] = useState(apartment?.apartment_type ?? "3+1");
  const [areaSqm, setAreaSqm] = useState(
    apartment && apartment.area_sqm !== null ? String(apartment.area_sqm) : ""
  );
  const [shareRatio, setShareRatio] = useState(
    apartment ? String(apartment.share_ratio) : "1.00"
  );
  const [monthlyDues, setMonthlyDues] = useState(
    apartment ? String(apartment.monthly_dues) : "1500"
  );
  const [isOccupied, setIsOccupied] = useState(apartment?.is_occupied ?? true);
  const [notes, setNotes] = useState(apartment?.notes ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!block.trim() || !doorNumber.trim()) {
      setError("Blok ve daire numarası zorunludur.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        block: block.trim().toUpperCase(),
        floor: Number(floor) || 0,
        door_number: doorNumber.trim(),
        apartment_type: apartmentType,
        area_sqm: areaSqm.trim() ? Number(areaSqm) : null,
        share_ratio: Number(shareRatio) || 1,
        monthly_dues: Number(monthlyDues) || 0,
        is_occupied: isOccupied,
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Daire kaydedilemedi.");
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Blok *</label>
          <input
            type="text"
            value={block}
            onChange={(e) => setBlock(e.target.value)}
            placeholder="A"
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Kat *</label>
          <input
            type="number"
            value={floor}
            onChange={(e) => setFloor(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Daire No *</label>
          <input
            type="text"
            value={doorNumber}
            onChange={(e) => setDoorNumber(e.target.value)}
            placeholder="1"
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Daire Tipi</label>
          <select
            value={apartmentType}
            onChange={(e) => setApartmentType(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          >
            {APARTMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Alan (m²)</label>
          <input
            type="number"
            min="0"
            step="0.5"
            value={areaSqm}
            onChange={(e) => setAreaSqm(e.target.value)}
            placeholder="120"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Arsa Payı</label>
          <input
            type="number"
            min="0.1"
            step="0.05"
            value={shareRatio}
            onChange={(e) => setShareRatio(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">
            Aylık Standart Aidat (₺) *
          </label>
          <input
            type="number"
            min="0"
            step="50"
            value={monthlyDues}
            onChange={(e) => setMonthlyDues(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <div className="flex items-end">
          <label className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-700 transition hover:bg-slate-50">
            <span>Daire Durumu: {isOccupied ? "Dolu" : "Boş"}</span>
            <input
              type="checkbox"
              checked={isOccupied}
              onChange={(e) => setIsOccupied(e.target.checked)}
              className="h-4 w-4 accent-emerald-600"
            />
          </label>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-700">Notlar</label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Örn: Köşe cephe, otopark hakkı var..."
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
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
          className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
        >
          {submitting ? "Kaydediliyor..." : apartment ? "Güncelle" : "Daireyi Kaydet"}
        </button>
      </div>
    </form>
  );
}

export function ApartmentModal({ open, apartment, onClose, onSubmit }: ApartmentModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={apartment ? "Daireyi Düzenle" : "Yeni Daire Ekle"}
      subtitle={
        apartment
          ? `${apartment.block} Blok • Daire ${apartment.door_number}`
          : "Apartmana yeni bir bağımsız bölüm tanımlayın."
      }
    >
      {open ? (
        <ApartmentForm
          key={apartment?.id ?? "new-apartment"}
          apartment={apartment}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      ) : null}
    </Modal>
  );
}
