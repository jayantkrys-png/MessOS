import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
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
  title: "MessOS — Multi-Hostel Dining OS",
  description:
    "Opt-out RSVP headcount forecasting, Live Meal Pulse execution tracking, inventory-gated student demand, and cost-neutral menu balancing.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-canvas text-ink-primary flex flex-col selection:bg-forest selection:text-white">
        <ThemeProvider>
          <MessProvider>{children}</MessProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
