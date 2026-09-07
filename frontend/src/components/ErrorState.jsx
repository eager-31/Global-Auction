export default function ErrorState({ message = 'Something went wrong.', onRetry }) {
  return (
    <div className="rounded-2xl border border-dashed border-hair-strong px-5 py-16 text-center">
      <p className="text-ink-dim">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn btn-ghost mt-4">
          Try again
        </button>
      )}
    </div>
  );
}
