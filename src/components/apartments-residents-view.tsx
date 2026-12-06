"use client";

import { useMemo, useState } from "react";
import {
  Building2,
  Edit3,
  Mail,
  Phone,
  Plus,
  Search,
  Star,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";
import { formatCurrency, formatDateTR, getRoleLabel } from "@/lib/format";
import type { Apartment, ApartmentWithResidents, Resident } from "@/types/database";

interface ApartmentsResidentsViewProps {
  apartments: ApartmentWithResidents[];
  isAdmin: boolean;
  onAddApartment: () => void;
  onEditApartment: (apartment: Apartment) => void;
  onDeleteApartment: (apartment: Apartment) => void;
  onAddResident: (apartmentId?: string) => void;
  onEditResident: (resident: Resident) => void;
  onDeactivateResident: (resident: Resident) => void;
  onDeleteResident: (resident: Resident) => void;
}

export function ApartmentsResidentsView({
  apartments,
  isAdmin,
  onAddApartment,
  onEditApartment,
  onDeleteApartment,
  onAddResident,
  onEditResident,
  onDeactivateResident,
  onDeleteResident,
}: ApartmentsResidentsViewProps) {
  const [search, setSearch] = useState("");
  const [blockFilter, setBlockFilter] = useState<string>("all");
  const [occupancyFilter, setOccupancyFilter] = useState<"all" | "occupied" | "empty">("all");
  const [showInactiveResidents, setShowInactiveResidents] = useState(false);

  const blocks = useMemo(() => {
    return Array.from(new Set(apartments.map((a) => a.block))).sort((a, b) =>
      a.localeCompare(b, "tr")
    );
  }, [apartments]);

  const filteredApartments = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("tr-TR");

    return apartments.filter((apt) => {
      if (blockFilter !== "all" && apt.block !== blockFilter) return false;
      if (occupancyFilter === "occupied" && !apt.is_occupied) return false;
      if (occupancyFilter === "empty" && apt.is_occupied) return false;

      if (!q) return true;

      const aptMatch =
        `${apt.block} blok daire ${apt.door_number}`.toLocaleLowerCase("tr-TR").includes(q) ||
        apt.door_number.toLocaleLowerCase("tr-TR").includes(q) ||
        apt.apartment_type.toLocaleLowerCase("tr-TR").includes(q);

      const residentMatch = apt.residents.some(
        (r) =>
          r.full_name.toLocaleLowerCase("tr-TR").includes(q) ||
          (r.phone ?? "").toLocaleLowerCase("tr-TR").includes(q) ||
          (r.email ?? "").toLocaleLowerCase("tr-TR").includes(q)
      );

      return aptMatch || residentMatch;
    });
  }, [apartments, search, blockFilter, occupancyFilter]);

  return (
    <div className="space-y-5">
      {/* Araç Çubuğu */}
      {isAdmin ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative min-w-[240px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Daire no, blok, sakin adı veya telefon ara..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <select
              value={blockFilter}
              onChange={(e) => setBlockFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-500"
            >
              <option value="all">Tüm Bloklar</option>
              {blocks.map((block) => (
                <option key={block} value={block}>
                  {block} Blok
                </option>
              ))}
            </select>

            <select
              value={occupancyFilter}
              onChange={(e) => setOccupancyFilter(e.target.value as "all" | "occupied" | "empty")}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-500"
            >
              <option value="all">Tüm Daireler</option>
              <option value="occupied">Sadece Dolu</option>
              <option value="empty">Sadece Boş</option>
            </select>

            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50">
              <input
                type="checkbox"
                checked={showInactiveResidents}
                onChange={(e) => setShowInactiveResidents(e.target.checked)}
                className="h-3.5 w-3.5 accent-emerald-600"
              />
              Eski sakinleri göster
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onAddResident()}
              disabled={apartments.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
            >
              <UserPlus className="h-4 w-4 text-emerald-600" />
              Sakin Ekle
            </button>
            <button
              type="button"
              onClick={onAddApartment}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Yeni Daire
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-xs text-slate-600 shadow-xs">
          Gizlilik gereği bu alanda yalnızca sizin hesabınıza atanmış daire ve sakin bilgileri
          görüntülenir. Diğer sakinlerin kişisel verileri ve borçları gizlidir.
        </div>
      )}

      {/* Daire Kartları */}
      {filteredApartments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Building2 className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-3 text-base font-semibold text-slate-800">
            {isAdmin
              ? "Gösterilecek daire bulunamadı"
              : "Hesabınıza henüz bir daire atanmamış"}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? "Arama kriterlerinizi temizleyin veya apartmana yeni bir daire ekleyin."
              : "Yöneticinizden Ayarlar & Yetkiler menüsü üzerinden hesabınızı dairenize bağlamasını isteyin."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {filteredApartments.map((apt) => {
            const visibleResidents = showInactiveResidents
              ? apt.residents
              : apt.residents.filter((r) => r.is_active);

            return (
              <div
                key={apt.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:border-slate-300"
              >
                <div>
                  {/* Üst Bilgi */}
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white">
                        {apt.block}-{apt.door_number}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-slate-900">
                            {apt.block} Blok • Daire {apt.door_number}
                          </h3>
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              apt.is_occupied
                                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
                                : "bg-slate-100 text-slate-600 ring-1 ring-slate-500/20"
                            }`}
                          >
                            {apt.is_occupied ? "Dolu" : "Boş"}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {apt.floor}. Kat • {apt.apartment_type}
                          {apt.area_sqm ? ` • ${apt.area_sqm} m²` : ""} • Arsa Payı:{" "}
                          {apt.share_ratio.toFixed(2)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-xs font-medium text-slate-400">Standart Aidat</div>
                      <div className="text-base font-bold text-slate-900">
                        {formatCurrency(apt.monthly_dues)}
                      </div>
                    </div>
                  </div>

                  {apt.notes ? (
                    <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      {apt.notes}
                    </p>
                  ) : null}

                  {/* Sakin Listesi */}
                  <div className="mt-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                        <Users className="h-3.5 w-3.5" />
                        Sakinler ({visibleResidents.length})
                      </span>
                      {isAdmin ? (
                        <button
                          type="button"
                          onClick={() => onAddResident(apt.id)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-emerald-700 transition hover:bg-emerald-50"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          Sakin Ekle
                        </button>
                      ) : null}
                    </div>

                    {visibleResidents.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 px-3.5 py-4 text-center text-xs text-slate-500">
                        Bu dairede kayıtlı aktif sakin bulunmuyor.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {visibleResidents.map((resident) => (
                          <div
                            key={resident.id}
                            className={`rounded-xl border p-3 transition ${
                              resident.is_active
                                ? "border-slate-200/80 bg-slate-50/50"
                                : "border-slate-200/60 bg-slate-100/60 opacity-70"
                            }`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-sm font-semibold text-slate-900">
                                    {resident.full_name}
                                  </span>
                                  <span
                                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${
                                      resident.role === "malik"
                                        ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20"
                                        : "bg-sky-50 text-sky-700 ring-1 ring-sky-600/20"
                                    }`}
                                  >
                                    {getRoleLabel(resident.role)}
                                  </span>
                                  {resident.is_primary_contact && resident.is_active ? (
                                    <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-amber-600/20">
                                      <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                                      Muhatap
                                    </span>
                                  ) : null}
                                  {!resident.is_active ? (
                                    <span className="inline-flex items-center rounded-md bg-slate-200 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                                      Ayrıldı
                                    </span>
                                  ) : null}
                                </div>

                                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                                  {resident.phone ? (
                                    <span className="inline-flex items-center gap-1">
                                      <Phone className="h-3 w-3 text-slate-400" />
                                      {resident.phone}
                                    </span>
                                  ) : null}
                                  {resident.email ? (
                                    <span className="inline-flex items-center gap-1">
                                      <Mail className="h-3 w-3 text-slate-400" />
                                      {resident.email}
                                    </span>
                                  ) : null}
                                  {resident.move_in_date ? (
                                    <span className="inline-flex items-center gap-1 text-slate-500">
                                      <UserCheck className="h-3 w-3 text-slate-400" />
                                      Giriş: {formatDateTR(resident.move_in_date)}
                                    </span>
                                  ) : null}
                                </div>
                              </div>

                              {isAdmin ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => onEditResident(resident)}
                                    className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white hover:text-slate-800"
                                    title="Sakini Düzenle"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </button>
                                  {resident.is_active ? (
                                    <button
                                      type="button"
                                      onClick={() => onDeactivateResident(resident)}
                                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-amber-50 hover:text-amber-700"
                                      title="Ayrıldı Olarak İşaretle"
                                    >
                                      <UserMinus className="h-3.5 w-3.5" />
                                    </button>
                                  ) : null}
                                  <button
                                    type="button"
                                    onClick={() => onDeleteResident(resident)}
                                    className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-700"
                                    title="Sakin Kaydını Sil"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ) : null}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Kart Alt İşlemler */}
                {isAdmin ? (
                  <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => onEditApartment(apt)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Daireyi Düzenle
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteApartment(apt)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Sil
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
