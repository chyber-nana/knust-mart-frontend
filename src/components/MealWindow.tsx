interface Props { from: string; until: string; onChange: (key: "available_from" | "available_until", value: string) => void }

/** Optional "served only between" times for a food item, e.g. breakfast 06:00 to 10:00. Empty means all day. */
export default function MealWindow({ from, until, onChange }: Props) {
  return (
    <fieldset className="rounded-xl border border-line p-3">
      <legend className="px-1 text-sm font-semibold">Only served at certain times? <span className="font-normal text-ink/55">(optional)</span></legend>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-xs font-semibold">From
          <input className="input mt-1 font-normal" type="time" value={from} onChange={(e) => onChange("available_from", e.target.value)} />
        </label>
        <label className="block text-xs font-semibold">Until
          <input className="input mt-1 font-normal" type="time" value={until} onChange={(e) => onChange("available_until", e.target.value)} />
        </label>
      </div>
      <p className="mt-2 text-xs text-ink/55">Example: breakfast 06:00 to 10:00. Leave both empty to sell it all day while your shop is open.</p>
    </fieldset>
  );
}
