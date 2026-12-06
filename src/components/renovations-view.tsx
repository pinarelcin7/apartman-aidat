"use client";

import { useMemo, useState } from "react";
import {
  Award,
  Check,
  Clock,
  FileText,
  Hammer,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Vote,
} from "lucide-react";
import { getQuoteAttachmentUrl } from "@/lib/apartman-service";
import {
  formatCurrency,
  formatDateTR,
  getRenovationCategoryLabel,
  getRenovationStatusMeta,
  RENOVATION_CATEGORIES,
} from "@/lib/format";
import type {
  BuildingSettings,
  RegionalBenchmark,
  RenovationCategory,
  RenovationProjectWithDetails,
  RenovationQuote,
} from "@/types/database";

interface RenovationsViewProps {
  projects: RenovationProjectWithDetails[];
  benchmarks: RegionalBenchmark[];
  settings: BuildingSettings;
  isAdmin: boolean;
  onOpenNewProject: () => void;
  onOpenAddQuote: (project: RenovationProjectWithDetails) => void;
  onVoteQuote: (projectId: string, quoteId: string) => Promise<void>;
  onSelectWinner: (projectId: string, quoteId: string) => Promise<void>;
  onOpenCompleteProject: (project: RenovationProjectWithDetails) => void;
  onDeleteProject: (project: RenovationProjectWithDetails) => void;
  onDeleteQuote: (quote: RenovationQuote) => void;
  onNotifyError: (message: string) => void;
}

export function RenovationsView({
  projects,
  benchmarks,
  settings,
  isAdmin,
  onOpenNewProject,
  onOpenAddQuote,
  onVoteQuote,
  onSelectWinner,
  onOpenCompleteProject,
  onDeleteProject,
  onDeleteQuote,
  onNotifyError,
}: RenovationsViewProps) {
  const [regionScope, setRegionScope] = useState<"district" | "city" | "all">("all");
  const [benchCategory, setBenchCategory] = useState<"all" | RenovationCategory>("all");
  const [votingQuoteId, setVotingQuoteId] = useState<string | null>(null);
  const [openingQuoteId, setOpeningQuoteId] = useState<string | null>(null);

  const filteredBenchmarks = useMemo(() => {
    return benchmarks.filter((b) => {
      if (benchCategory !== "all" && b.category !== benchCategory) return false;
      if (regionScope === "district") {
        return (
          b.city.toLocaleLowerCase("tr-TR") === settings.city.toLocaleLowerCase("tr-TR") &&
          b.district.toLocaleLowerCase("tr-TR") === settings.district.toLocaleLowerCase("tr-TR")
        );
      }
      if (regionScope === "city") {
        return b.city.toLocaleLowerCase("tr-TR") === settings.city.toLocaleLowerCase("tr-TR");
      }
      return true;
    });
  }, [benchmarks, benchCategory, regionScope, settings.city, settings.district]);

  const handleVote = async (projectId: string, quoteId: string) => {
    setVotingQuoteId(quoteId);
    try {
      await onVoteQuote(projectId, quoteId);
    } catch (err) {
      onNotifyError(err instanceof Error ? err.message : "Oyunuz kaydedilemedi.");
    } finally {
      setVotingQuoteId(null);
    }
  };

  const handleOpenAttachment = async (quote: RenovationQuote) => {
    setOpeningQuoteId(quote.id);
    try {
      const url = await getQuoteAttachmentUrl(quote);
      if (!url) {
        onNotifyError("Teklif belgesi bulunamadı.");
        return;
      }
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      onNotifyError(err instanceof Error ? err.message : "Teklif belgesi açılamadı.");
    } finally {
      setOpeningQuoteId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* BÖLÜM 1: Tadilat Projeleri ve Usta Teklifleri Oylaması */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Büyük Tadilatlar & Usta Teklifleri Oylaması
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Yönetimin yüklediği usta fiyat tekliflerini inceleyin, civar harcamalarla kıyaslayın
              ve apartman sakini olarak tercihinize oy verin.
            </p>
          </div>
          {isAdmin ? (
            <button
              type="button"
              onClick={onOpenNewProject}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Yeni Tadilat Projesi
            </button>
          ) : null}
        </div>

        {projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Hammer className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-base font-semibold text-slate-800">
              Henüz büyük tadilat projesi açılmamış
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {isAdmin
                ? '"Yeni Tadilat Projesi" ile çatı, dış cephe, asansör gibi işler için çoklu usta teklifi toplayabilirsiniz.'
                : "Yönetim yeni bir tadilat oylaması başlattığında teklifler burada listelenir."}
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {projects.map((project) => {
              const statusMeta = getRenovationStatusMeta(project.status);
              const categoryMatches = benchmarks.filter((b) => b.category === project.category);
              const localMatches = categoryMatches.filter(
                (b) => b.city.toLocaleLowerCase("tr-TR") === settings.city.toLocaleLowerCase("tr-TR")
              );
              const benchmarkSource = localMatches.length > 0 ? localMatches : categoryMatches;
              const avgTotalBenchmark =
                benchmarkSource.length > 0
                  ? benchmarkSource.reduce((s, b) => s + b.total_cost, 0) / benchmarkSource.length
                  : null;
              const avgPerAptBenchmark =
                benchmarkSource.length > 0
                  ? benchmarkSource.reduce((s, b) => s + b.total_cost / b.apartment_count, 0) /
                    benchmarkSource.length
                  : null;

              const lowestQuote =
                project.quotes.length > 0
                  ? Math.min(...project.quotes.map((q) => q.amount))
                  : null;

              return (
                <div
                  key={project.id}
                  className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
                >
                  {/* Proje Üst Başlığı */}
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-slate-900">{project.title}</h3>
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                          {getRenovationCategoryLabel(project.category)}
                        </span>
                      </div>
                      {project.description ? (
                        <p className="max-w-3xl text-sm text-slate-600">{project.description}</p>
                      ) : null}
                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Vote className="h-3.5 w-3.5 text-indigo-600" />
                          Toplam {project.totalVotes} sakin oyu
                        </span>
                        {project.voting_deadline ? (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            Son oylama: {formatDateTR(project.voting_deadline)}
                          </span>
                        ) : null}
                        {project.final_cost !== null ? (
                          <span className="font-semibold text-emerald-700">
                            Kesin Maliyet: {formatCurrency(project.final_cost)}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {isAdmin ? (
                      <div className="flex flex-wrap items-center gap-2">
                        {project.status === "oylamada" || project.status === "onaylandi" ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onOpenAddQuote(project)}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                            >
                              <Plus className="h-3.5 w-3.5 text-emerald-600" />
                              Usta Teklifi Ekle
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenCompleteProject(project)}
                              className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Tamamlandı İşaretle
                            </button>
                          </>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => onDeleteProject(project)}
                          className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                          title="Projeyi Sil"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ) : null}
                  </div>

                  {/* Civar Harcama Kıyaslama Özet Bandı */}
                  {avgTotalBenchmark !== null ? (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200/80 bg-sky-50/70 px-4 py-3 text-xs text-sky-950">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 shrink-0 text-sky-700" />
                        <span>
                          <strong>
                            {localMatches.length > 0 ? settings.city : "Genel"} Civar Kıyaslaması (
                            {getRenovationCategoryLabel(project.category)}):
                          </strong>{" "}
                          Benzer {benchmarkSource.length} sitede ortalama toplam harcama{" "}
                          <strong>{formatCurrency(avgTotalBenchmark)}</strong>
                          {avgPerAptBenchmark
                            ? ` (daire başı ort. ${formatCurrency(avgPerAptBenchmark)})`
                            : ""}
                          .
                        </span>
                      </div>
                      {lowestQuote !== null ? (
                        <span className="rounded-lg bg-white px-2.5 py-1 font-semibold text-sky-900 ring-1 ring-sky-200">
                          En düşük teklifimiz: {formatCurrency(lowestQuote)}
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  {/* Teklif Kartları */}
                  <div className="mt-4">
                    {project.quotes.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                        Bu proje için henüz usta fiyat teklifi eklenmemiş.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                        {project.quotes.map((quote) => {
                          const votePct =
                            project.totalVotes > 0
                              ? Math.round((quote.voteCount / project.totalVotes) * 100)
                              : 0;
                          const isWinner = project.selected_quote_id === quote.id;

                          return (
                            <div
                              key={quote.id}
                              className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                                isWinner
                                  ? "border-emerald-400 bg-emerald-50/40 ring-1 ring-emerald-500/20"
                                  : quote.isUserVote
                                    ? "border-indigo-300 bg-indigo-50/30"
                                    : "border-slate-200 bg-slate-50/50"
                              }`}
                            >
                              <div className="space-y-3">
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <h4 className="font-bold text-slate-900">
                                      {quote.vendor_name}
                                    </h4>
                                    {quote.vendor_phone ? (
                                      <div className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500">
                                        <Phone className="h-3 w-3" />
                                        {quote.vendor_phone}
                                      </div>
                                    ) : null}
                                  </div>
                                  {isWinner ? (
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                                      <Award className="h-3 w-3" />
                                      Seçilen Usta
                                    </span>
                                  ) : null}
                                </div>

                                <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200/80">
                                  <div className="text-xs text-slate-400">Teklif Tutarı</div>
                                  <div className="text-xl font-extrabold text-slate-900">
                                    {formatCurrency(quote.amount)}
                                  </div>
                                  <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-600">
                                    {quote.duration_days ? (
                                      <span>Süre: {quote.duration_days} gün</span>
                                    ) : null}
                                    {quote.warranty_months !== null ? (
                                      <span className="inline-flex items-center gap-1">
                                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                                        Garanti: {quote.warranty_months} ay
                                      </span>
                                    ) : null}
                                  </div>
                                </div>

                                {quote.scope_summary ? (
                                  <p className="text-xs leading-relaxed text-slate-600">
                                    {quote.scope_summary}
                                  </p>
                                ) : null}

                                {quote.attachment_path ? (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenAttachment(quote)}
                                    disabled={openingQuoteId === quote.id}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-50"
                                  >
                                    <FileText className="h-3.5 w-3.5" />
                                    {openingQuoteId === quote.id
                                      ? "Açılıyor..."
                                      : quote.attachment_name ?? "Teklif Belgesini Gör"}
                                  </button>
                                ) : null}
                              </div>

                              <div className="mt-4 space-y-2.5 border-t border-slate-200/70 pt-3">
                                {/* Oy Çubuğu */}
                                <div>
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="font-medium text-slate-600">
                                      {quote.voteCount} oy
                                    </span>
                                    <span className="font-semibold text-slate-800">%{votePct}</span>
                                  </div>
                                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                                    <div
                                      className={`h-full rounded-full transition-all ${
                                        isWinner ? "bg-emerald-600" : "bg-indigo-600"
                                      }`}
                                      style={{ width: `${votePct}%` }}
                                    />
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  {project.status === "oylamada" ? (
                                    <button
                                      type="button"
                                      onClick={() => handleVote(project.id, quote.id)}
                                      disabled={votingQuoteId === quote.id}
                                      className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                                        quote.isUserVote
                                          ? "bg-indigo-600 text-white"
                                          : "border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50"
                                      }`}
                                    >
                                      {votingQuoteId === quote.id
                                        ? "Kaydediliyor..."
                                        : quote.isUserVote
                                          ? "Seçiminiz ✓"
                                          : "Bu Teklifi Seç"}
                                    </button>
                                  ) : null}

                                  {isAdmin &&
                                  project.status === "oylamada" &&
                                  project.selected_quote_id !== quote.id ? (
                                    <button
                                      type="button"
                                      onClick={() => onSelectWinner(project.id, quote.id)}
                                      className="rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                                      title="Bu teklifi kazanan olarak onayla"
                                    >
                                      Onayla
                                    </button>
                                  ) : null}

                                  {isAdmin ? (
                                    <button
                                      type="button"
                                      onClick={() => onDeleteQuote(quote)}
                                      className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                      title="Teklifi Sil"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  ) : null}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* BÖLÜM 2: Civar Site ve Apartman Harcama Kıyaslaması */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Civardaki Diğer Site & Apartman Tadilat Harcamaları
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Uygulamayı kullanan diğer apartmanların benzer tadilatlara ne kadar harcadığını
              anonim olarak inceleyin.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={regionScope}
              onChange={(e) => setRegionScope(e.target.value as "district" | "city" | "all")}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500"
            >
              <option value="all">Tüm Bölgeler</option>
              <option value="city">Sadece {settings.city} İli</option>
              <option value="district">
                Sadece {settings.district} İlçesi
              </option>
            </select>

            <select
              value={benchCategory}
              onChange={(e) => setBenchCategory(e.target.value as "all" | RenovationCategory)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500"
            >
              <option value="all">Tüm Tadilat Kategorileri</option>
              {RENOVATION_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredBenchmarks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            Seçtiğiniz bölge/kategori için henüz kıyaslama kaydı yok. Bölge filtresini &ldquo;Tüm
            Bölgeler&rdquo; olarak genişletebilirsiniz.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3.5">Konum</th>
                    <th className="px-4 py-3.5">Kategori</th>
                    <th className="px-4 py-3.5">Yapılan Tadilat</th>
                    <th className="px-4 py-3.5 text-center">Ölçek</th>
                    <th className="px-4 py-3.5 text-right">Toplam Harcama</th>
                    <th className="px-4 py-3.5 text-right">Daire Başı Ort.</th>
                    <th className="px-4 py-3.5 text-right">Yıl</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBenchmarks.map((item) => (
                    <tr key={item.id} className="transition hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                          <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                          {item.district}, {item.city}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                          {getRenovationCategoryLabel(item.category)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">{item.work_title}</div>
                        {item.notes ? (
                          <div className="text-xs text-slate-500">{item.notes}</div>
                        ) : null}
                      </td>
                      <td className="px-4 py-3.5 text-center text-xs text-slate-600">
                        {item.apartment_count} daire
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-slate-900">
                        {formatCurrency(item.total_cost)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-emerald-700">
                        {formatCurrency(item.total_cost / Math.max(1, item.apartment_count))}
                      </td>
                      <td className="px-4 py-3.5 text-right text-xs text-slate-500">
                        {item.completed_year}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
