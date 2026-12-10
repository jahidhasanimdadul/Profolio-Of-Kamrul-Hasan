import type { MouseEvent } from 'react';

export function getNormalizedCvUrl(rawUrl?: string): string {
  const url = (rawUrl || '').trim();
  if (!url) return '';

  // Convert standard Google Drive /file/d/<ID>/view share links into direct download URLs
  const driveMatch = url.match(/https?:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${driveMatch[1]}`;
  }

  return url;
}

export function triggerCvDownload(
  event: MouseEvent<HTMLAnchorElement>,
  rawUrl?: string,
  filename = 'Kamrul_Hasan_CV.pdf'
): void {
  const url = (rawUrl || '').trim();
  if (!url) return;

  // Browsers block navigating target="_blank" to data: URLs; convert to Blob and download cleanly
  if (url.startsWith('data:')) {
    event.preventDefault();
    try {
      const commaIdx = url.indexOf(',');
      if (commaIdx === -1) return;
      const meta = url.slice(5, commaIdx);
      const isBase64 = meta.includes(';base64');
      const mimeType = meta.split(';')[0] || 'application/pdf';
      const dataPart = url.slice(commaIdx + 1);

      let bytes: Uint8Array;
      if (isBase64) {
        const binary = atob(dataPart);
        bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
          bytes[i] = binary.charCodeAt(i);
        }
      } else {
        const decoded = decodeURIComponent(dataPart);
        bytes = new TextEncoder().encode(decoded);
      }

      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: mimeType });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    } catch {
      // Non-fatal fallback
    }
  }
}
