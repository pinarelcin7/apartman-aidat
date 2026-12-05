import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Apartman Aidat Yönetimi | Daire, Sakin ve Aidat Takibi",
  description:
    "Next.js ve Supabase tabanlı apartman daire, malik/kiracı sakin ve aylık aidat yönetim uygulaması.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 font-sans text-slate-900">{children}</body>
    </html>
  );
}
