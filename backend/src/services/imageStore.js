import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// backend/src/services -> backend/uploads
export const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');

const EXT_BY_MIME = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const MAX_BYTES = 4 * 1024 * 1024;

// Check magic bytes so we only write real images, not anything wearing an
// "image/..." label.
function sniffExt(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return 'gif';
  if (
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

// Decode a base64 image data URI and write it to backend/uploads. Returns
// the public path, or null if it isn't a supported image within the limit.
export async function saveDataUriImage(dataUri, baseName) {
  if (typeof dataUri !== 'string') return null;

  const match = /^data:(image\/[a-z.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUri);
  if (!match) return null;
  if (!EXT_BY_MIME[match[1].toLowerCase()]) return null;

  const buffer = Buffer.from(match[2].replace(/\s/g, ''), 'base64');
  if (buffer.length === 0 || buffer.length > MAX_BYTES) return null;

  const ext = sniffExt(buffer);
  if (!ext) return null;

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const fileName = `${baseName}.${ext}`;
  await fs.writeFile(path.join(UPLOAD_DIR, fileName), buffer);
  return `/uploads/${fileName}`;
}
