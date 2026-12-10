import {
  Building2,
  Check,
  Copy,
  ImageOff,
  MapPin,
  Printer,
  Share2,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { ar, getProjectTypeLabel } from '../i18n';
import { ProjectPost, UserReaction } from '../types';
import { getRelatedPosts } from '../utils/smartTracking';
import { AvatarCircle } from './AvatarCircle';
import { QrCodeBox } from './QrCodeBox';

interface ProjectDetailModalProps {
  post: ProjectPost | null;
  allPosts: ProjectPost[];
  reaction: UserReaction;
  isOwner: boolean;
  onClose: () => void;
  onSelectPost: (post: ProjectPost) => void;
  onReact: (postId: string, nextType: 'like' | 'dislike') => void;
  onShare: (post: ProjectPost) => void;
  onPrint: (post: ProjectPost) => void;
  onDelete: (postId: string) => void;
}

function SafeModalImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div className="w-full rounded-xl overflow-hidden border border-[#0b1f3a]/10 bg-[#f6f3ec] aspect-[16/10]">
      {!failed && src ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#636369] p-4 text-center">
          <ImageOff className="w-6 h-6 text-[#0b1f3a]/40" />
          <span className="text-xs font-medium text-[#0b1f3a]/70">{alt}</span>
        </div>
      )}
    </div>
  );
}

export function ProjectDetailModal({
  post,
  allPosts,
  reaction,
  isOwner,
  onClose,
  onSelectPost,
  onReact,
  onShare,
  onPrint,
  onDelete,
}: ProjectDetailModalProps) {
  const [copied, setCopied] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const safeImages = useMemo(
    () => (post?.projectImages || []).filter(Boolean).slice(0, 2),
    [post]
  );

  const relatedPosts = useMemo(() => {
    if (!post) return [];
    return getRelatedPosts(post, allPosts, 3);
  }, [post, allPosts]);

  useEffect(() => {
    setCopied(false);
    setConfirmingDelete(false);
  }, [post?.id]);

  useEffect(() => {
    if (!post) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [post, onClose]);

  const handleCopyUrl = async () => {
    if (!post) return;
    try {
      await navigator.clipboard.writeText(post.postUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onShare(post);
    }
  };

  return (
    <AnimatePresence>
      {post && (
        <motion.div
          key="project-detail-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="no-print fixed inset-0 z-50 bg-[#071528]/75 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-6 overflow-clip overscroll-none"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-modal-title"
        >
          <motion.div
            key={post.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-4xl bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-[#0b1f3a]/15 overflow-clip max-h-[90dvh] flex flex-col"
          >
            {/* Mobile Bottom-Sheet Drag Handle */}
            <div className="sm:hidden bg-[#0b1f3a] pt-2.5 flex justify-center shrink-0">
              <span className="w-10 h-1 rounded-full bg-white/30" />
            </div>

            {/* Modal Header */}
            <div className="bg-[#0b1f3a] text-white px-4 sm:px-6 py-3.5 border-b-2 border-[#c9a227]/60 flex items-center justify-between gap-2.5 shrink-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm min-w-0">
                <span className="font-mono-tabular text-[#c9a227] font-semibold">{post.id}</span>
                <span aria-hidden="true" className="text-white/40">
                  ·
                </span>
                <span className="font-semibold text-[#f5e3a3]">
                  {getProjectTypeLabel(post.projectType)}
                </span>
                <span aria-hidden="true" className="text-white/40">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-white/90">
                  <MapPin className="w-3.5 h-3.5 text-[#c9a227]" />
                  {post.city}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onPrint(post)}
                  className="min-h-[40px] px-3 sm:px-3.5 py-1.5 rounded-xl bg-[#c9a227] text-[#0b1f3a] hover:bg-[#d8b136] font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 active:scale-95"
                >
                  <Printer className="w-4 h-4" />
                  <span>{ar.printReport}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={ar.close}
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Single Scrollable Content Region (no nested scrollbars) */}
            <div className="overflow-y-auto overscroll-contain px-4 sm:px-7 py-5 sm:py-6 space-y-6 flex-1 min-h-0">
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#636369] mb-1.5">
                  {post.school && (
                    <span className="inline-flex items-center gap-1 text-[#0b1f3a]">
                      <Building2 className="w-3.5 h-3.5 text-[#a88212]" />
                      <span>{post.school}</span>
                    </span>
                  )}
                  {post.school && <span aria-hidden="true">·</span>}
                  <span className="tabular-nums">{post.publicationDate}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {ar.viewsLabel}: <span className="tabular-nums">{post.views || 0}</span>
                  </span>
                </div>
                <h2
                  id="detail-modal-title"
                  className="text-xl sm:text-2xl font-extrabold text-[#0b1f3a] leading-snug mb-2"
                >
                  {post.title}
                </h2>
                <p className="text-[14.5px] sm:text-[15px] leading-relaxed text-[#4b4b52]">
                  {post.summary}
                </p>
              </div>

              {/* Project Images inline (no extra floating lightbox window) */}
              {safeImages.length > 0 && (
                <div
                  className={`grid gap-3 ${
                    safeImages.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
                  }`}
                >
                  {safeImages.map((img, i) => (
                    <SafeModalImage
                      key={`${post.id}-modal-img-${i}`}
                      src={img}
                      alt={`${post.title} (${i + 1})`}
                    />
                  ))}
                </div>
              )}

              {/* Full Details */}
              <div className="border-t border-[#0b1f3a]/10 pt-5">
                <h3 className="text-sm font-bold text-[#0b1f3a] mb-2">{ar.projectDetails}</h3>
                <p className="text-[14.5px] leading-loose text-[#2a2a30] whitespace-pre-line">
                  {post.details}
                </p>
              </div>

              {/* Supervisors & Students (Larger Circular-Framed Portraits) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-[#0b1f3a]/10 pt-5">
                <div>
                  <h3 className="text-sm font-bold text-[#0b1f3a] mb-3.5">
                    {ar.supervisors} ({post.supervisors.length})
                  </h3>
                  <div className="space-y-3.5">
                    {post.supervisors.map((sup) => (
                      <div key={sup.id} className="flex items-center gap-3.5">
                        <AvatarCircle
                          name={sup.name}
                          photoUrl={sup.photoUrl}
                          size="lg"
                          tone="gold"
                        />
                        <div className="min-w-0">
                          <div className="text-[14.5px] font-bold text-[#0b1f3a] leading-snug">
                            {sup.name}
                          </div>
                          <div className="text-xs text-[#a88212] font-medium mt-0.5">
                            {sup.specialization}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[#0b1f3a] mb-3.5">
                    {ar.students} ({post.students.length})
                  </h3>
                  <div className="space-y-3.5">
                    {post.students.map((st) => (
                      <div key={st.id} className="flex items-center gap-3.5">
                        <AvatarCircle
                          name={st.name}
                          photoUrl={st.photoUrl}
                          size="lg"
                          tone="navy"
                        />
                        <div className="min-w-0">
                          <div className="text-[14.5px] font-bold text-[#0b1f3a] leading-snug">
                            {st.name}
                          </div>
                          <div className="text-xs text-[#636369] leading-relaxed mt-0.5">
                            {st.description}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* QR Code & Unique Link Block */}
              <div className="border-t border-[#0b1f3a]/10 pt-5 flex flex-col sm:flex-row items-center gap-5 bg-[#faf8f3] rounded-2xl p-4 sm:p-5">
                <QrCodeBox value={post.postUrl} size={128} className="shrink-0" />
                <div className="flex-1 min-w-0 text-center sm:text-start">
                  <h3 className="text-sm font-bold text-[#0b1f3a] mb-1">{ar.qrSectionTitle}</h3>
                  <p className="text-xs text-[#636369] mb-3">{ar.qrSectionHint}</p>
                  <div className="font-mono-tabular text-xs text-[#0b1f3a] bg-white border border-[#0b1f3a]/10 rounded-lg px-3 py-2 break-all mb-3 select-all">
                    {post.postUrl}
                  </div>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="min-h-[42px] px-4 py-1.5 rounded-xl bg-[#0b1f3a] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#132f55] transition-colors whitespace-nowrap"
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5 text-[#c9a227]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copied ? ar.linkCopiedBtn : ar.copyLink}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onShare(post)}
                      className="min-h-[42px] px-4 py-1.5 rounded-xl bg-white border border-[#0b1f3a]/15 text-[#0b1f3a] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#f6f3ec] transition-colors whitespace-nowrap"
                    >
                      <Share2 className="w-3.5 h-3.5 text-[#a88212]" />
                      <span>{ar.share}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Smart Tracking Related Projects */}
              {relatedPosts.length > 0 && (
                <div className="border-t border-[#0b1f3a]/10 pt-5 space-y-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#0b1f3a]">{ar.relatedProjectsTitle}</h3>
                    <p className="text-xs text-[#636369]">{ar.relatedProjectsHint}</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {relatedPosts.map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => onSelectPost(rel)}
                        className="text-start p-3.5 rounded-xl border border-[#0b1f3a]/10 bg-[#faf8f3] hover:bg-[#f2ece0] transition-colors space-y-1.5"
                      >
                        <div className="text-[11px] font-semibold text-[#a88212] truncate">
                          {getProjectTypeLabel(rel.projectType)} · {rel.city}
                        </div>
                        <div className="text-xs font-bold text-[#0b1f3a] line-clamp-2 leading-snug">
                          {rel.title}
                        </div>
                        <div className="text-[11px] text-[#636369] tabular-nums">
                          {ar.like}: {rel.likes} · {rel.school || rel.city}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-4 sm:px-6 py-3 border-t border-[#0b1f3a]/10 bg-[#faf8f3] flex flex-wrap items-center justify-between gap-2 shrink-0 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onReact(post.id, 'like')}
                  className={`min-h-[44px] px-3.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                    reaction === 'like'
                      ? 'bg-[#0b1f3a] text-white'
                      : 'bg-white border border-[#0b1f3a]/12 text-[#0b1f3a] hover:bg-[#f6f3ec]'
                  }`}
                >
                  <ThumbsUp className={`w-4 h-4 ${reaction === 'like' ? 'text-[#c9a227]' : ''}`} />
                  <span>{ar.like}</span>
                  <span className="tabular-nums">({post.likes})</span>
                </button>
                <button
                  type="button"
                  onClick={() => onReact(post.id, 'dislike')}
                  className={`min-h-[44px] px-3.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                    reaction === 'dislike'
                      ? 'bg-[#8b2635] text-white'
                      : 'bg-white border border-[#0b1f3a]/12 text-[#636369] hover:bg-[#f6f3ec]'
                  }`}
                >
                  <ThumbsDown className="w-4 h-4" />
                  <span>{ar.dislike}</span>
                  <span className="tabular-nums">({post.dislikes})</span>
                </button>
              </div>

              {isOwner && (
                <div>
                  {!confirmingDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(true)}
                      className="min-h-[44px] px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[#8b2635] hover:bg-[#8b2635]/10 inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>{ar.deletePost}</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onDelete(post.id)}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#8b2635] text-white"
                      >
                        {ar.confirmDelete}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingDelete(false)}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-[#0b1f3a]/15 text-[#0b1f3a]"
                      >
                        {ar.authCancel}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
