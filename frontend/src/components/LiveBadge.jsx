export default function LiveBadge({ ended }) {
  return (
    <span className="absolute left-3 top-3 z-20 inline-flex items-center gap-2 rounded-full border border-hair bg-[rgba(11,10,8,0.7)] px-2.5 py-1.5 text-[10.5px] uppercase tracking-[0.16em]">
      <span
        className={`h-1.5 w-1.5 rounded-full ${ended ? 'bg-ink-mute' : 'animate-pulse bg-live'}`}
      />
      {ended ? 'Closed' : 'Live'}
    </span>
  );
}
