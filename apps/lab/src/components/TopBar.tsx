import {
  FileSpreadsheet,
  GraduationCap,
  Home,
  Menu,
  Moon,
  Redo2,
  Save,
  Sun,
  Undo2,
} from 'lucide-react';

interface TopBarProps {
  sheetName: string;
  examActive: boolean;
  canUndo: boolean;
  canRedo: boolean;
  dark: boolean;
  onGoHome?: () => void;
  onToggleDark: () => void;
  onOpenFileMenu: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onSaveXlsx: () => void;
  onOpenTemplates: () => void;
  onOpenExams: () => void;
}

export function TopBar({
  sheetName,
  examActive,
  canUndo,
  canRedo,
  dark,
  onGoHome,
  onToggleDark,
  onOpenFileMenu,
  onUndo,
  onRedo,
  onSaveXlsx,
  onOpenTemplates,
  onOpenExams,
}: TopBarProps) {
  return (
    <header className="safe-top-header flex min-h-11 shrink-0 items-center justify-between gap-1.5 bg-[#107c41] text-white select-none dark:bg-[#0b5d31]">
      {/* Right side in RTL: Quick Access */}
      <div className="flex items-center gap-1">
        {onGoHome && (
          <button
            type="button"
            onClick={onGoHome}
            title="العودة إلى الرئيسية (office_lab)"
            aria-label="العودة إلى الرئيسية"
            className="flex h-8 items-center gap-1.5 rounded bg-white/15 px-2 text-xs font-semibold whitespace-nowrap transition-colors hover:bg-white/25"
          >
            <Home className="h-3.5 w-3.5" />
            <span className="hidden md:inline">الرئيسية</span>
          </button>
        )}
        <button
          type="button"
          onClick={onOpenFileMenu}
          title="قائمة ملف"
          aria-label="قائمة ملف"
          className="flex h-8 w-8 items-center justify-center rounded transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="mx-1 hidden items-center gap-1.5 sm:flex">
          <span className="flex h-6 w-6 items-center justify-center rounded bg-white text-xs font-bold text-[#107c41]">
            X
          </span>
        </div>

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="تراجع (Ctrl+Z)"
          aria-label="تراجع"
          className="flex h-8 w-8 items-center justify-center rounded transition-colors hover:bg-white/15 disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="إعادة (Ctrl+Y)"
          aria-label="إعادة"
          className="flex h-8 w-8 items-center justify-center rounded transition-colors hover:bg-white/15 disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <Redo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onSaveXlsx}
          title="حفظ بصيغة xlsx (Ctrl+S)"
          aria-label="حفظ"
          className="flex h-8 w-8 items-center justify-center rounded transition-colors hover:bg-white/15"
        >
          <Save className="h-4 w-4" />
        </button>
      </div>

      {/* Center: Workbook & active sheet */}
      <div className="flex min-w-0 flex-1 items-center justify-center gap-2 text-xs sm:text-[13px]">
        <span className="truncate font-semibold">
          {examActive ? 'وضع الاختبار العملي' : 'مختبر Excel الافتراضي'}
        </span>
        <span className="opacity-60" aria-hidden="true">
          ·
        </span>
        <span className="truncate opacity-90">{sheetName}</span>
      </div>

      {/* Left side in RTL: Templates, Exams, Theme */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenTemplates}
          className="hidden h-7 items-center gap-1.5 rounded bg-white/12 px-2.5 text-xs font-medium whitespace-nowrap transition-colors hover:bg-white/22 md:inline-flex"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          <span>قوالب جاهزة</span>
        </button>

        <button
          type="button"
          onClick={onOpenExams}
          className="inline-flex h-7 items-center gap-1.5 rounded bg-[#0a4d8c] px-2.5 text-xs font-semibold whitespace-nowrap transition-colors hover:bg-[#083d70]"
        >
          <GraduationCap className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">الاختبار العملي</span>
          <span className="sm:hidden">اختبار</span>
        </button>

        <button
          type="button"
          onClick={onToggleDark}
          title={dark ? 'الوضع الفاتح' : 'الوضع الداكن'}
          aria-label={dark ? 'الوضع الفاتح' : 'الوضع الداكن'}
          className="flex h-8 w-8 items-center justify-center rounded transition-colors hover:bg-white/15"
        >
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
