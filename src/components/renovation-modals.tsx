"use client";

import { useState } from "react";
import { FileUp } from "lucide-react";
import { formatCurrency, RENOVATION_CATEGORIES } from "@/lib/format";
import type {
  BuildingSettings,
  RenovationCategory,
  RenovationProjectInput,
  RenovationProjectWithDetails,
  RenovationQuoteInput,
} from "@/types/database";
import { Modal } from "./ui-modal";

interface ProjectModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: RenovationProjectInput) => Promise<void>;
}

function ProjectForm({ onClose, onSubmit }: Omit<ProjectModalProps, "open">) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<RenovationCategory>("cati_izolasyon");
  const [deadline, setDeadline] = useState("2026-12-30");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Tadilat başlığı zorunludur.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        title: title.trim(),
        category,
        description: description.trim() || null,
        voting_deadline: deadline || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tadilat projesi oluşturulamadı.");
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
        <label className="mb-1.5 block text-xs font-medium text-slate-700">Tadilat Başlığı *</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Örn: Dış Cephe Mantolama ve Boya Yenileme"
          required
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Kategori *</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as RenovationCategory)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
          >
            {RENOVATION_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">
            Oylama Bitiş Tarihi
          </label>
          <input
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-700">
          İş Tanımı / İhtiyaç Detayı
        </label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Tadilatın kapsamı, nedeni ve beklenen teknik detaylar..."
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
          {submitting ? "Oluşturuluyor..." : "Projeyi Başlat"}
        </button>
      </div>
    </form>
  );
}

export function RenovationProjectModal({ open, onClose, onSubmit }: ProjectModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Yeni Büyük Tadilat Projesi"
      subtitle="Sakinlerin oylaması için tadilat başlığını tanımlayın, ardından usta tekliflerini ekleyin."
    >
      {open ? <ProjectForm onClose={onClose} onSubmit={onSubmit} /> : null}
    </Modal>
  );
}

interface QuoteModalProps {
  open: boolean;
  project: RenovationProjectWithDetails | null;
  onClose: () => void;
  onSubmit: (input: RenovationQuoteInput) => Promise<void>;
}

function QuoteForm({
  project,
  onClose,
  onSubmit,
}: {
  project: RenovationProjectWithDetails;
  onClose: () => void;
  onSubmit: (input: RenovationQuoteInput) => Promise<void>;
}) {
  const [vendorName, setVendorName] = useState("");
  const [vendorPhone, setVendorPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [durationDays, setDurationDays] = useState("");
  const [warrantyMonths, setWarrantyMonths] = useState("24");
  const [scopeSummary, setScopeSummary] = useState("");
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!vendorName.trim()) {
      setError("Usta veya firma adı zorunludur.");
      return;
    }
    if (Number.isNaN(numAmount) || numAmount <= 0) {
      setError("Geçerli bir teklif tutarı girin.");
      return;
    }
    if (attachmentFile && attachmentFile.size > 10 * 1024 * 1024) {
      setError("Teklif belgesi en fazla 10 MB olabilir.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        project_id: project.id,
        vendor_name: vendorName.trim(),
        vendor_phone: vendorPhone.trim() || null,
        amount: numAmount,
        duration_days: durationDays.trim() ? Number(durationDays) : null,
        warranty_months: warrantyMonths.trim() ? Number(warrantyMonths) : null,
        scope_summary: scopeSummary.trim() || null,
        attachment_file: attachmentFile,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Teklif kaydedilemedi.");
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
          <label className="mb-1.5 block text-xs font-medium text-slate-700">
            Usta / Firma Adı *
          </label>
          <input
            type="text"
            value={vendorName}
            onChange={(e) => setVendorName(e.target.value)}
            placeholder="Örn: Yıldız Çatı Sistemleri"
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Telefon</label>
          <input
            type="tel"
            value={vendorPhone}
            onChange={(e) => setVendorPhone(e.target.value)}
            placeholder="05XX XXX XX XX"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">
            Teklif Tutarı (₺) *
          </label>
          <input
            type="number"
            min="1"
            step="100"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="95000"
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Süre (Gün)</label>
          <input
            type="number"
            min="1"
            value={durationDays}
            onChange={(e) => setDurationDays(e.target.value)}
            placeholder="7"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Garanti (Ay)</label>
          <input
            type="number"
            min="0"
            value={warrantyMonths}
            onChange={(e) => setWarrantyMonths(e.target.value)}
            placeholder="24"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-700">
          Teklif Kapsamı & Kullanılacak Malzeme
        </label>
        <textarea
          rows={3}
          value={scopeSummary}
          onChange={(e) => setScopeSummary(e.target.value)}
          placeholder="Malzeme markası, işçilik kapsamı, KDV ve iskele durumu..."
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-700">
          Yazılı Teklif Belgesi (PDF, PNG, JPG - İsteğe bağlı)
        </label>
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-3 text-sm text-slate-600 transition hover:border-emerald-400">
          <FileUp className="h-5 w-5 shrink-0 text-emerald-600" />
          <span className="truncate">
            {attachmentFile
              ? `${attachmentFile.name} (${Math.round(attachmentFile.size / 1024)} KB)`
              : "Teklif PDF veya fotoğrafını yükleyin"}
          </span>
          <input
            type="file"
            accept=".pdf,image/png,image/jpeg,image/webp"
            onChange={(e) => setAttachmentFile(e.target.files?.[0] ?? null)}
            className="hidden"
          />
        </label>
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
          {submitting ? "Ekleniyor..." : "Teklifi Ekle"}
        </button>
      </div>
    </form>
  );
}

export function RenovationQuoteModal({ open, project, onClose, onSubmit }: QuoteModalProps) {
  if (!project) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Usta / Firma Fiyat Teklifi Ekle"
      subtitle={project.title}
      maxWidthClass="max-w-xl"
    >
      {open ? (
        <QuoteForm key={project.id} project={project} onClose={onClose} onSubmit={onSubmit} />
      ) : null}
    </Modal>
  );
}

interface CompleteModalProps {
  open: boolean;
  project: RenovationProjectWithDetails | null;
  settings: BuildingSettings;
  apartmentCount: number;
  onClose: () => void;
  onSubmit: (
    project: RenovationProjectWithDetails,
    finalCost: number,
    shareAnonymously: boolean
  ) => Promise<void>;
}

function CompleteForm({
  project,
  settings,
  apartmentCount,
  onClose,
  onSubmit,
}: {
  project: RenovationProjectWithDetails;
  settings: BuildingSettings;
  apartmentCount: number;
  onClose: () => void;
  onSubmit: (
    project: RenovationProjectWithDetails,
    finalCost: number,
    shareAnonymously: boolean
  ) => Promise<void>;
}) {
  const winningQuote = project.quotes.find((q) => q.id === project.selected_quote_id);
  const [finalCost, setFinalCost] = useState(
    String(project.final_cost ?? winningQuote?.amount ?? project.quotes[0]?.amount ?? "")
  );
  const [shareAnonymously, setShareAnonymously] = useState(!project.shared_to_benchmark);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(finalCost);
    if (Number.isNaN(numeric) || numeric <= 0) {
      setError("Geçerli bir toplam maliyet girin.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(project, numeric, shareAnonymously);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "İşlem tamamlanamadı.");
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
        <label className="mb-1.5 block text-xs font-medium text-slate-700">
          Gerçekleşen Toplam Maliyet (₺) *
        </label>
        <input
          type="number"
          min="1"
          step="100"
          value={finalCost}
          onChange={(e) => setFinalCost(e.target.value)}
          required
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
        />
        {winningQuote ? (
          <p className="mt-1 text-xs text-slate-500">
            Seçilen teklif tutarı: {formatCurrency(winningQuote.amount)}
          </p>
        ) : null}
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs text-slate-700">
        <input
          type="checkbox"
          checked={shareAnonymously}
          disabled={project.shared_to_benchmark}
          onChange={(e) => setShareAnonymously(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-emerald-600"
        />
        <span>
          <strong className="block text-sm text-slate-900">
            Civar Apartman Kıyaslama Havuzuna Anonim Paylaş
          </strong>
          Apartman adınız veya özel bilgileriniz gizli kalır; yalnızca{" "}
          <strong>
            {settings.city} / {settings.district}
          </strong>{" "}
          konumu, <strong>{apartmentCount} daire</strong> ölçeği ve toplam harcama tutarı civar
          sitelerin maliyet kıyaslamasında görünür.
        </span>
      </label>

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
          {submitting ? "Kaydediliyor..." : "Tadilatı Tamamla"}
        </button>
      </div>
    </form>
  );
}

export function CompleteRenovationModal({
  open,
  project,
  settings,
  apartmentCount,
  onClose,
  onSubmit,
}: CompleteModalProps) {
  if (!project) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Tadilatı Tamamlandı Olarak İşaretle"
      subtitle={project.title}
    >
      {open ? (
        <CompleteForm
          key={project.id}
          project={project}
          settings={settings}
          apartmentCount={apartmentCount}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      ) : null}
    </Modal>
  );
}
