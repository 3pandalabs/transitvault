import { FollowUs } from "@/components/FollowUs";
import Link from "next/link";

// Sitewide footer (root layout, so every page), copy from brand/footer/footer.css,
// plus the help and legal links. Links on the left, "Follow us" on the right,
// then the copyright line split left/right.
const LINKS = [
  { href: "/routes", label: "Popular routes" },
  { href: "/faq", label: "FAQ" },
  { href: "/safety", label: "Safety" },
  { href: "/support", label: "Support" },
  { href: "/contact", label: "Contact us" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/affiliate-disclosure", label: "Affiliate disclosure" },
];

export function Footer() {
  return (
    <footer className="border-t border-line px-6 py-8 text-fg-muted">
      <div className="mx-auto w-full max-w-6xl text-sm">
        <div className="flex flex-wrap items-center justify-between gap-y-3">
          <nav aria-label="Help and legal" className="flex flex-wrap gap-5">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="hover:text-fg hover:underline">
                {l.label}
              </Link>
            ))}
          </nav>
          <FollowUs />
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-y-1 text-xs">
          <span>&copy; 3PandaLabs LLC, USA.</span>
          <span>All rights reserved.</span>
        </div>
        <p className="mt-1 text-xs">Built by pandas. Loved by people.</p>
      </div>
    </footer>
  );
}
