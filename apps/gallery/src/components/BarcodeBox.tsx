import JsBarcode from 'jsbarcode';
import { useLayoutEffect, useRef } from 'react';

interface BarcodeBoxProps {
  value: string;
  height?: number;
  width?: number;
  className?: string;
}

export function BarcodeBox({
  value,
  height = 44,
  width = 1.5,
  className = '',
}: BarcodeBoxProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const safeValue = (value || 'TPG-POST').replace(/[^\x20-\x7E]/g, '').trim() || 'TPG-POST';

  useLayoutEffect(() => {
    if (!svgRef.current) return;
    try {
      JsBarcode(svgRef.current, safeValue, {
        format: 'CODE128',
        lineColor: '#0b1f3a',
        background: '#ffffff',
        width,
        height,
        displayValue: true,
        font: 'IBM Plex Mono, monospace',
        fontSize: 11,
        textMargin: 3,
        margin: 6,
      });
    } catch {
      // ignore invalid barcode characters
    }
  }, [safeValue, height, width]);

  return (
    <div
      dir="ltr"
      className={`inline-flex flex-col items-center justify-center bg-white border border-[#0b1f3a]/15 rounded-xl px-2.5 py-1.5 ${className}`}
    >
      <svg ref={svgRef} aria-label={`Barcode ${safeValue}`} className="max-w-full h-auto" />
    </div>
  );
}
