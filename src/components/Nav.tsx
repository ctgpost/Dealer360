"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/pos", label: "POS বিক্রয়" },
  { href: "/sales", label: "বিক্রয় তালিকা" },
  { href: "/entry", label: "Entry / Master" },
  { href: "/inventory", label: "Inventory (IMEI)" },
  { href: "/sr-retailer", label: "SR ও Retailer" },
  { href: "/targets", label: "টার্গেট" },
  { href: "/collection", label: "কালেকশন" },
  { href: "/returns", label: "Return" },
  { href: "/reports", label: "রিপোর্ট" },
];

export default function Nav() {
  const pathname = usePathname();
  return (
    <nav className="topnav" aria-label="প্রধান নেভিগেশন">
      <Link href="/" className="brand">Dealer360</Link>
      <div className="navlinks">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={pathname === l.href ? "navlink active" : "navlink"}
          >
            {l.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
