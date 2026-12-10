import {
  Archive,
  BarChart3,
  CloudUpload,
  KeyRound,
  Minus,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { ar, getProjectTypeLabel } from '../i18n';
import {
  ArchiveStatus,
  PROJECT_TYPES,
  ProjectPost,
  StudentParticipant,
  SupervisorInfo,
} from '../types';
import { fileToResizedDataUrl, sha256Hex } from '../utils/imageUtils';
import { computeSmartAnalytics } from '../utils/smartTracking';
import { AvatarCircle } from './AvatarCircle';
import { QrCodeBox } from './QrCodeBox';

interface OwnerStudioModalProps {
  open: boolean;
  ownerToken: string;
  posts: ProjectPost[];
  onClose: () => void;
  onPublished: (post: ProjectPost, message: string) => void;
  onPulledPosts: (posts: ProjectPost[]) => void;
}

function makePostId() {
  const yr = new Date().getFullYear();
  const rnd = Math.floor(1000 + Math.random() * 9000);
  return `TPG-${yr}-${rnd}`;
}

function emptyStudent(idx: number): StudentParticipant {
  return { id: `st-${Date.now()}-${idx}`, name: '', description: '', photoUrl: '' };
}

function emptySupervisor(idx: number): SupervisorInfo {
  return { id: `sup-${Date.now()}-${idx}`, name: '', specialization: '', photoUrl: '' };
}

export function OwnerStudioModal({
  open,
  ownerToken,
  posts,
  onClose,
  onPublished,
  onPulledPosts,
}: OwnerStudioModalProps) {
  const [activeTab, setActiveTab] = useState<'publish' | 'tracking'>('publish');

  const [postId, setPostId] = useState(() => makePostId());
  const [title, setTitle] = useState('');
  const [projectType, setProjectType] = useState<string>('general');
  const [school, setSchool] = useState('');
  const [city, setCity] = useState('');
  const [publicationDate, setPublicationDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [studentsCount, setStudentsCount] = useState(2);
  const [students, setStudents] = useState<StudentParticipant[]>([
    emptyStudent(1),
    emptyStudent(2),
  ]);
  const [supervisorsCount, setSupervisorsCount] = useState(1);
  const [supervisors, setSupervisors] = useState<SupervisorInfo[]>([emptySupervisor(1)]);
  const [projectImages, setProjectImages] = useState<string[]>(['', '']);
  const [confirmCode, setConfirmCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [archiveStatus, setArchiveStatus] = useState<ArchiveStatus | null>(null);
  const [syncMessage, setSyncMessage] = useState('');
  const [syncBusy, setSyncBusy] = useState(false);

  const smartAnalytics = useMemo(() => computeSmartAnalytics(posts), [posts]);

  const previewUrl = useMemo(() => {
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    return `${base}/post/${encodeURIComponent(postId.trim() || 'TPG-NEW')}`;
  }, [postId]);

  useEffect(() => {
    if (!open || !ownerToken) return;
    setConfirmCode('');
    setFormError('');
    fetch('/api/archive/status', {
      headers: { Authorization: `Bearer ${ownerToken}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setArchiveStatus(data);
      })
      .catch(() => {});
  }, [open, ownerToken]);

  const updateStudentsCount = (next: number) => {
    const clamped = Math.max(1, Math.min(10, next));
    setStudentsCount(clamped);
    setStudents((prev) => {
      if (clamped > prev.length) {
        return [
          ...prev,
          ...Array.from({ length: clamped - prev.length }, (_, i) =>
            emptyStudent(prev.length + i + 1)
          ),
        ];
      }
      return prev.slice(0, clamped);
    });
  };

  const updateSupervisorsCount = (next: number) => {
    const clamped = Math.max(1, Math.min(6, next));
    setSupervisorsCount(clamped);
    setSupervisors((prev) => {
      if (clamped > prev.length) {
        return [
          ...prev,
          ...Array.from({ length: clamped - prev.length }, (_, i) =>
            emptySupervisor(prev.length + i + 1)
          ),
        ];
      }
      return prev.slice(0, clamped);
    });
  };

  const handlePublishSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim() || !school.trim() || !city.trim() || !summary.trim() || !details.trim()) {
      setFormError('يرجى إكمال العنوان والمدرسة والمدينة والملخص والتفاصيل.');
      return;
    }

    const validStudents = students.filter((s) => s.name.trim());
    const validSupervisors = supervisors.filter((s) => s.name.trim());
    if (validStudents.length === 0 || validSupervisors.length === 0) {
      setFormError('أضف اسم طالب واحد ومشرف واحد على الأقل.');
      return;
    }

    const trimmedCode = confirmCode.trim();
    if (!trimmedCode) {
      setFormError('يرجى إدخال رمز التحقق لتأكيد طلب نشر المشروع.');
      return;
    }

    setSubmitting(true);
    try {
      const verificationCodeHash = await sha256Hex(trimmedCode);
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          id: postId.trim(),
          title: title.trim(),
          projectType,
          school: school.trim(),
          city: city.trim(),
          publicationDate,
          summary: summary.trim(),
          details: details.trim(),
          students: validStudents,
          supervisors: validSupervisors,
          projectImages: projectImages.map((x) => x.trim()).filter(Boolean).slice(0, 2),
          ...(verificationCodeHash
            ? { verificationCodeHash }
            : { verificationCode: trimmedCode }),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.post) {
        setFormError(data.error || 'تعذر نشر المشروع.');
        return;
      }

      setPostId(makePostId());
      setTitle('');
      setProjectType('general');
      setSchool('');
      setCity('');
      setSummary('');
      setDetails('');
      setStudentsCount(2);
      setStudents([emptyStudent(1), emptyStudent(2)]);
      setSupervisorsCount(1);
      setSupervisors([emptySupervisor(1)]);
      setProjectImages(['', '']);
      setConfirmCode('');
      onPublished(data.post, ar.publishSuccess);
    } catch {
      setFormError('حدث خطأ أثناء الاتصال بالخادم.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckArchive = async () => {
    setSyncBusy(true);
    setSyncMessage('');
    try {
      const res = await fetch('/api/archive/status', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      const data: ArchiveStatus = await res.json();
      setArchiveStatus(data);
      setSyncMessage(
        data.remoteConnected
          ? `الأرشيف السحابي متصل وجاهز (${data.rows ?? 0} مشاريع محفوظة).`
          : 'أرشيف المنصة المحلي جاهز ويعمل بكفاءة.'
      );
    } finally {
      setSyncBusy(false);
    }
  };

  const handleSyncArchive = async () => {
    setSyncBusy(true);
    setSyncMessage('');
    try {
      const res = await fetch('/api/archive/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      const data = await res.json();
      if (res.ok && data.ok && Array.isArray(data.posts)) {
        onPulledPosts(data.posts);
        setSyncMessage(`تم تحديث الأرشيف بنجاح (${data.count} مشروع).`);
      } else {
        setSyncMessage(data.error || 'تعذر تحديث الأرشيف.');
      }
    } catch {
      setSyncMessage('تعذر تحديث الأرشيف.');
    } finally {
      setSyncBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="no-print fixed inset-0 z-50 bg-[#071528]/75 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-5 overflow-clip overscroll-none"
          role="dialog"
          aria-modal="true"
          aria-labelledby="studio-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-4xl bg-white rounded-t-3xl sm:rounded-2xl border border-[#0b1f3a]/15 shadow-2xl overflow-clip max-h-[90dvh] flex flex-col"
          >
            {/* Header */}
            <div className="bg-[#0b1f3a] text-white px-4 sm:px-6 py-4 border-b-2 border-[#c9a227]/60 flex items-center justify-between gap-3 shrink-0">
              <h2 id="studio-title" className="text-base sm:text-lg font-bold">
                {ar.studioTitle}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={ar.close}
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Segmented Tab Switch */}
            <div className="px-4 sm:px-6 pt-3 pb-2.5 bg-[#faf8f3] border-b border-[#0b1f3a]/10 flex items-center gap-2 shrink-0 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab('publish')}
                className={`min-h-[42px] px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'publish'
                    ? 'bg-[#0b1f3a] text-white'
                    : 'bg-white text-[#0b1f3a] border border-[#0b1f3a]/12 hover:bg-[#f2ede2]'
                }`}
              >
                <CloudUpload className="w-4 h-4 text-[#c9a227]" />
                <span>{ar.tabPublish}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('tracking')}
                className={`min-h-[42px] px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'tracking'
                    ? 'bg-[#0b1f3a] text-white'
                    : 'bg-white text-[#0b1f3a] border border-[#0b1f3a]/12 hover:bg-[#f2ede2]'
                }`}
              >
                <BarChart3 className="w-4 h-4 text-[#c9a227]" />
                <span>{ar.tabTracking}</span>
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto overscroll-contain p-4 sm:p-6 flex-1 min-h-0 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
              {activeTab === 'publish' ? (
                <form onSubmit={handlePublishSubmit} className="space-y-6">
                  {/* Auto-generated Post ID + Unique Link + QR Preview */}
                  <div className="bg-[#faf8f3] rounded-2xl p-4 border border-[#0b1f3a]/10 flex flex-col sm:flex-row items-center gap-4 justify-between">
                    <div className="flex-1 w-full space-y-2">
                      <label className="block text-xs font-bold text-[#0b1f3a]">
                        {ar.fieldPostId}
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          readOnly
                          value={postId}
                          className="flex-1 px-3 py-2 rounded-xl border border-[#0b1f3a]/15 bg-white text-sm font-mono-tabular text-[#0b1f3a]"
                        />
                        <button
                          type="button"
                          onClick={() => setPostId(makePostId())}
                          title="تحديث المعرّف التلقائي"
                          className="min-h-[40px] px-3 rounded-xl border border-[#0b1f3a]/15 bg-white hover:bg-[#f2ede2] text-[#0b1f3a]"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="font-mono-tabular text-[11px] text-[#636369] break-all">
                        {previewUrl}
                      </div>
                    </div>
                    <QrCodeBox value={previewUrl} size={96} className="shrink-0" />
                  </div>

                  {/* Title & Project Type */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-[#0b1f3a] mb-1.5">
                        {ar.fieldTitle} *
                      </label>
                      <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#0b1f3a]/15 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#c9a227]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#0b1f3a] mb-1.5">
                        {ar.fieldProjectType} *
                      </label>
                      <select
                        value={projectType}
                        onChange={(e) => setProjectType(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#0b1f3a]/15 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#c9a227]"
                      >
                        {PROJECT_TYPES.map((item) => (
                          <option key={item.value} value={item.value}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* School, City & Date */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#0b1f3a] mb-1.5">
                        {ar.fieldSchool} *
                      </label>
                      <input
                        type="text"
                        required
                        value={school}
                        onChange={(e) => setSchool(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#0b1f3a]/15 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#c9a227]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#0b1f3a] mb-1.5">
                        {ar.fieldCity} *
                      </label>
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#0b1f3a]/15 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#c9a227]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#0b1f3a] mb-1.5">
                        {ar.fieldDate}
                      </label>
                      <input
                        type="date"
                        value={publicationDate}
                        onChange={(e) => setPublicationDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#0b1f3a]/15 bg-white text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#c9a227]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0b1f3a] mb-1.5">
                      {ar.fieldSummary} *
                    </label>
                    <input
                      type="text"
                      required
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#0b1f3a]/15 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#c9a227]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0b1f3a] mb-1.5">
                      {ar.fieldDetails} *
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={details}
                      onChange={(e) => setDetails(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#0b1f3a]/15 bg-white text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#c9a227]"
                    />
                  </div>

                  {/* Supervisors Section */}
                  <div className="border-t border-[#0b1f3a]/10 pt-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#0b1f3a]">{ar.supervisors}</h3>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-[#636369]">{ar.fieldSupervisorsCount}:</span>
                        <div className="inline-flex items-center rounded-xl border border-[#0b1f3a]/15 bg-[#faf8f3]">
                          <button
                            type="button"
                            onClick={() => updateSupervisorsCount(supervisorsCount - 1)}
                            className="w-9 h-9 flex items-center justify-center text-[#0b1f3a]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-bold tabular-nums">
                            {supervisorsCount}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateSupervisorsCount(supervisorsCount + 1)}
                            className="w-9 h-9 flex items-center justify-center text-[#0b1f3a]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {supervisors.map((sup, idx) => (
                        <div
                          key={sup.id}
                          className="p-3.5 rounded-xl border border-[#0b1f3a]/10 bg-[#faf8f3]/70 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                        >
                          <div className="sm:col-span-3 flex items-center gap-2.5">
                            <AvatarCircle
                              name={sup.name || `م${idx + 1}`}
                              photoUrl={sup.photoUrl}
                              size="md"
                              tone="gold"
                            />
                            <label className="relative cursor-pointer min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-[#0b1f3a]/15 text-xs font-semibold text-[#0b1f3a] hover:bg-[#f2ede2] inline-flex items-center gap-1 whitespace-nowrap">
                              <Upload className="w-3.5 h-3.5" />
                              <span>{ar.uploadImage}</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (ev) => {
                                  const file = ev.target.files?.[0];
                                  ev.target.value = '';
                                  if (!file) return;
                                  const dataUrl = await fileToResizedDataUrl(file, 360);
                                  setSupervisors((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, photoUrl: dataUrl } : item
                                    )
                                  );
                                }}
                              />
                            </label>
                          </div>
                          <div className="sm:col-span-4">
                            <input
                              type="text"
                              value={sup.name}
                              placeholder={`${ar.supervisorName} #${idx + 1}`}
                              onChange={(e) =>
                                setSupervisors((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, name: e.target.value } : item
                                  )
                                )
                              }
                              className="w-full px-3 py-2 rounded-lg border border-[#0b1f3a]/15 bg-white text-xs sm:text-sm"
                            />
                          </div>
                          <div className="sm:col-span-5">
                            <input
                              type="text"
                              value={sup.specialization}
                              placeholder={ar.supervisorSpec}
                              onChange={(e) =>
                                setSupervisors((prev) =>
                                  prev.map((item, i) =>
                                    i === idx
                                      ? { ...item, specialization: e.target.value }
                                      : item
                                  )
                                )
                              }
                              className="w-full px-3 py-2 rounded-lg border border-[#0b1f3a]/15 bg-white text-xs sm:text-sm"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Students Section */}
                  <div className="border-t border-[#0b1f3a]/10 pt-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#0b1f3a]">{ar.students}</h3>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-[#636369]">{ar.fieldStudentsCount}:</span>
                        <div className="inline-flex items-center rounded-xl border border-[#0b1f3a]/15 bg-[#faf8f3]">
                          <button
                            type="button"
                            onClick={() => updateStudentsCount(studentsCount - 1)}
                            className="w-9 h-9 flex items-center justify-center text-[#0b1f3a]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-bold tabular-nums">
                            {studentsCount}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateStudentsCount(studentsCount + 1)}
                            className="w-9 h-9 flex items-center justify-center text-[#0b1f3a]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {students.map((st, idx) => (
                        <div
                          key={st.id}
                          className="p-3.5 rounded-xl border border-[#0b1f3a]/10 bg-[#faf8f3]/70 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                        >
                          <div className="sm:col-span-3 flex items-center gap-2.5">
                            <AvatarCircle
                              name={st.name || `ط${idx + 1}`}
                              photoUrl={st.photoUrl}
                              size="md"
                              tone="navy"
                            />
                            <label className="relative cursor-pointer min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-[#0b1f3a]/15 text-xs font-semibold text-[#0b1f3a] hover:bg-[#f2ede2] inline-flex items-center gap-1 whitespace-nowrap">
                              <Upload className="w-3.5 h-3.5" />
                              <span>{ar.uploadImage}</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (ev) => {
                                  const file = ev.target.files?.[0];
                                  ev.target.value = '';
                                  if (!file) return;
                                  const dataUrl = await fileToResizedDataUrl(file, 360);
                                  setStudents((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, photoUrl: dataUrl } : item
                                    )
                                  );
                                }}
                              />
                            </label>
                          </div>
                          <div className="sm:col-span-4">
                            <input
                              type="text"
                              value={st.name}
                              placeholder={`${ar.studentName} #${idx + 1}`}
                              onChange={(e) =>
                                setStudents((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, name: e.target.value } : item
                                  )
                                )
                              }
                              className="w-full px-3 py-2 rounded-lg border border-[#0b1f3a]/15 bg-white text-xs sm:text-sm"
                            />
                          </div>
                          <div className="sm:col-span-5">
                            <input
                              type="text"
                              value={st.description}
                              placeholder={ar.studentDesc}
                              onChange={(e) =>
                                setStudents((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, description: e.target.value } : item
                                  )
                                )
                              }
                              className="w-full px-3 py-2 rounded-lg border border-[#0b1f3a]/15 bg-white text-xs sm:text-sm"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Project Images (Up to 2) — Clicking the slot opens the system file picker directly */}
                  <div className="border-t border-[#0b1f3a]/10 pt-5 space-y-3">
                    <h3 className="text-sm font-bold text-[#0b1f3a]">{ar.projectImagesLabel}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {[0, 1].map((slotIdx) => (
                        <div
                          key={`proj-slot-${slotIdx}`}
                          className="relative rounded-xl border border-dashed border-[#0b1f3a]/25 bg-[#faf8f3] overflow-hidden"
                        >
                          <label className="relative block cursor-pointer p-3.5 hover:bg-[#f2ede2]/70 transition-colors">
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (ev) => {
                                const file = ev.target.files?.[0];
                                ev.target.value = '';
                                if (!file) return;
                                const dataUrl = await fileToResizedDataUrl(file, 1200);
                                setProjectImages((prev) =>
                                  prev.map((item, i) => (i === slotIdx ? dataUrl : item))
                                );
                              }}
                            />
                            {projectImages[slotIdx] ? (
                              <div className="space-y-2">
                                <div className="aspect-[16/10] rounded-lg overflow-hidden border border-[#0b1f3a]/10 bg-white">
                                  <img
                                    src={projectImages[slotIdx]}
                                    alt={`معاينة الصورة ${slotIdx + 1}`}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="text-center text-xs font-semibold text-[#0b1f3a]">
                                  اضغط لاستبدال الصورة ({slotIdx + 1})
                                </div>
                              </div>
                            ) : (
                              <div className="aspect-[16/10] flex flex-col items-center justify-center gap-2 text-center">
                                <div className="w-11 h-11 rounded-full bg-[#0b1f3a] text-white flex items-center justify-center">
                                  <Upload className="w-5 h-5 text-[#c9a227]" />
                                </div>
                                <span className="text-xs font-bold text-[#0b1f3a]">
                                  {ar.uploadImage} ({slotIdx + 1})
                                </span>
                                <span className="text-[11px] text-[#636369]">
                                  اضغط لاختيار صورة من جهازك
                                </span>
                              </div>
                            )}
                          </label>
                          {projectImages[slotIdx] && (
                            <button
                              type="button"
                              onClick={() =>
                                setProjectImages((prev) =>
                                  prev.map((item, i) => (i === slotIdx ? '' : item))
                                )
                              }
                              className="absolute top-2.5 end-2.5 w-8 h-8 rounded-lg bg-white/95 shadow-sm border border-[#0b1f3a]/15 flex items-center justify-center text-[#8b2635] hover:bg-[#8b2635] hover:text-white transition-colors"
                              aria-label="حذف الصورة"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Per-Publish Verification Code Confirmation */}
                  <div className="p-4 rounded-2xl bg-[#faf8f3] border border-[#0b1f3a]/15 space-y-2">
                    <label
                      htmlFor="publish-confirm-code"
                      className="block text-xs font-bold text-[#0b1f3a]"
                    >
                      {ar.verifyBeforePublishLabel} *
                    </label>
                    <p className="text-[11.5px] text-[#636369]">{ar.verifyBeforePublishHint}</p>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[#a88212] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                      <input
                        id="publish-confirm-code"
                        type="password"
                        required
                        value={confirmCode}
                        onChange={(e) => setConfirmCode(e.target.value)}
                        placeholder={ar.authPlaceholder}
                        className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-[#0b1f3a]/20 bg-white text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#c9a227]"
                      />
                    </div>
                  </div>

                  {formError && (
                    <div className="p-3 rounded-xl bg-[#8b2635]/10 text-[#8b2635] text-xs font-semibold">
                      {formError}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#0b1f3a]/10">
                    <button
                      type="button"
                      onClick={onClose}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-[#0b1f3a]/15 text-xs sm:text-sm font-semibold text-[#0b1f3a]"
                    >
                      {ar.authCancel}
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="min-h-[44px] px-6 py-2 rounded-xl bg-[#0b1f3a] text-white text-xs sm:text-sm font-bold hover:bg-[#132f55] disabled:opacity-60 inline-flex items-center gap-2 transition-colors"
                    >
                      <Send className="w-4 h-4 text-[#c9a227]" />
                      <span>{submitting ? ar.publishing : ar.publishSubmit}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-6">
                  {/* Archive Status & Sync */}
                  <div className="p-4 sm:p-5 rounded-2xl border border-[#0b1f3a]/10 bg-[#faf8f3] space-y-3">
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-[#0b1f3a] flex items-center gap-2">
                        <Archive className="w-4 h-4 text-[#a88212]" />
                        <span>{ar.archiveCardTitle}</span>
                      </h3>
                      <p className="text-xs text-[#636369] leading-relaxed">{ar.archiveCardDesc}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={syncBusy}
                        onClick={handleCheckArchive}
                        className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#0b1f3a] text-white text-xs font-bold hover:bg-[#132f55] disabled:opacity-50"
                      >
                        {ar.checkArchiveBtn}
                      </button>
                      <button
                        type="button"
                        disabled={syncBusy}
                        onClick={handleSyncArchive}
                        className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#c9a227] text-[#0b1f3a] hover:bg-[#d8b136] text-xs font-bold disabled:opacity-50 inline-flex items-center gap-1.5"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{ar.syncArchiveBtn}</span>
                      </button>
                    </div>

                    {archiveStatus && !syncMessage && (
                      <div className="text-xs text-[#636369]">
                        {archiveStatus.remoteConnected
                          ? 'حالة الأرشيف: متصل ومزامن'
                          : 'حالة الأرشيف: جاهز'}
                      </div>
                    )}

                    {syncMessage && (
                      <div className="p-3 rounded-xl bg-white border border-[#0b1f3a]/10 text-xs font-semibold text-[#0b1f3a]">
                        {syncMessage}
                      </div>
                    )}
                  </div>

                  {/* Smart Content & Likes Tracking Analytics */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-[#0b1f3a]">{ar.topTopicsTitle}</h3>

                    {posts.length === 0 ? (
                      <div className="p-6 rounded-2xl border border-[#0b1f3a]/10 text-center text-xs text-[#636369]">
                        {ar.emptyTitle}
                      </div>
                    ) : (
                      <>
                        <div className="overflow-x-auto rounded-xl border border-[#0b1f3a]/10">
                          <table className="w-full text-xs text-start">
                            <thead className="bg-[#faf8f3] text-[#0b1f3a] border-b border-[#0b1f3a]/10">
                              <tr>
                                <th className="py-2.5 px-3 font-bold text-start">{ar.fieldTitle}</th>
                                <th className="py-2.5 px-3 font-bold text-start">
                                  {ar.projectTypeLabel}
                                </th>
                                <th className="py-2.5 px-3 font-bold text-start">
                                  {ar.schoolLabel}
                                </th>
                                <th className="py-2.5 px-3 font-bold text-center">{ar.like}</th>
                                <th className="py-2.5 px-3 font-bold text-center">{ar.viewsLabel}</th>
                                <th className="py-2.5 px-3 font-bold text-center">
                                  {ar.engagementScoreLabel}
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#0b1f3a]/8">
                              {smartAnalytics.rankedPosts.map(({ post, score }) => (
                                <tr key={post.id} className="hover:bg-[#faf8f3]/70">
                                  <td className="py-2.5 px-3 font-semibold text-[#0b1f3a] max-w-[220px] truncate">
                                    {post.title}
                                  </td>
                                  <td className="py-2.5 px-3 text-[#636369]">
                                    {getProjectTypeLabel(post.projectType)}
                                  </td>
                                  <td className="py-2.5 px-3 text-[#636369]">{post.school || '—'}</td>
                                  <td className="py-2.5 px-3 text-center tabular-nums font-bold text-[#0b1f3a]">
                                    {post.likes}
                                  </td>
                                  <td className="py-2.5 px-3 text-center tabular-nums text-[#636369]">
                                    {post.views || 0}
                                  </td>
                                  <td className="py-2.5 px-3 text-center tabular-nums font-bold text-[#a88212]">
                                    {score}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="p-4 rounded-xl border border-[#0b1f3a]/10 space-y-2">
                            <div className="text-xs font-bold text-[#0b1f3a]">
                              {ar.typesFilterTitle}
                            </div>
                            <div className="space-y-1.5">
                              {smartAnalytics.topTypes.map((item) => (
                                <div
                                  key={item.projectType}
                                  className="flex items-center justify-between text-xs"
                                >
                                  <span className="text-[#0b1f3a] font-medium">
                                    {getProjectTypeLabel(item.projectType)}
                                  </span>
                                  <span className="text-[#636369] tabular-nums">
                                    {item.count} · {item.likes} {ar.like}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="p-4 rounded-xl border border-[#0b1f3a]/10 space-y-2">
                            <div className="text-xs font-bold text-[#0b1f3a]">
                              {ar.fieldSchool}
                            </div>
                            <div className="space-y-1.5">
                              {smartAnalytics.topSchools.map((item) => (
                                <div
                                  key={item.school}
                                  className="flex items-center justify-between text-xs"
                                >
                                  <span className="text-[#0b1f3a] font-medium truncate">
                                    {item.school}
                                  </span>
                                  <span className="text-[#636369] tabular-nums shrink-0">
                                    {item.count} · {item.likes} {ar.like}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
