import { Building2, ImageOff, MapPin, Maximize2, Share2, ThumbsDown, ThumbsUp } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { ar, getProjectTypeLabel } from '../i18n';
import { ProjectPost, UserReaction } from '../types';
import { AvatarCircle } from './AvatarCircle';

interface ProjectCardProps {
  post: ProjectPost;
  reaction: UserReaction;
  index: number;
  onReact: (postId: string, nextType: 'like' | 'dislike') => void;
  onShare: (post: ProjectPost) => void;
  onOpenDetail: (post: ProjectPost) => void;
}

function ProjectImageFrame({
  src,
  alt,
  single,
}: {
  src: string;
  alt: string;
  single: boolean;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-[#eef1f5] border border-[#0b1f3a]/10 ${
        single ? 'aspect-[16/10]' : 'aspect-[4/3]'
      }`}
    >
      {!failed && src ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#636369] bg-gradient-to-br from-[#f6f3ec] to-[#e9e4d8] p-4 text-center">
          <ImageOff className="w-6 h-6 text-[#0b1f3a]/40" />
          <span className="text-xs font-medium text-[#0b1f3a]/70 line-clamp-2">{alt}</span>
        </div>
      )}
    </div>
  );
}

export function ProjectCard({
  post,
  reaction,
  index,
  onReact,
  onShare,
  onOpenDetail,
}: ProjectCardProps) {
  const images = (post.projectImages || []).filter(Boolean).slice(0, 2);
  const typeLabel = getProjectTypeLabel(post.projectType);

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: Math.min(index * 0.04, 0.2), ease: [0.16, 1, 0.3, 1] }}
      className="bg-white sm:rounded-2xl border-y sm:border border-[#0b1f3a]/10 shadow-[0_1px_10px_rgba(11,31,58,0.04)] overflow-hidden transition-shadow duration-200 hover:shadow-[0_10px_26px_rgba(11,31,58,0.08)]"
    >
      {/* Top Participant Strip: Physically Left = Supervisors, Physically Right = Students */}
      <div
        dir="ltr"
        className="px-3.5 sm:px-5 py-2.5 sm:py-3 border-b border-[#0b1f3a]/8 bg-[#faf8f3]/80 flex items-center justify-between gap-2.5"
      >
        {/* LEFT SIDE: Supervisors (small circular-framed images) */}
        <div className="flex items-center gap-2 min-w-0 max-w-[49%]">
          <div className="flex -space-x-2 shrink-0">
            {post.supervisors.slice(0, 4).map((sup) => (
              <AvatarCircle
                key={sup.id}
                name={sup.name}
                photoUrl={sup.photoUrl}
                size="sm"
                tone="gold"
                title={`${sup.name} — ${sup.specialization}`}
              />
            ))}
            {post.supervisors.length > 4 && (
              <div className="w-9 h-9 rounded-full ring-2 ring-[#c9a227] bg-[#0b1f3a] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                +{post.supervisors.length - 4}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <div className="text-[10.5px] sm:text-[11px] font-semibold text-[#a88212] leading-tight truncate">
              {ar.supervisors}
            </div>
            <div className="text-[11.5px] sm:text-xs font-medium text-[#0b1f3a] truncate">
              {post.supervisors.map((s) => s.name).join(' · ') || '—'}
            </div>
          </div>
        </div>

        {/* RIGHT SIDE: Students (small circular-framed images) */}
        <div className="flex items-center gap-2 min-w-0 max-w-[49%] flex-row-reverse text-right">
          <div className="flex flex-row-reverse -space-x-2 space-x-reverse shrink-0">
            {post.students.slice(0, 4).map((st) => (
              <AvatarCircle
                key={st.id}
                name={st.name}
                photoUrl={st.photoUrl}
                size="sm"
                tone="navy"
                title={`${st.name} — ${st.description}`}
              />
            ))}
            {post.students.length > 4 && (
              <div className="w-9 h-9 rounded-full ring-2 ring-[#0b1f3a]/30 bg-[#0b1f3a] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                +{post.students.length - 4}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <div className="text-[10.5px] sm:text-[11px] font-semibold text-[#636369] leading-tight truncate">
              {ar.students} ({post.students.length})
            </div>
            <div className="text-[11.5px] sm:text-xs font-medium text-[#0b1f3a] truncate">
              {post.students.map((s) => s.name).join(' · ') || '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Clickable Main Post Body */}
      <div
        onClick={() => onOpenDetail(post)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenDetail(post);
          }
        }}
        className="group cursor-pointer px-3.5 sm:px-5 pt-3.5 pb-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9a227] focus-visible:ring-inset"
      >
        {/* Clean unboxed metadata row */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#636369] mb-2">
          <span className="font-bold text-[#a88212]">{typeLabel}</span>
          <span aria-hidden="true">·</span>
          {post.school && (
            <>
              <span className="inline-flex items-center gap-1 font-medium text-[#0b1f3a]">
                <Building2 className="w-3.5 h-3.5 text-[#0b1f3a]/60 shrink-0" />
                <span>{post.school}</span>
              </span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span className="inline-flex items-center gap-1 font-semibold text-[#0b1f3a]">
            <MapPin className="w-3.5 h-3.5 text-[#a88212] shrink-0" />
            <span>{post.city}</span>
          </span>
          <span aria-hidden="true">·</span>
          <time className="tabular-nums" dateTime={post.publicationDate}>
            {post.publicationDate}
          </time>
        </div>

        <h2 className="text-[17px] sm:text-[20px] font-bold text-[#0b1f3a] leading-snug mb-1.5 group-hover:text-[#132f55] transition-colors">
          {post.title}
        </h2>

        <p className="text-[14px] sm:text-[14.5px] leading-relaxed text-[#3a3a40] mb-3">
          {post.summary}
        </p>

        {/* Up to 2 Project Images */}
        {images.length > 0 && (
          <div
            className={`grid gap-2 ${
              images.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
            }`}
          >
            {images.map((img, i) => (
              <ProjectImageFrame
                key={`${post.id}-img-${i}`}
                src={img}
                alt={`${post.title} (${i + 1})`}
                single={images.length === 1}
              />
            ))}
          </div>
        )}
      </div>

      {/* Facebook-style Action Bar (min 44px touch targets for mobile) */}
      <div className="px-2 sm:px-5 py-1.5 sm:py-2 border-t border-[#0b1f3a]/8 grid grid-cols-4 gap-1 bg-white">
        <button
          type="button"
          onClick={() => onReact(post.id, 'like')}
          aria-pressed={reaction === 'like'}
          className={`min-h-[44px] px-2 rounded-xl flex items-center justify-center gap-1.5 text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap active:scale-95 ${
            reaction === 'like'
              ? 'bg-[#0b1f3a] text-white'
              : 'text-[#0b1f3a] hover:bg-[#f6f3ec]'
          }`}
        >
          <ThumbsUp
            className={`w-4 h-4 shrink-0 ${
              reaction === 'like' ? 'text-[#c9a227]' : 'text-[#0b1f3a]/75'
            }`}
          />
          <span>{ar.like}</span>
          <span className="tabular-nums text-[11px] opacity-85">({post.likes})</span>
        </button>

        <button
          type="button"
          onClick={() => onReact(post.id, 'dislike')}
          aria-pressed={reaction === 'dislike'}
          className={`min-h-[44px] px-2 rounded-xl flex items-center justify-center gap-1.5 text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap active:scale-95 ${
            reaction === 'dislike'
              ? 'bg-[#8b2635] text-white'
              : 'text-[#636369] hover:bg-[#f6f3ec] hover:text-[#0b1f3a]'
          }`}
        >
          <ThumbsDown className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">{ar.dislike}</span>
          <span className="tabular-nums text-[11px] opacity-85">({post.dislikes})</span>
        </button>

        <button
          type="button"
          onClick={() => onShare(post)}
          className="min-h-[44px] px-2 rounded-xl flex items-center justify-center gap-1.5 text-xs sm:text-[13px] font-semibold text-[#0b1f3a] hover:bg-[#f6f3ec] transition-colors whitespace-nowrap active:scale-95"
        >
          <Share2 className="w-4 h-4 text-[#a88212] shrink-0" />
          <span>{ar.share}</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenDetail(post)}
          className="min-h-[44px] px-2 rounded-xl flex items-center justify-center gap-1.5 text-xs sm:text-[13px] font-bold text-[#0b1f3a] bg-[#f6f3ec] hover:bg-[#ede7d9] transition-colors whitespace-nowrap active:scale-95"
        >
          <Maximize2 className="w-3.5 h-3.5 text-[#a88212] shrink-0" />
          <span>{ar.detailsBtn}</span>
        </button>
      </div>
    </motion.article>
  );
}
