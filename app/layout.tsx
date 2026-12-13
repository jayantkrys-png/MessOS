import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { MessProvider } from "@/lib/store";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MessOS — Smart Hostel Mess Operations",
  description:
    "Opt-out RSVP headcount forecasting, macro transparency, inventory-gated student demand, and cost-neutral menu balancing.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-slate-50 text-slate-900 flex flex-col selection:bg-slate-900 selection:text-white">
        <MessProvider>{children}</MessProvider>
      </body>
    </html>
  );
}
