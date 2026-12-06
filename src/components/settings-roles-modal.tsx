"use client";

import { useState } from "react";
import { Building, Shield } from "lucide-react";
import type {
  Apartment,
  AppUserRole,
  BuildingSettings,
  BuildingSettingsInput,
  UserProfile,
} from "@/types/database";
import { Modal } from "./ui-modal";

interface SettingsRolesModalProps {
  open: boolean;
  settings: BuildingSettings;
  profiles: UserProfile[];
  apartments: Apartment[];
  currentUserId?: string | null;
  onClose: () => void;
  onSaveSettings: (input: BuildingSettingsInput) => Promise<void>;
  onSaveUserRole: (
    userId: string,
    role: AppUserRole,
    apartmentId: string | null,
    fullName: string | null
  ) => Promise<void>;
}

function SettingsRolesForm({
  settings,
  profiles,
  apartments,
  currentUserId,
  onClose,
  onSaveSettings,
  onSaveUserRole,
}: Omit<SettingsRolesModalProps, "open">) {
  const [buildingName, setBuildingName] = useState(settings.building_name);
  const [city, setCity] = useState(settings.city);
  const [district, setDistrict] = useState(settings.district);
  const [openingBalance, setOpeningBalance] = useState(String(settings.opening_balance));
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingUserId, setSavingUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSaveBuilding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setError(null);
    setInfo(null);
    try {
      await onSaveSettings({
        building_name: buildingName.trim() || "Apartmanım",
        city: city.trim() || "İstanbul",
        district: district.trim() || "Merkez",
        opening_balance: Number(openingBalance) || 0,
      });
      setInfo("Apartman bilgileri ve kasa açılış bakiyesi kaydedildi.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ayarlar kaydedilemedi.");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRoleChange = async (profile: UserProfile, nextRole: AppUserRole) => {
    setSavingUserId(profile.user_id);
    setError(null);
    setInfo(null);
    try {
      await onSaveUserRole(profile.user_id, nextRole, profile.apartment_id, profile.full_name);
      setInfo(`${profile.email} rolü güncellendi.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rol güncellenemedi.");
    } finally {
      setSavingUserId(null);
    }
  };

  const handleApartmentChange = async (profile: UserProfile, aptId: string) => {
    setSavingUserId(profile.user_id);
    setError(null);
    setInfo(null);
    try {
      await onSaveUserRole(profile.user_id, profile.role, aptId || null, profile.full_name);
      setInfo(`${profile.email} dairesi güncellendi.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Daire eşleştirilemedi.");
    } finally {
      setSavingUserId(null);
    }
  };

  return (
    <div className="space-y-6">
      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      ) : null}
      {info ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
          {info}
        </div>
      ) : null}

      {/* Apartman Bilgileri */}
      <form
        onSubmit={handleSaveBuilding}
        className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Building className="h-4 w-4 text-emerald-600" />
          Apartman Profili, Konum & Açılış Kasası
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Apartman / Site Adı</label>
            <input
              type="text"
              value={buildingName}
              onChange={(e) => setBuildingName(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Devreden Kasa Açılış Bakiyesi (₺)
            </label>
            <input
              type="number"
              step="0.01"
              value={openingBalance}
              onChange={(e) => setOpeningBalance(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">İl</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Örn: İstanbul"
              required
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">İlçe / Semt</label>
            <input
              type="text"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="Örn: Kadıköy"
              required
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingSettings}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
          >
            {savingSettings ? "Kaydediliyor..." : "Apartman Ayarlarını Kaydet"}
          </button>
        </div>
      </form>

      {/* Kullanıcı Rolleri */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Shield className="h-4 w-4 text-emerald-600" />
          Kullanıcı Yetkileri ({profiles.length})
        </div>
        <p className="text-xs text-slate-500">
          <strong>Yönetici</strong> tüm verileri ve faturaları yönetebilir;{" "}
          <strong>Apartman Sakini</strong> kasa, fatura ve aidat bilgilerini salt okunur
          inceler (2. fazda tadilat tekliflerine oy verir).
        </p>

        {profiles.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
            Kullanıcılar ilk kez giriş yaptıklarında otomatik olarak burada listelenir.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {profiles.map((prof) => {
              const isSelf = prof.user_id === currentUserId;
              return (
                <div
                  key={prof.user_id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="text-sm font-medium text-slate-900">
                      {prof.full_name || prof.email}
                      {isSelf ? (
                        <span className="ml-2 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">
                          Siz
                        </span>
                      ) : null}
                    </div>
                    <div className="text-xs text-slate-500">{prof.email}</div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={prof.apartment_id ?? ""}
                      disabled={savingUserId === prof.user_id}
                      onChange={(e) => handleApartmentChange(prof, e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none"
                    >
                      <option value="">Daire Seçilmedi</option>
                      {apartments.map((apt) => (
                        <option key={apt.id} value={apt.id}>
                          {apt.block}-{apt.door_number}
                        </option>
                      ))}
                    </select>

                    <select
                      value={prof.role}
                      disabled={savingUserId === prof.user_id || isSelf}
                      onChange={(e) => handleRoleChange(prof, e.target.value as AppUserRole)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none disabled:opacity-60"
                    >
                      <option value="yonetici">Yönetici</option>
                      <option value="sakin">Apartman Sakini</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex justify-end border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
        >
          Kapat
        </button>
      </div>
    </div>
  );
}

export function SettingsRolesModal({
  open,
  settings,
  profiles,
  apartments,
  currentUserId,
  onClose,
  onSaveSettings,
  onSaveUserRole,
}: SettingsRolesModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Apartman Ayarları & Yetki Yönetimi"
      subtitle="Konum, devreden kasa bakiyesi ve kullanıcı rollerini düzenleyin."
      maxWidthClass="max-w-2xl"
    >
      {open ? (
        <SettingsRolesForm
          key={`${settings.updated_at}-${profiles.length}`}
          settings={settings}
          profiles={profiles}
          apartments={apartments}
          currentUserId={currentUserId}
          onClose={onClose}
          onSaveSettings={onSaveSettings}
          onSaveUserRole={onSaveUserRole}
        />
      ) : null}
    </Modal>
  );
}
