import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "بوابة التواصل",
  description: "صفحة تواصل آمنة بموافقة الزائر"
};

export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}