"use client";

import { Database, ExternalLink, Terminal } from "lucide-react";
import { Modal } from "./ui-modal";

interface SupabaseSetupModalProps {
  open: boolean;
  mode: "supabase" | "demo";
  onClose: () => void;
}

export function SupabaseSetupModal({ open, mode, onClose }: SupabaseSetupModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Supabase Veritabanı Bağlantısı"
      subtitle={
        mode === "supabase"
          ? "Uygulama şu anda canlı Supabase PostgreSQL veritabanına bağlı."
          : "Şu anda yerel tarayıcı önizleme (Demo) modundasınız. Kalıcı veritabanı için adımları izleyin."
      }
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4 text-sm text-slate-700">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <Database className="h-4 w-4 text-emerald-600" />
            1. Supabase Projesi ve Tabloları Oluşturun
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Supabase Dashboard üzerinden <strong>SQL Editor</strong> bölümünü açın ve proje
            kökündeki{" "}
            <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[11px]">
              supabase/migrations/001_initial_schema.sql
            </code>{" "}
            dosyasının içeriğini çalıştırın. İsterseniz örnek veriler için{" "}
            <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[11px]">
              supabase/seed.sql
            </code>{" "}
            dosyasını da çalıştırabilirsiniz.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <Terminal className="h-4 w-4 text-emerald-600" />
            2. Ortam Değişkenlerini (.env.local) Ekleyin
          </div>
          <p className="mt-1.5 text-xs text-slate-600">
            Proje kök dizininde{" "}
            <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[11px]">
              .env.local
            </code>{" "}
            dosyası oluşturup Supabase Project Settings &rarr; API anahtarlarınızı girin:
          </p>
          <pre className="mt-2.5 overflow-x-auto rounded-xl bg-slate-900 p-3 font-mono text-xs text-emerald-300">
{`NEXT_PUBLIC_SUPABASE_URL=https://PROJE-ID.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=SUPABASE_ANON_KEY`}
          </pre>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <ExternalLink className="h-3.5 w-3.5" />
            Değişiklik sonrası geliştirme sunucusunu yeniden başlatın.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
          >
            Anladım
          </button>
        </div>
      </div>
    </Modal>
  );
}
