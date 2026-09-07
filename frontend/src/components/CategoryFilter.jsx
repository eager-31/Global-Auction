import { CATEGORY_CHIPS } from '../config.js';

export default function CategoryFilter({ active, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {CATEGORY_CHIPS.map((chip) => {
        const isActive = chip.key === active;
        return (
          <button
            key={chip.key}
            type="button"
            onClick={() => onChange(chip.key)}
            className={`rounded-full border px-[15px] py-2 text-[12.5px] transition-colors ${
              isActive
                ? 'border-ink bg-ink font-semibold text-[#14110b]'
                : 'border-hair text-ink-dim hover:border-hair-strong hover:text-ink'
            }`}
          >
            {chip.label}
          </button>
        );
      })}
    </div>
  );
}
