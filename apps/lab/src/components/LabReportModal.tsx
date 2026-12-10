import React, { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  Check,
  Download,
  FileCode2,
  ImagePlus,
  Printer,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  getLabReportDraft,
  ScienceLabId,
  setLabReportDraft,
} from '../data/officeMeta';
import {
  captureStageSnapshot,
  downloadDataUrl,
  downloadHtmlReport,
} from '../utils/stageCapture';

export interface LabReportModalProps {
  open: boolean;
  onClose: () => void;
  labId: ScienceLabId;
  expId: string;
  defaultTitle: string;
  stageLabel: string;
  studentName: string;
  goal: string;
  law?: string;
  tools?: string[];
  defaultObservations?: string;
  defaultConclusion: string;
  logHeaders: string[];
  savedLogs: Array<Array<string | number>>;
  stageRef: React.RefObject<HTMLDivElement | null>;
  accentColorHex?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const LabReportModal: React.FC<LabReportModalProps> = ({
  open,
  onClose,
  labId,
  expId,
  defaultTitle,
  stageLabel,
  studentName,
  goal,
  law,
  tools = [],
  defaultObservations = '',
  defaultConclusion,
  logHeaders,
  savedLogs,
  stageRef,
  accentColorHex = '#0369a1',
}) => {
  const [title, setTitle] = useState(defaultTitle);
  const [author, setAuthor] = useState(studentName || '');
  const [grade, setGrade] = useState(stageLabel);
  const [toolsText, setToolsText] = useState(tools.join('، '));
  const [observations, setObservations] = useState(defaultObservations);
  const [conclusion, setConclusion] = useState(defaultConclusion);
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const refreshSnapshot = useCallback(async () => {
    setCapturing(true);
    try {
      const url = await captureStageSnapshot(stageRef.current);
      if (url) setSnapshotUrl(url);
    } finally {
      setCapturing(false);
    }
  }, [stageRef]);

  useEffect(() => {
    if (!open) return;
    const saved = getLabReportDraft(labId, expId);
    setTitle(saved.title || defaultTitle);
    setAuthor(saved.author ?? (studentName || ''));
    setGrade(saved.grade || stageLabel);
    setToolsText(saved.toolsText ?? tools.join('، '));
    setObservations(saved.observations ?? defaultObservations);
    setConclusion(saved.conclusion ?? defaultConclusion);
    if (saved.customImage) {
      setSnapshotUrl(saved.customImage);
    } else {
      void refreshSnapshot();
    }
  }, [
    open,
    labId,
    expId,
    defaultTitle,
    studentName,
    stageLabel,
    tools,
    defaultObservations,
    defaultConclusion,
    refreshSnapshot,
  ]);

  const persistDraft = useCallback(
    (overrides?: Partial<{
      title: string;
      author: string;
      grade: string;
      toolsText: string;
      observations: string;
      conclusion: string;
      customImage?: string;
    }>) => {
      setLabReportDraft(labId, expId, {
        title: overrides?.title ?? title,
        author: overrides?.author ?? author,
        grade: overrides?.grade ?? grade,
        toolsText: overrides?.toolsText ?? toolsText,
        observations: overrides?.observations ?? observations,
        conclusion: overrides?.conclusion ?? conclusion,
        customImage: overrides?.customImage,
        updatedAt: Date.now(),
      });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 1400);
    },
    [labId, expId, title, author, grade, toolsText, observations, conclusion],
  );

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSnapshotUrl(reader.result);
        persistDraft({ customImage: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetToDefaults = () => {
    setTitle(defaultTitle);
    setGrade(stageLabel);
    setToolsText(tools.join('، '));
    setObservations(defaultObservations);
    setConclusion(defaultConclusion);
    void refreshSnapshot();
    setLabReportDraft(labId, expId, {
      title: defaultTitle,
      author,
      grade: stageLabel,
      toolsText: tools.join('، '),
      observations: defaultObservations,
      conclusion: defaultConclusion,
      updatedAt: Date.now(),
    });
  };

  const handleDownloadHtml = () => {
    persistDraft();
    const tableHtml =
      savedLogs.length > 0
        ? `<h3>القياسات والنتائج المسجلة</h3>
          <table>
            <thead><tr>${logHeaders.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
            <tbody>${savedLogs
              .map(
                (row) =>
                  `<tr>${row.map((cell) => `<td>${escapeHtml(String(cell))}</td>`).join('')}</tr>`,
              )
              .join('')}</tbody>
          </table>`
        : '';

    const imgHtml = snapshotUrl
      ? `<div class="shot"><h3>لقطة التجربة العملية</h3><img src="${snapshotUrl}" alt="${escapeHtml(title)}" /></div>`
      : '';

    const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)}</title>
<style>
  body { font-family: Tahoma, Arial, sans-serif; margin: 28px; color: #0f172a; line-height: 1.75; }
  .head { border-bottom: 3px solid ${accentColorHex}; padding-bottom: 12px; margin-bottom: 18px; }
  h1 { margin: 0 0 6px; font-size: 22px; color: ${accentColorHex}; }
  .meta { font-size: 13px; color: #475569; }
  h3 { font-size: 15px; color: ${accentColorHex}; margin: 16px 0 6px; }
  .box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 14px; white-space: pre-wrap; }
  .law { direction: ltr; text-align: left; font-family: monospace; background: #f1f5f9; padding: 10px; border-radius: 8px; border: 1px solid #cbd5e1; }
  .shot img { max-width: 100%; border-radius: 10px; border: 1px solid #cbd5e1; display: block; margin: 8px auto; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
  th, td { border: 1px solid #cbd5e1; padding: 7px; text-align: center; }
  th { background: #e2e8f0; }
</style>
</head>
<body>
  <div class="head">
    <h1>${escapeHtml(title)}</h1>
    <div class="meta">اسم الطالب: <strong>${escapeHtml(author || 'غير محدد')}</strong> | الصف: <strong>${escapeHtml(grade)}</strong> | التاريخ: ${new Date().toLocaleDateString('ar-IQ')}</div>
  </div>
  <h3>الهدف من التجربة</h3>
  <div class="box">${escapeHtml(goal)}</div>
  ${toolsText.trim() ? `<h3>الأدوات والمواد</h3><div class="box">${escapeHtml(toolsText)}</div>` : ''}
  ${imgHtml}
  ${law ? `<h3>القانون / المبدأ العلمي</h3><div class="law">${escapeHtml(law)}</div>` : ''}
  ${tableHtml}
  <h3>المشاهدة العملية والملاحظات</h3>
  <div class="box">${escapeHtml(observations || 'لم تُكتب مشاهدات إضافية بعد.')}</div>
  <h3>الاستنتاج العلمي</h3>
  <div class="box">${escapeHtml(conclusion)}</div>
</body>
</html>`;

    downloadHtmlReport(html, `تقرير_${expId}.html`);
  };

  if (!open) return null;

  return (
    <div className="print-report-root fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-2 sm:p-4">
      <div className="print-report-card w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-2xl bg-white text-slate-900 shadow-2xl overflow-hidden border border-slate-200">
        {/* Top Action Bar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 bg-slate-50">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-extrabold text-slate-900">تقرير التجربة التفاعلي</h2>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                <Check className="w-3.5 h-3.5" /> تم الحفظ
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {snapshotUrl && (
              <button
                type="button"
                onClick={() => downloadDataUrl(snapshotUrl, `صورة_${expId}.png`)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-800 cursor-pointer"
                title="تنزيل صورة التجربة PNG"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">حفظ الصورة</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
              title="تنزيل تقرير جاهز بالصورة والجدول"
            >
              <FileCode2 className="w-3.5 h-3.5" />
              <span>تنزيل التقرير</span>
            </button>
            <button
              type="button"
              onClick={() => {
                persistDraft();
                try {
                  window.print();
                } catch {
                  // Fallback handled via HTML download
                }
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-sky-700 hover:bg-sky-800 px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 cursor-pointer"
              aria-label="إغلاق التقرير"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Editable & Printable Report Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs leading-relaxed">
          {/* Header fields */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-3 border-b border-slate-200">
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">عنوان التقرير</label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  persistDraft({ title: e.target.value });
                }}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-extrabold text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">اسم الطالب</label>
              <input
                type="text"
                value={author}
                placeholder="اكتب اسمك الكامل"
                onChange={(e) => {
                  setAuthor(e.target.value);
                  persistDraft({ author: e.target.value });
                }}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">الصف / المرحلة</label>
              <input
                type="text"
                value={grade}
                onChange={(e) => {
                  setGrade(e.target.value);
                  persistDraft({ grade: e.target.value });
                }}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">التاريخ</label>
              <div className="rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-xs font-mono-num text-slate-700">
                {new Date().toLocaleDateString('ar-IQ')}
              </div>
            </div>
          </div>

          {/* Live Captured Apparatus / Map / Circuit Image */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-slate-800">صورة التجربة من المختبر:</strong>
              <div className="no-print flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void refreshSnapshot()}
                  disabled={capturing}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-2.5 py-1 text-[11px] font-bold cursor-pointer disabled:opacity-60"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{capturing ? 'جاري الالتقاط...' : 'التقاط لقطة جديدة'}</span>
                </button>
                <label className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>إرفاق صورة</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadImage}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {snapshotUrl ? (
              <div className="overflow-hidden rounded-lg border border-slate-300 bg-slate-900">
                <img
                  src={snapshotUrl}
                  alt={title}
                  className="w-full max-h-64 object-contain mx-auto block"
                />
              </div>
            ) : (
              <div className="py-8 text-center text-slate-500 border border-dashed border-slate-300 rounded-lg">
                اضغط «التقاط لقطة جديدة» لإدراج صورة حيّة من منصة التجربة.
              </div>
            )}
          </div>

          {/* Goal & Tools */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <strong className="text-sky-900 block mb-1">الهدف من النشاط:</strong>
              <p className="text-slate-700">{goal}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <label className="block text-sky-900 font-bold mb-1">الأدوات والمواد (قابل للتعديل):</label>
              <textarea
                rows={2}
                value={toolsText}
                onChange={(e) => {
                  setToolsText(e.target.value);
                  persistDraft({ toolsText: e.target.value });
                }}
                className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs text-slate-800 focus:border-sky-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Scientific Law */}
          {law && (
            <div>
              <strong className="text-sky-900 block mb-1">القانون / المبدأ العلمي:</strong>
              <div dir="ltr" className="rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 font-mono-num text-slate-800">
                {law}
              </div>
            </div>
          )}

          {/* Recorded Measurements Table */}
          {savedLogs.length > 0 && (
            <div>
              <strong className="text-sky-900 block mb-1">القياسات والبيانات المسجلة ({savedLogs.length}):</strong>
              <div className="overflow-x-auto rounded-lg border border-slate-300">
                <table className="w-full text-center text-xs tabular-nums">
                  <thead className="bg-slate-100">
                    <tr>
                      {logHeaders.map((h, i) => (
                        <th key={i} className="border-b border-slate-300 p-2 font-bold text-slate-800">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {savedLogs.map((r, ri) => (
                      <tr key={ri} className="border-t border-slate-200">
                        {r.map((c, ci) => (
                          <td key={ci} className="p-1.5 text-slate-700">
                            {c}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Student Written Observations */}
          <div>
            <label className="block text-sky-900 font-bold mb-1">
              المشاهدة العملية والملاحظات (اكتب مشاهداتك هنا):
            </label>
            <textarea
              rows={3}
              value={observations}
              placeholder="اكتب ما لاحظته عند تغيير المتغيرات أو تنفيذ خطوات التجربة..."
              onChange={(e) => {
                setObservations(e.target.value);
                persistDraft({ observations: e.target.value });
              }}
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs leading-relaxed text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          {/* Student Written Conclusion */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-sky-900 font-bold">
                الاستنتاج العلمي النهائي (قابل للتعديل):
              </label>
              <button
                type="button"
                onClick={handleResetToDefaults}
                className="no-print inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> استعادة النص الافتراضي
              </button>
            </div>
            <textarea
              rows={3}
              value={conclusion}
              onChange={(e) => {
                setConclusion(e.target.value);
                persistDraft({ conclusion: e.target.value });
              }}
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs leading-relaxed text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
