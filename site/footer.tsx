import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { Facebook, Instagram, Youtube, Linkedin, Music2, MapPin, Phone, Mail } from "lucide-react";

const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Customer",
    links: [
      { label: "Order Food", href: "/order" },
      { label: "Restaurants", href: "/customers" },
      { label: "Offers", href: "/customers" },
      { label: "Foodailo Points", href: "/customers#rewards" },
      { label: "Help", href: "/contact" },
    ],
  },
  {
    title: "Restaurant",
    links: [
      { label: "Restaurant Registration", href: "/register/restaurant" },
      { label: "Restaurant SaaS", href: "/restaurants" },
      { label: "Restaurant Growth", href: "/restaurants#growth" },
      { label: "QR Ordering", href: "/restaurants#qr" },
      { label: "Pricing", href: "/pricing" },
    ],
  },
  {
    title: "Rider",
    links: [
      { label: "Become a Rider", href: "/riders" },
      { label: "Rider Login", href: "/login" },
      { label: "Earnings", href: "/riders#payout" },
      { label: "Help", href: "/contact" },
    ],
  },
  {
    title: "Business",
    links: [
      { label: "Foodailo Corporate", href: "/corporate" },
      { label: "Corporate Login", href: "/login" },
      { label: "Enterprise", href: "/corporate#enterprise" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Careers", href: "/about#careers" },
      { label: "Contact", href: "/contact" },
      { label: "Blog", href: "/features" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms", href: "/about#terms" },
      { label: "Privacy", href: "/about#privacy" },
      { label: "Refund Policy", href: "/about#refund" },
      { label: "Partner Agreement", href: "/about#terms" },
    ],
  },
];

const SOCIALS = [
  { label: "Facebook", icon: Facebook },
  { label: "Instagram", icon: Instagram },
  { label: "TikTok", icon: Music2 },
  { label: "YouTube", icon: Youtube },
  { label: "LinkedIn", icon: Linkedin },
];

export function Footer() {
  return (
    <footer className="bg-ink-900 text-ink-300">
      <div className="container-x py-16">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_2fr]">
          <div>
            <Logo dark size="lg" />
            <p className="mt-4 font-display text-lg font-semibold text-white">More Than Food Delivery.</p>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-400">
              Order food. Grow restaurants. Power local food businesses across Nepal.
            </p>
            <div className="mt-6 space-y-2 text-sm text-ink-400">
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-brand-500" /> Lalitpur, Nepal
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-brand-500" /> +977 9800-000-000
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-brand-500" /> hello@foodailo.test
              </p>
            </div>
            <div className="mt-6 flex gap-3">
              {SOCIALS.map((s) => (
                <a
                  key={s.label}
                  href="/contact"
                  aria-label={s.label}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-ink-800 text-ink-400 transition-colors hover:border-brand-500 hover:text-brand-500"
                >
                  <s.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink-200">{col.title}</h3>
                <ul className="space-y-2">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link href={l.href} className="text-sm text-ink-400 transition-colors hover:text-brand-400">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-ink-800">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-5 text-xs text-ink-400 sm:flex-row">
          <p>© {new Date().getFullYear()} Foodailo. All rights reserved.</p>
          <p className="rounded-full border border-brand-500/30 bg-brand-500/10 px-3 py-1 text-brand-300">
            Demo build — statistics shown are simulated demo data
          </p>
        </div>
      </div>
    </footer>
  );
}