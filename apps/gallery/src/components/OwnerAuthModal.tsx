import { KeyRound, Lock, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { FormEvent, useEffect, useState } from 'react';
import { ar } from '../i18n';
import { sha256Hex } from '../utils/imageUtils';

interface OwnerAuthModalProps {
  open: boolean;
  onClose: () => void;
  onVerified: (token: string) => void;
}

export function OwnerAuthModal({ open, onClose, onVerified }: OwnerAuthModalProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setCode('');
      setError('');
    }
  }, [open]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) {
      setError(ar.authInvalid);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const codeHash = await sha256Hex(trimmed);
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(codeHash ? { codeHash } : { code: trimmed }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.token) {
        setError(ar.authInvalid);
        return;
      }
      onVerified(data.token);
    } catch {
      setError(ar.authInvalid);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="no-print fixed inset-0 z-50 bg-[#071528]/75 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4 overflow-clip overscroll-none"
          role="dialog"
          aria-modal="true"
          aria-labelledby="owner-auth-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-[#0b1f3a]/15 shadow-2xl overflow-clip max-h-[90dvh]"
          >
            <div className="bg-[#0b1f3a] text-white px-5 py-4 border-b-2 border-[#c9a227]/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Lock className="w-5 h-5 text-[#c9a227]" />
                <h2 id="owner-auth-title" className="text-base font-bold">
                  {ar.authTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={ar.close}
                className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
              <p className="text-sm text-[#636369] leading-relaxed">{ar.authSubtitle}</p>

              <div>
                <label className="sr-only" htmlFor="owner-verification-input">
                  {ar.authTitle}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#a88212] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                  <input
                    id="owner-verification-input"
                    type="password"
                    autoFocus
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder={ar.authPlaceholder}
                    className="w-full ps-10 pe-4 py-3 rounded-xl border border-[#0b1f3a]/20 bg-[#faf8f3] text-[#0b1f3a] text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#c9a227] focus:bg-white"
                  />
                </div>
                {error && <p className="text-xs font-semibold text-[#8b2635] mt-2">{error}</p>}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#0b1f3a]/15 text-xs font-semibold text-[#0b1f3a] hover:bg-[#f6f3ec]"
                >
                  {ar.authCancel}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0b1f3a] text-white text-xs font-bold hover:bg-[#132f55] disabled:opacity-60 transition-colors"
                >
                  {ar.authSubmit}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
