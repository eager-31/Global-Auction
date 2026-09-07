export function SkeletonGrid({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="min-h-[380px] animate-shimmer rounded-2xl border border-hair bg-[linear-gradient(100deg,#16130d_30%,#1e1a12_50%,#16130d_70%)] bg-[length:200%_100%]"
        />
      ))}
    </div>
  );
}

export default function LoadingState({ label = 'Loading…' }) {
  return <div className="py-16 text-center text-ink-mute">{label}</div>;
}
