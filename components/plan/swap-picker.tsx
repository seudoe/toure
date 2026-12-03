"use client";

import { Clock, Star } from "lucide-react";
import { Sheet, Spinner, Photo, cx } from "@/components/ui";
import { inr } from "@/lib/api-client";
import type { ConsideredPlace } from "@/types";

const hours = (m: number) => (m >= 60 ? `${Math.round(m / 6) / 10} h` : `${m} min`);

/** The pool of near-misses the planner looked at (0.5x the plan's slots), offered here as a swap
 * target for whichever card the traveller tapped the swap button on. Picking one replaces that
 * card in place, same day and time slot; the card it replaces goes back into the pool. */
export default function SwapPicker({
  open,
  onClose,
  alternates,
  busy,
  error,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  alternates: ConsideredPlace[];
  busy: boolean;
  error: string | null;
  onSelect: (key: string) => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} title="Swap this for...">
      <p className="mb-3 text-[15px] text-stone-600">Near-misses we considered but didn&apos;t fit in the plan. Pick one to take this stop&apos;s place.</p>
      {alternates.length === 0 && <p className="py-4 text-center text-[15px] text-stone-500">No alternates left to swap in.</p>}
      <ul className="space-y-2.5">
        {alternates.map((p) => (
          <li key={p.key}>
            <button
              type="button"
              disabled={busy}
              onClick={() => onSelect(p.key)}
              className={cx("flex w-full items-center gap-3 rounded-3xl bg-white p-3 text-left shadow-soft ring-1 ring-stone-200/70 transition", busy ? "opacity-60" : "hover:ring-rani-300")}
            >
              <Photo src={p.imageUrl ?? undefined} scrim={false} className="h-14 w-14 shrink-0 rounded-2xl" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[16px] font-bold text-ink">{p.name}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm text-stone-600">
                  {p.durationMin ? (
                    <span className="inline-flex items-center gap-1">
                      <Clock size={12} aria-hidden /> {hours(p.durationMin)}
                    </span>
                  ) : null}
                  <span className="font-semibold text-ink">{p.price ? `${inr(p.price)} pp` : "Free entry"}</span>
                  {p.rating ? (
                    <span className="inline-flex items-center gap-0.5">
                      <Star size={12} className="fill-amber-400 text-amber-400" aria-hidden /> {p.rating.toFixed(1)}
                    </span>
                  ) : null}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {busy && (
        <div className="mt-3 flex justify-center">
          <Spinner label="Swapping..." />
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
    </Sheet>
  );
}
