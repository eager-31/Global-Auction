export default function FavoriteButton({ active, onToggle }) {
  return (
    <button
      type="button"
      aria-label="Save lot"
      aria-pressed={active}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
      }}
      className={`absolute right-3 top-3 z-20 grid h-[34px] w-[34px] place-items-center rounded-full border border-hair bg-[rgba(11,10,8,0.6)] text-[15px] backdrop-blur-sm transition-colors ${
        active ? 'text-accent' : 'text-ink hover:border-accent-line hover:text-accent'
      }`}
    >
      {active ? '♥' : '♡'}
    </button>
  );
}
