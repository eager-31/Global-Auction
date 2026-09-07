import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="shell py-28 text-center">
      <h1 className="text-[2.4rem]">Page not found</h1>
      <p className="mt-3 text-ink-dim">That lot or page doesn&apos;t exist.</p>
      <Link to="/" className="btn btn-solid mt-6">
        Back to auctions
      </Link>
    </div>
  );
}
