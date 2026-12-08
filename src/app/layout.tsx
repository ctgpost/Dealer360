import type { Metadata } from "next";
import type { ReactNode } from "react";
import Nav from "@/components/Nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dealer360",
  description:
    "মোবাইল ডিলার হাউসের IMEI-ভিত্তিক Dealer Management ও Profit Intelligence সিস্টেম",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="bn">
      <body>
        <Nav />
        {children}
      </body>
    </html>
  );
}
