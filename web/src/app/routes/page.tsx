import type { Metadata } from "next";
import Link from "next/link";
import { A, LegalPage, Section } from "@/components/LegalPage";
import { RouteFaq } from "@/components/RouteFaq";
import { buttonVariants } from "@/components/ui/button";
import { CITY_ROUTES, CORRIDORS, cityRouteLabel, corridorLabel } from "@/lib/corridors";

// Index of the public route landing pages (/routes/<slug>). Static.

export const metadata: Metadata = {
  title: "Popular routes — travel companions for elderly parents",
  description:
    "Find a travel companion for an elderly parent flying alone: India to the USA, Canada, the UK, Australia and back. Post the flight free on TransitVault.",
  alternates: { canonical: "/routes" },
};

export default function RoutesPage() {
  return (
    <LegalPage
      title="Popular routes"
      intro={
        <>
          <p>
            TransitVault connects elderly parents flying alone with people on the same flight. These are the routes
            families post most. Don&apos;t see yours? It works for any route — just <A href="/signup?next=%2Fneeds%2Fnew">post the flight</A>.
          </p>
        </>
      }
    >
      <ul className="grid gap-3 sm:grid-cols-2">
        {CORRIDORS.map((c) => (
          <li key={c.slug}>
            <Link
              href={`/routes/${c.slug}`}
              className="block rounded-xl border border-line bg-white p-4 font-medium hover:border-zinc-300 hover:shadow-sm"
            >
              {corridorLabel(c)}
              <span className="mt-1 block text-sm font-normal text-fg-muted">
                {c.from.airports
                  .slice(0, 3)
                  .map((a) => a.city)
                  .join(", ")}{" "}
                →{" "}
                {c.to.airports
                  .slice(0, 3)
                  .map((a) => a.city)
                  .join(", ")}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Section id="cities" title="Popular city pairs">
        <p className="flex flex-wrap gap-x-2 gap-y-1">
          {CITY_ROUTES.map((r, i) => (
            <span key={r.slug}>
              {i > 0 ? "· " : ""}
              <A href={`/routes/${r.slug}`}>{cityRouteLabel(r)}</A>
            </span>
          ))}
        </p>
      </Section>

      <RouteFaq label="India to the USA, Canada, the UK or Australia" />

      <p className="flex flex-wrap gap-2">
        <Link href="/signup?next=%2Fneeds%2Fnew" className={buttonVariants({ size: "lg" })}>
          Post your parent&apos;s flight
        </Link>
        <Link href="/signup?next=%2Fflights%2Fnew" className={buttonVariants({ size: "lg", variant: "outline" })}>
          I&apos;m flying and can help
        </Link>
      </p>
    </LegalPage>
  );
}
