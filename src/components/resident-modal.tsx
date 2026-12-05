"use client";

import { useState } from "react";
import type { Apartment, Resident, ResidentInput, ResidentRole } from "@/types/database";
import { Modal } from "./ui-modal";

interface ResidentModalProps {
  open: boolean;
  apartments: Apartment[];
  resident: Resident | null;
  defaultApartmentId?: string;
  onClose: () => void;
  onSubmit: (input: ResidentInput) => Promise<void>;
}

function ResidentForm({
  apartments,
  resident,
  defaultApartmentId,
  onClose,
  onSubmit,
}: Omit<ResidentModalProps, "open">) {
  const [apartmentId, setApartmentId] = useState(
    resident?.apartment_id ?? defaultApartmentId ?? apartments[0]?.id ?? ""
  );
  const [fullName, setFullName] = useState(resident?.full_name ?? "");
  const [role, setRole] = useState<ResidentRole>(resident?.role ?? "malik");
  const [phone, setPhone] = useState(resident?.phone ?? "");
  const [email, setEmail] = useState(resident?.email ?? "");
  const [identityNo, setIdentityNo] = useState(resident?.identity_no ?? "");
  const [moveInDate, setMoveInDate] = useState(
    resident?.move_in_date ?? new Date().toISOString().slice(0, 10)
  );
  const [moveOutDate, setMoveOutDate] = useState(resident?.move_out_date ?? "");
  const [isActive, setIsActive] = useState(resident?.is_active ?? true);
  const [isPrimaryContact, setIsPrimaryContact] = useState(
    resident?.is_primary_contact ?? true
  );
  const [notes, setNotes] = useState(resident?.notes ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apartmentId) {
      setError("Lütfen bir daire seçin.");
      return;
    }
    if (!fullName.trim()) {
      setError("Ad soyad zorunludur.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        apartment_id: apartmentId,
        full_name: fullName.trim(),
        role,
        phone: phone.trim() || null,
        email: email.trim() || null,
        identity_no: identityNo.trim() || null,
        move_in_date: moveInDate || null,
        move_out_date: moveOutDate || null,
        is_active: isActive,
        is_primary_contact: isActive ? isPrimaryContact : false,
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sakin kaydedilemedi.");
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Daire *</label>
          <select
            value={apartmentId}
            onChange={(e) => setApartmentId(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          >
            {apartments.map((apt) => (
              <option key={apt.id} value={apt.id}>
                {apt.block} Blok • Daire {apt.door_number} ({apt.floor}. Kat)
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Rol *</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as ResidentRole)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="malik">Malik (Ev Sahibi)</option>
            <option value="kiraci">Kiracı</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Ad Soyad *</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Örn: Mehmet Demir"
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Telefon</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="05XX XXX XX XX"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">E-posta</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ornek@eposta.com"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">
            Kimlik Son 4 Hane (Opsiyonel)
          </label>
          <input
            type="text"
            maxLength={11}
            value={identityNo}
            onChange={(e) => setIdentityNo(e.target.value)}
            placeholder="Örn: 4821"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">
            Taşınma / Başlangıç Tarihi
          </label>
          <input
            type="date"
            value={moveInDate}
            onChange={(e) => setMoveInDate(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">
            Ayrılma Tarihi (Varsa)
          </label>
          <input
            type="date"
            value={moveOutDate}
            onChange={(e) => {
              setMoveOutDate(e.target.value);
              if (e.target.value) setIsActive(false);
            }}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50">
          <span>Aktif Sakin</span>
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 accent-emerald-600"
          />
        </label>
        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50">
          <span>Birincil İletişim / Aidat Muhatabı</span>
          <input
            type="checkbox"
            checked={isPrimaryContact}
            disabled={!isActive}
            onChange={(e) => setIsPrimaryContact(e.target.checked)}
            className="h-4 w-4 accent-emerald-600 disabled:opacity-40"
          />
        </label>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-700">Notlar</label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="İletişim tercihi, vekalet veya özel not..."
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
          {submitting ? "Kaydediliyor..." : resident ? "Güncelle" : "Sakini Kaydet"}
        </button>
      </div>
    </form>
  );
}

export function ResidentModal({
  open,
  apartments,
  resident,
  defaultApartmentId,
  onClose,
  onSubmit,
}: ResidentModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={resident ? "Sakin Bilgilerini Düzenle" : "Yeni Sakin Ekle"}
      subtitle="Malik (ev sahibi) veya kiracı bilgilerini daireye bağlayın."
    >
      {open ? (
        <ResidentForm
          key={`${resident?.id ?? "new-resident"}-${defaultApartmentId ?? "none"}`}
          apartments={apartments}
          resident={resident}
          defaultApartmentId={defaultApartmentId}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      ) : null}
    </Modal>
  );
}
