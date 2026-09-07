import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { createAuction } from '../services/auctionService.js';
import { resizeImageToDataUrl } from '../utils/image.js';

export default function SellPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [photo, setPhoto] = useState(null); // { dataUrl, name }
  const [dragOver, setDragOver] = useState(false);
  const [note, setNote] = useState(null);
  const [busy, setBusy] = useState(false);

  const acceptFile = async (file) => {
    if (!file) return;
    setNote(null);
    if (!file.type.startsWith('image/')) {
      setNote({ type: 'error', text: 'That file is not an image.' });
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setNote({ type: 'error', text: 'That image is over 12 MB — pick a smaller one.' });
      return;
    }
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setPhoto({ dataUrl, name: file.name });
    } catch (err) {
      setNote({ type: 'error', text: err.message });
    }
  };

  const clearPhoto = () => {
    setPhoto(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const submit = async (e) => {
    e.preventDefault();
    setNote(null);
    const form = new FormData(e.currentTarget);
    const data = Object.fromEntries(form);

    const minutes = Number(data.durationMinutes);
    if (!Number.isFinite(minutes) || minutes <= 0) {
      setNote({ type: 'error', text: 'Duration must be a positive number of minutes.' });
      return;
    }

    const payload = {
      title: data.title,
      description: data.description,
      startPrice: Number(data.startPrice),
      endTime: new Date(Date.now() + minutes * 60_000).toISOString(),
    };
    if (photo) payload.imageData = photo.dataUrl;
    else if (data.imageUrl?.trim()) payload.imageUrl = data.imageUrl.trim();

    setBusy(true);
    try {
      const auction = await createAuction(payload);
      navigate(`/auction/${auction._id}`);
    } catch (err) {
      setNote({ type: 'error', text: err.message });
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto my-16 max-w-[440px] px-4 sm:my-20">
      <div className="rounded-2xl border border-hair bg-surface p-9">
        <h1 className="mb-1 text-[1.9rem]">List an item</h1>
        <p className="mb-6 text-[13.5px] text-ink-mute">
          Create a live auction. It closes automatically at the end time.
        </p>

        <form onSubmit={submit}>
          <div className="mb-4">
            <label className="mb-1.5 block text-[11px] uppercase tracking-[0.12em] text-ink-mute">
              Title
            </label>
            <input className="field-input" name="title" type="text" required />
          </div>

          <div className="mb-4">
            <label className="mb-1.5 block text-[11px] uppercase tracking-[0.12em] text-ink-mute">
              Description
            </label>
            <textarea
              className="field-input"
              name="description"
              placeholder="Condition, provenance, details"
            />
          </div>

          <div className="mb-4">
            <label className="mb-1.5 block text-[11px] uppercase tracking-[0.12em] text-ink-mute">
              Photo <span className="normal-case tracking-normal text-ink-mute">optional</span>
            </label>

            {photo ? (
              <div className="flex items-center gap-3.5 rounded-lg border border-hair bg-elevated p-2.5">
                <img
                  src={photo.dataUrl}
                  alt=""
                  className="h-[60px] w-[60px] shrink-0 rounded-lg border border-hair object-cover"
                />
                <div className="flex min-w-0 flex-col items-start gap-1">
                  <span className="max-w-full truncate text-[13px] text-ink">{photo.name}</span>
                  <button
                    type="button"
                    onClick={clearPhoto}
                    className="text-[12px] text-ink-mute hover:text-accent-hover"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <label
                onDragEnter={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragOver={(e) => e.preventDefault()}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  acceptFile(e.dataTransfer.files?.[0]);
                }}
                className={`flex cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-dashed px-3.5 py-5 text-[13.5px] transition-colors ${
                  dragOver
                    ? 'border-accent-line bg-accent-soft text-ink'
                    : 'border-hair-strong bg-elevated text-ink-dim hover:border-accent-line hover:text-ink'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  onChange={(e) => acceptFile(e.target.files?.[0])}
                />
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 16V4M7 9l5-5 5 5" />
                  <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                </svg>
                Choose an image or drop it here
              </label>
            )}

            <input
              className="field-input mt-2.5"
              type="url"
              name="imageUrl"
              placeholder="…or paste an image URL"
            />
          </div>

          <div className="mb-4">
            <label className="mb-1.5 block text-[11px] uppercase tracking-[0.12em] text-ink-mute">
              Start price (USD)
            </label>
            <input
              className="field-input"
              name="startPrice"
              type="number"
              min="0"
              step="1"
              defaultValue="100"
              required
            />
          </div>

          <div className="mb-4">
            <label className="mb-1.5 block text-[11px] uppercase tracking-[0.12em] text-ink-mute">
              Duration (minutes)
            </label>
            <input
              className="field-input"
              name="durationMinutes"
              type="number"
              min="1"
              step="1"
              defaultValue="60"
              required
            />
          </div>

          <button type="submit" disabled={busy} className="btn btn-solid btn-block">
            {busy ? 'Publishing…' : 'Publish auction ↗'}
          </button>
          {note && (
            <div
              className={`mt-3 text-[12.5px] ${
                note.type === 'error' ? 'text-danger' : 'text-ok'
              }`}
            >
              {note.text}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
