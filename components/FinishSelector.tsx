"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { finishCategories, finishOptions, finishLabel, type CaseFinish, type FinishCategory } from "@/lib/bespoke-finishes";

export default function FinishSelector({ selected, onSelect, compact = false }: {
  selected: CaseFinish;
  onSelect: (id: CaseFinish) => void;
  compact?: boolean;
}) {
  const [category, setCategory] = useState<FinishCategory>(
    finishOptions.find((option) => option.id === selected)?.category ?? "tolex",
  );
  const collection = finishCategories.find((option) => option.id === category)!;

  return (
    <div>
      <div role="group" aria-label="Finish collection" className="flex flex-wrap gap-2">
        {finishCategories.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={category === option.id}
            onClick={() => setCategory(option.id)}
            className={`min-h-10 border px-3 py-2 text-[0.6875rem] font-medium uppercase leading-5 tracking-[0.08em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d5a06a] ${category === option.id
              ? "border-[#d5a06a]/72 bg-[#d5a06a]/10 text-[#efd1a2]"
              : "border-[#8f5c32]/30 text-[#cbb699] hover:border-[#d5a06a]/60 hover:text-[#efd1a2]"}`}
          >
            {option.label}
          </button>
        ))}
      </div>
      <p className="mb-3 mt-3 text-xs leading-5 text-[#b8a58d]">{collection.description}</p>
      <div role="group" aria-label={`${collection.label} finishes`} className={`grid gap-2 ${compact ? "grid-cols-3" : "grid-cols-3 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4"}`}>
        {finishOptions.filter((option) => option.category === category).map((option) => (
          <button
            key={option.id}
            type="button"
            aria-label={`Select ${finishLabel(option)}`}
            aria-pressed={selected === option.id}
            onClick={() => onSelect(option.id)}
            className={`group min-w-0 self-stretch border p-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d5a06a] ${selected === option.id
              ? "border-[#d5a06a]/72 bg-[#d5a06a]/10"
              : "border-[#8f5c32]/25 bg-[#120c08]/20 hover:border-[#d5a06a]/60"}`}
          >
            <span
              aria-hidden="true"
              className="relative block aspect-square bg-cover bg-center"
              style={{ backgroundColor: option.accent, backgroundImage: `url("${option.texture}")` }}
            >
              {selected === option.id ? <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center border border-[#d5a06a]/70 bg-[#120c08] text-[#efd1a2]"><Check className="h-3 w-3" strokeWidth={2} /></span> : null}
            </span>
            <span className="mt-2 block text-[0.6875rem] leading-4 text-[#e6d9c5]">{option.label}</span>
            {"surface" in option ? <span className="mt-0.5 block text-[0.625rem] leading-4 text-[#cbb699]">{option.surface}</span> : null}
          </button>
        ))}
      </div>
    </div>
  );
}
