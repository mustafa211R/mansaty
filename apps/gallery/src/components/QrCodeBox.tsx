import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

interface QrCodeBoxProps {
  value: string;
  size?: number;
  className?: string;
}

export function QrCodeBox({ value, size = 132, className = '' }: QrCodeBoxProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    if (!value) return;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      color: {
        dark: '#0b1f3a',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`rounded-xl border border-[#0b1f3a]/10 bg-white flex items-center justify-center text-xs text-[#636369] ${className}`}
      >
        QR
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt={`QR code for ${value}`}
      width={size}
      height={size}
      className={`rounded-xl border border-[#0b1f3a]/10 bg-white p-1.5 ${className}`}
    />
  );
}
