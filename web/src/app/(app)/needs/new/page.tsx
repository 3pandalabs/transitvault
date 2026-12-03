"use client";

import { useRouter } from "next/navigation";
import { LoadError, Loading, PageHeader } from "@/components/common";
import { NeedForm } from "@/components/NeedForm";
import { createNeed, getNeed } from "@/lib/api";
import { useAsync, useQueryParam } from "@/lib/hooks";
import type { Need, NeedInput } from "@/lib/types";

// "Post a need", and "Post the return trip" when ?from=<needId> is set: the
// same form, prefilled from a past post with the legs reversed (the return
// flight numbers and times are new, so those are left blank).
function returnTrip(n: Need): NeedInput {
  return {
    travelerLabel: n.travelerLabel,
    travelerAge: n.travelerAge ?? undefined,
    languages: n.languages,
    assistance: n.assistance ?? undefined,
    notes: n.notes ?? undefined,
    legs: [...n.legs].reverse().map((l) => ({ flightNumber: "", from: l.to, to: l.from, departsAt: "", arrivesAt: "" })),
    dateFlexDays: n.dateFlexDays,
    ticketStatus: n.ticketStatus,
    wheelchair: n.wheelchair,
    firstTimeFlyer: n.firstTimeFlyer,
    companionGender: n.companionGender,
  };
}

export default function NewNeed() {
  const router = useRouter();
  const from = useQueryParam("from");
  const source = useAsync(() => (from ? getNeed(from) : Promise.resolve(null)), `need-source:${from ?? ""}`);

  if (from && source.error) return <LoadError error={source.error} onRetry={source.reload} />;
  if (from && !source.data) return <Loading />;
  const prefill = source.data ? returnTrip(source.data) : undefined;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={prefill ? "Post the return trip" : "Post a need"}
        subtitle={
          prefill
            ? "We've reversed the route and kept the traveller's details. Add the return flight numbers and times, then post."
            : "Someone travelling alone? Add their flights. People on the same flight or layover can reach out to you."
        }
      />
      <NeedForm
        key={from ?? "new"}
        initial={prefill}
        submitLabel={prefill ? "Post return trip" : "Post need"}
        onSubmit={async (input) => {
          const need = await createNeed(input);
          router.push(`/needs/${need.id}?posted=1`);
        }}
      />
    </div>
  );
}
