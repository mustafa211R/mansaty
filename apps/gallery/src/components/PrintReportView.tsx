import { ar, getProjectTypeLabel } from '../i18n';
import { ProjectPost } from '../types';
import { AvatarCircle } from './AvatarCircle';
import { BarcodeBox } from './BarcodeBox';
import { QrCodeBox } from './QrCodeBox';

interface PrintReportViewProps {
  post: ProjectPost | null;
}

export function PrintReportView({ post }: PrintReportViewProps) {
  if (!post) return null;
  const images = (post.projectImages || []).filter(Boolean).slice(0, 2);

  return (
    <div id="print-report-root" dir="rtl">
      <div className="w-full max-w-[182mm] mx-auto text-[#1d1d1f] space-y-6">
        {/* Formal Institutional Letterhead */}
        <header className="flex items-center justify-between gap-4 border-b-2 border-[#0b1f3a] pb-4 print-avoid-break">
          <div className="flex items-center gap-3.5">
            <img
              src={`${import.meta.env.BASE_URL}assets/aistudio/logo_28bb74ab.jfif`}
              alt={ar.brand}
              className="w-16 h-16 rounded-full border-2 border-[#c9a227] object-contain bg-white p-0.5 shrink-0"
            />
            <div className="space-y-0.5">
              <div className="text-xl font-extrabold text-[#0b1f3a]">{ar.brand}</div>
              <div className="text-xs font-bold text-[#a88212]">{ar.reportHeader}</div>
              <div className="text-[11px] text-[#636369]">{ar.developerCredit}</div>
            </div>
          </div>

          <div className="flex items-center gap-3 border-s border-[#0b1f3a]/15 ps-4">
            <div className="text-end text-xs space-y-1">
              <div>
                <span className="text-[#636369]">رقم التوثيق: </span>
                <span className="font-mono-tabular font-bold text-[#0b1f3a]">{post.id}</span>
              </div>
              <div>
                <span className="text-[#636369]">تاريخ النشر: </span>
                <span className="tabular-nums font-semibold text-[#0b1f3a]">
                  {post.publicationDate}
                </span>
              </div>
              <div>
                <span className="text-[#636369]">تاريخ الطباعة: </span>
                <span className="tabular-nums font-semibold text-[#0b1f3a]">
                  {new Date().toISOString().slice(0, 10)}
                </span>
              </div>
            </div>
            <BarcodeBox value={post.id} height={34} width={1.2} className="shrink-0" />
          </div>
        </header>

        {/* Formal Metadata Table */}
        <section className="border border-[#0b1f3a]/20 rounded-xl p-4 bg-[#faf8f3] print-avoid-break">
          <h1 className="text-2xl font-extrabold text-[#0b1f3a] leading-snug mb-3">
            {post.title}
          </h1>
          <div className="grid grid-cols-3 gap-4 text-xs border-t border-[#0b1f3a]/12 pt-3">
            <div>
              <div className="text-[#636369] mb-0.5">{ar.projectTypeLabel}</div>
              <div className="font-bold text-[#0b1f3a]">
                {getProjectTypeLabel(post.projectType)}
              </div>
            </div>
            <div>
              <div className="text-[#636369] mb-0.5">{ar.schoolLabel}</div>
              <div className="font-bold text-[#0b1f3a]">{post.school || '—'}</div>
            </div>
            <div>
              <div className="text-[#636369] mb-0.5">{ar.fieldCity}</div>
              <div className="font-bold text-[#0b1f3a]">{post.city}</div>
            </div>
          </div>
        </section>

        {/* Project Summary */}
        <section className="space-y-1.5 print-avoid-break">
          <h2 className="text-sm font-extrabold text-[#0b1f3a] border-b border-[#0b1f3a]/15 pb-1 print-heading-keep">
            {ar.projectSummary}
          </h2>
          <p className="text-sm leading-relaxed text-[#2a2a30]">{post.summary}</p>
        </section>

        {/* Project Images (Up to 2) */}
        {images.length > 0 && (
          <section className="space-y-2.5 print-avoid-break">
            <h2 className="text-sm font-extrabold text-[#0b1f3a] border-b border-[#0b1f3a]/15 pb-1 print-heading-keep">
              {ar.projectGallery}
            </h2>
            <div
              className={`grid gap-3 ${images.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}
            >
              {images.map((img, i) => (
                <div
                  key={`print-img-${i}`}
                  className="rounded-xl border border-[#0b1f3a]/20 bg-[#faf8f3] p-1.5"
                >
                  <img
                    src={img}
                    alt={`${post.title} (${i + 1})`}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-[75mm] object-contain rounded-lg"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Full Project Details (flows cleanly across pages if long) */}
        <section className="space-y-2">
          <h2 className="text-sm font-extrabold text-[#0b1f3a] border-b border-[#0b1f3a]/15 pb-1 print-heading-keep">
            {ar.projectDetails}
          </h2>
          <p className="text-sm leading-loose whitespace-pre-line text-[#1d1d1f]">
            {post.details}
          </p>
        </section>

        {/* Supervisors List */}
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold text-[#0b1f3a] border-b border-[#0b1f3a]/15 pb-1 print-heading-keep">
            {ar.supervisors} ({post.supervisors.length})
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {post.supervisors.map((sup) => (
              <div
                key={sup.id}
                className="flex items-center gap-3 p-2.5 rounded-xl border border-[#0b1f3a]/12 bg-[#faf8f3] print-avoid-break"
              >
                <AvatarCircle name={sup.name} photoUrl={sup.photoUrl} size="md" tone="gold" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#0b1f3a]">{sup.name}</div>
                  <div className="text-xs text-[#636369]">{sup.specialization}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Participating Students List */}
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold text-[#0b1f3a] border-b border-[#0b1f3a]/15 pb-1 print-heading-keep">
            {ar.students} ({post.students.length})
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {post.students.map((st) => (
              <div
                key={st.id}
                className="flex items-center gap-3 p-2.5 rounded-xl border border-[#0b1f3a]/12 bg-[#faf8f3] print-avoid-break"
              >
                <AvatarCircle name={st.name} photoUrl={st.photoUrl} size="md" tone="navy" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#0b1f3a]">{st.name}</div>
                  <div className="text-xs text-[#636369] leading-snug">{st.description}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Formal Verification Footer with Barcode + QR Code linking back to original post */}
        <footer className="border-t-2 border-[#0b1f3a] pt-4 mt-6 flex items-center justify-between gap-4 print-avoid-break">
          <div className="space-y-1.5 text-xs flex-1 min-w-0">
            <div className="font-extrabold text-[#0b1f3a]">{ar.qrSectionTitle}</div>
            <div className="text-[#636369]">{ar.qrSectionHint}</div>
            <div className="font-mono-tabular text-[11px] text-[#0b1f3a] break-all">
              {post.postUrl}
            </div>
            <div className="text-[#636369] pt-1 tabular-nums">
              {ar.like}: {post.likes} · {ar.dislike}: {post.dislikes} · {ar.viewsLabel}:{' '}
              {post.views || 0}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex flex-col items-center gap-1">
              <BarcodeBox value={post.id} height={48} width={1.45} />
              <span className="text-[10px] font-bold text-[#636369]">{ar.barcodeLabel}</span>
            </div>
            <QrCodeBox value={post.postUrl} size={108} className="shrink-0" />
          </div>
        </footer>
      </div>
    </div>
  );
}
