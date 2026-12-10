import { useEffect, useState } from 'react';

interface AvatarCircleProps {
  name: string;
  photoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'navy' | 'gold';
  title?: string;
}

function getInitials(name: string): string {
  const cleaned = (name || '').trim();
  if (!cleaned) return '؟';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`;
}

export function AvatarCircle({
  name,
  photoUrl,
  size = 'sm',
  tone = 'navy',
  title,
}: AvatarCircleProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoUrl]);

  const dims =
    size === 'lg'
      ? 'w-16 h-16 text-base'
      : size === 'md'
        ? 'w-12 h-12 text-sm'
        : 'w-9 h-9 text-xs';

  const ringClass =
    tone === 'gold'
      ? 'ring-2 ring-[#c9a227] bg-[#fcf8ec] text-[#0b1f3a]'
      : 'ring-2 ring-[#0b1f3a]/20 bg-[#eef2f6] text-[#0b1f3a]';

  const showImg = Boolean(photoUrl && !imgFailed);

  return (
    <div
      title={title || name}
      className={`${dims} ${ringClass} rounded-full overflow-hidden shrink-0 inline-flex items-center justify-center font-bold select-none shadow-xs`}
    >
      {showImg ? (
        <img
          src={photoUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="leading-none tracking-tight">{getInitials(name)}</span>
      )}
    </div>
  );
}
