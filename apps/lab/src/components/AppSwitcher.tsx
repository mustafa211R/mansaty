import { FileSpreadsheet, FileText, Presentation } from 'lucide-react';

export type LabAppId = 'word' | 'excel' | 'ppt';

interface AppSwitcherProps {
  activeApp: LabAppId;
  onSwitch: (app: LabAppId) => void;
}

const APPS: { id: LabAppId; label: string; icon: React.ReactNode; activeClass: string }[] = [
  {
    id: 'word',
    label: 'Word',
    icon: <FileText className="h-3.5 w-3.5" />,
    activeClass: 'bg-white text-[#2b579a] shadow-sm',
  },
  {
    id: 'excel',
    label: 'Excel',
    icon: <FileSpreadsheet className="h-3.5 w-3.5" />,
    activeClass: 'bg-white text-[#107c41] shadow-sm',
  },
  {
    id: 'ppt',
    label: 'PowerPoint',
    icon: <Presentation className="h-3.5 w-3.5" />,
    activeClass: 'bg-white text-[#c43e1c] shadow-sm',
  },
];

export function AppSwitcher({ activeApp, onSwitch }: AppSwitcherProps) {
  return (
    <nav
      aria-label="تبديل تطبيقات المختبر"
      className="flex shrink-0 items-center gap-0.5 rounded-md bg-black/20 p-0.5"
    >
      {APPS.map((app) => {
        const isActive = activeApp === app.id;
        return (
          <button
            key={app.id}
            type="button"
            onClick={() => onSwitch(app.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`inline-flex h-6.5 items-center gap-1 rounded px-2 text-[11px] font-bold whitespace-nowrap transition-colors ${
              isActive
                ? app.activeClass
                : 'text-white/85 hover:bg-white/15 hover:text-white'
            }`}
          >
            {app.icon}
            <span className="hidden xs:inline sm:inline">{app.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
