/**
 * Utilities for capturing crisp PNG snapshots from SVG, 2D Canvas, or WebGL Canvas
 * stages and exporting standalone printable HTML reports with embedded images.
 */

export async function captureStageSnapshot(container: HTMLElement | null): Promise<string | null> {
  if (!container) return null;

  // 1. Find the largest visible <canvas> (by bounding box area)
  const canvases = Array.from(container.querySelectorAll('canvas'));
  let targetCanvas: HTMLCanvasElement | null = null;
  let bestCanvasArea = 0;
  for (const canvas of canvases) {
    if (canvas.width <= 0 || canvas.height <= 0 || canvas.offsetParent === null) continue;
    const rect = canvas.getBoundingClientRect();
    const area = rect.width * rect.height;
    if (area > bestCanvasArea) {
      bestCanvasArea = area;
      targetCanvas = canvas;
    }
  }

  // 2. Find the largest visible <svg>
  const svgs = Array.from(container.querySelectorAll('svg'));
  let targetSvg: SVGSVGElement | null = null;
  let bestSvgArea = 0;
  for (const svg of svgs) {
    const style = window.getComputedStyle(svg);
    if (style.display === 'none' || style.visibility === 'hidden') continue;
    const rect = svg.getBoundingClientRect();
    const area = rect.width * rect.height;
    if (area > bestSvgArea) {
      bestSvgArea = area;
      targetSvg = svg;
    }
  }

  // 3. Prefer whichever primary visual is significantly larger (e.g. main circuit SVG vs small 110px wave canvas)
  if (targetCanvas && bestCanvasArea >= bestSvgArea * 0.65) {
    try {
      const url = targetCanvas.toDataURL('image/png');
      if (url && url.length > 64) return url;
    } catch {
      // Fallback to SVG if canvas is tainted
    }
  }

  if (targetSvg) {
    try {
      const clone = targetSvg.cloneNode(true) as SVGSVGElement;
      const vb = targetSvg.getAttribute('viewBox');
      let w = 1000;
      let h = 620;
      if (vb) {
        const parts = vb.trim().split(/[\s,]+/).map(Number);
        if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
          w = parts[2];
          h = parts[3];
        }
      } else {
        const rect = targetSvg.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          w = Math.round(rect.width);
          h = Math.round(rect.height);
        }
      }

      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', String(w));
      clone.setAttribute('height', String(h));

      const xml = new XMLSerializer().serializeToString(clone);
      const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);

      const dataUrl = await new Promise<string | null>((resolve) => {
        const img = new Image();
        img.onload = () => {
          const outW = 1100;
          const outH = Math.max(400, Math.round((h / w) * outW));
          const offscreen = document.createElement('canvas');
          offscreen.width = outW;
          offscreen.height = outH;
          const ctx = offscreen.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(blobUrl);
            resolve(null);
            return;
          }
          const bg = window.getComputedStyle(targetSvg!).backgroundColor;
          ctx.fillStyle = bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent' ? bg : '#0f172a';
          ctx.fillRect(0, 0, outW, outH);
          ctx.drawImage(img, 0, 0, outW, outH);
          URL.revokeObjectURL(blobUrl);
          try {
            resolve(offscreen.toDataURL('image/png'));
          } catch {
            resolve(null);
          }
        };
        img.onerror = () => {
          URL.revokeObjectURL(blobUrl);
          resolve(null);
        };
        img.src = blobUrl;
      });

      if (dataUrl) return dataUrl;
    } catch {
      // Ignore serialization error
    }
  }

  if (targetCanvas) {
    try {
      const url = targetCanvas.toDataURL('image/png');
      if (url && url.length > 64) return url;
    } catch {
      // ignore
    }
  }

  return null;
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function downloadHtmlReport(htmlContent: string, filename: string): void {
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
