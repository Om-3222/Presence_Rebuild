import { useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Camera,
  Compass,
  Home,
  LogOut,
  Table2,
} from 'lucide-react';
import type { StudentView, TeacherView, ThemeMode } from '../types';
import { BrandMark } from './BrandMark';
import { ConfirmDialog } from './ConfirmDialog';
import { ThemeToggle } from './ThemeToggle';

interface TeacherShellProps {
  activeView: TeacherView;
  onNavigate: (view: TeacherView) => void;
  teacherName: string;
  teacherDepartment: string;
  onSignOut: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  mobileSubHeader?: {
    title: string;
    backLabel: string;
    onBack: () => void;
  };
  hideMobileBottomNav?: boolean;
  children: ReactNode;
}

const TEACHER_NAV: Array<{
  view: TeacherView;
  desktopLabel: string;
  mobileLabel: string;
  icon: typeof Home;
  matches: TeacherView[];
}> = [
  {
    view: 'dashboard',
    desktopLabel: 'Dashboard',
    mobileLabel: 'Home',
    icon: Home,
    matches: ['dashboard'],
  },
  {
    view: 'take-attendance',
    desktopLabel: 'Take attendance',
    mobileLabel: 'Attend',
    icon: Camera,
    matches: ['take-attendance', 'review-attendance'],
  },
  {
    view: 'subjects',
    desktopLabel: 'Subjects',
    mobileLabel: 'Subjects',
    icon: BookOpen,
    matches: ['subjects', 'subject-details'],
  },
  {
    view: 'records',
    desktopLabel: 'Records',
    mobileLabel: 'Records',
    icon: Table2,
    matches: ['records', 'session-details'],
  },
];

export function TeacherShell({
  activeView,
  onNavigate,
  teacherName,
  teacherDepartment,
  onSignOut,
  theme,
  onToggleTheme,
  mobileSubHeader,
  hideMobileBottomNav = false,
  children,
}: TeacherShellProps) {
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  return (
    <div className="min-h-screen flex bg-[#F7F7F5] dark:bg-[#111210] text-[#161614] dark:text-[#F3F3EE]">
      {/* Desktop Left Sidebar (240px) */}
      <aside className="hidden md:flex md:w-[240px] md:shrink-0 md:flex-col border-r border-[#E6E6E0] dark:border-[#242521] bg-white dark:bg-[#161715] sticky top-0 h-screen">
        <div className="px-5 pt-6 pb-5 flex items-center justify-between gap-2">
          <BrandMark onClick={() => onNavigate('dashboard')} />
        </div>

        <nav aria-label="Teacher navigation" className="flex-1 px-3 py-2 flex flex-col gap-1">
          {TEACHER_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = item.matches.includes(activeView);
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => onNavigate(item.view)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 min-h-[42px] rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#C4F35E] text-[#141513] font-semibold'
                    : 'text-[#5C5D56] hover:bg-[#F1F1EC] hover:text-[#161614] dark:text-[#A8AA9F] dark:hover:bg-[#22231F] dark:hover:text-[#F3F3EE]'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                <span>{item.desktopLabel}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-4 py-4 border-t border-[#E6E6E0] dark:border-[#242521] flex flex-col gap-3">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} showLabel className="w-full justify-start" />
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#161614] dark:text-[#F3F3EE] truncate">
                {teacherName}
              </p>
              <p className="text-xs text-[#5C5D56] dark:text-[#9A9C92] truncate">
                {teacherDepartment}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmSignOut(true)}
              aria-label="Sign out"
              title="Sign out"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5C5D56] hover:text-[#161614] hover:bg-[#F1F1EC] dark:text-[#A8AA9F] dark:hover:text-[#F3F3EE] dark:hover:bg-[#22231F] transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Header */}
        <header className="md:hidden sticky top-0 z-30 h-14 px-4 bg-white/95 dark:bg-[#161715]/95 backdrop-blur-sm border-b border-[#E6E6E0] dark:border-[#242521] flex items-center justify-between gap-3">
          {mobileSubHeader ? (
            <>
              <button
                type="button"
                onClick={mobileSubHeader.onBack}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#161614] dark:text-[#F3F3EE] min-h-[40px] pr-2 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>{mobileSubHeader.backLabel}</span>
              </button>
              <span className="text-sm font-bold text-[#161614] dark:text-[#F3F3EE] truncate">
                {mobileSubHeader.title}
              </span>
              <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            </>
          ) : (
            <>
              <BrandMark onClick={() => onNavigate('dashboard')} />
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F] truncate max-w-[125px]">
                  {teacherName}
                </span>
                <ThemeToggle theme={theme} onToggle={onToggleTheme} />
              </div>
            </>
          )}
        </header>

        {/* Scrollable Content */}
        <main
          className={`flex-1 w-full max-w-[1140px] px-4 sm:px-6 md:px-10 py-6 md:py-9 ${
            hideMobileBottomNav ? 'pb-28 md:pb-10' : 'pb-24 md:pb-10'
          }`}
        >
          {children}
        </main>

        {/* Mobile Bottom Tab Bar */}
        {!hideMobileBottomNav && (
          <nav
            aria-label="Mobile teacher navigation"
            className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[68px] px-2 bg-white/95 dark:bg-[#161715]/95 backdrop-blur-sm border-t border-[#E6E6E0] dark:border-[#242521] grid grid-cols-4 gap-1 items-center"
          >
            {TEACHER_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = item.matches.includes(activeView);
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => onNavigate(item.view)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`h-[52px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#C4F35E] text-[#141513] font-semibold'
                      : 'text-[#5C5D56] dark:text-[#9A9C92] hover:bg-[#F1F1EC] dark:hover:bg-[#22231F]'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                  <span>{item.mobileLabel}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      <ConfirmDialog
        open={confirmSignOut}
        title="Sign out?"
        description="You will be signed out of your Presence account and returned to the home screen."
        confirmLabel="Sign out"
        destructive
        onConfirm={onSignOut}
        onClose={() => setConfirmSignOut(false)}
      />
    </div>
  );
}

interface StudentShellProps {
  activeView: StudentView;
  onNavigate: (view: 'dashboard' | 'available-subjects') => void;
  studentName: string;
  studentRollId: string;
  onSignOut: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  mobileSubHeader?: {
    title: string;
    backLabel: string;
    onBack: () => void;
  };
  children: ReactNode;
}

export function StudentShell({
  activeView,
  onNavigate,
  studentName,
  studentRollId,
  onSignOut,
  theme,
  onToggleTheme,
  mobileSubHeader,
  children,
}: StudentShellProps) {
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const isMySubjects = activeView === 'dashboard' || activeView === 'subject-details';
  const isAvailable = activeView === 'available-subjects';

  return (
    <div className="min-h-screen flex bg-[#F7F7F5] dark:bg-[#111210] text-[#161614] dark:text-[#F3F3EE]">
      {/* Desktop Left Sidebar (240px) */}
      <aside className="hidden md:flex md:w-[240px] md:shrink-0 md:flex-col border-r border-[#E6E6E0] dark:border-[#242521] bg-white dark:bg-[#161715] sticky top-0 h-screen">
        <div className="px-5 pt-6 pb-5">
          <BrandMark onClick={() => onNavigate('dashboard')} />
        </div>

        <nav aria-label="Student navigation" className="flex-1 px-3 py-2 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            aria-current={isMySubjects ? 'page' : undefined}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 min-h-[42px] rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              isMySubjects
                ? 'bg-[#C4F35E] text-[#141513] font-semibold'
                : 'text-[#5C5D56] hover:text-[#161614] hover:bg-[#F1F1EC] dark:text-[#A8AA9F] dark:hover:text-[#F3F3EE] dark:hover:bg-[#22231F]'
            }`}
          >
            <BookOpen className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
            <span>My subjects</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('available-subjects')}
            aria-current={isAvailable ? 'page' : undefined}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 min-h-[42px] rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              isAvailable
                ? 'bg-[#C4F35E] text-[#141513] font-semibold'
                : 'text-[#5C5D56] hover:text-[#161614] hover:bg-[#F1F1EC] dark:text-[#A8AA9F] dark:hover:text-[#F3F3EE] dark:hover:bg-[#22231F]'
            }`}
          >
            <Compass className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
            <span>Available subjects</span>
          </button>
        </nav>

        <div className="px-4 py-4 border-t border-[#E6E6E0] dark:border-[#242521] flex flex-col gap-3">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} showLabel className="w-full justify-start" />
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#161614] dark:text-[#F3F3EE] truncate">
                {studentName}
              </p>
              <p className="text-xs font-mono tabular-nums text-[#5C5D56] dark:text-[#9A9C92] truncate">
                {studentRollId}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmSignOut(true)}
              aria-label="Sign out"
              title="Sign out"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5C5D56] hover:text-[#161614] hover:bg-[#F1F1EC] dark:text-[#A8AA9F] dark:hover:text-[#F3F3EE] dark:hover:bg-[#22231F] transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Header */}
        <header className="md:hidden sticky top-0 z-30 h-14 px-4 bg-white/95 dark:bg-[#161715]/95 backdrop-blur-sm border-b border-[#E6E6E0] dark:border-[#242521] flex items-center justify-between gap-3">
          {mobileSubHeader ? (
            <>
              <button
                type="button"
                onClick={mobileSubHeader.onBack}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#161614] dark:text-[#F3F3EE] min-h-[40px] pr-2 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>{mobileSubHeader.backLabel}</span>
              </button>
              <span className="text-sm font-bold text-[#161614] dark:text-[#F3F3EE] truncate">
                {mobileSubHeader.title}
              </span>
              <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            </>
          ) : (
            <>
              <BrandMark onClick={() => onNavigate('dashboard')} />
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F] truncate max-w-[125px]">
                  {studentName}
                </span>
                <ThemeToggle theme={theme} onToggle={onToggleTheme} />
              </div>
            </>
          )}
        </header>

        <main className="flex-1 w-full max-w-[1040px] px-4 sm:px-6 md:px-10 py-6 md:py-9 pb-24 md:pb-10">
          {children}
        </main>

        {/* Mobile Bottom Tab Bar (3 items for Student) */}
        <nav
          aria-label="Mobile student navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[68px] px-3 bg-white/95 dark:bg-[#161715]/95 backdrop-blur-sm border-t border-[#E6E6E0] dark:border-[#242521] grid grid-cols-3 gap-2 items-center"
        >
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            aria-current={isMySubjects ? 'page' : undefined}
            className={`h-[52px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer whitespace-nowrap ${
              isMySubjects
                ? 'bg-[#C4F35E] text-[#141513] font-semibold'
                : 'text-[#5C5D56] dark:text-[#9A9C92] hover:bg-[#F1F1EC] dark:hover:bg-[#22231F]'
            }`}
          >
            <BookOpen className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>My subjects</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('available-subjects')}
            aria-current={isAvailable ? 'page' : undefined}
            className={`h-[52px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer whitespace-nowrap ${
              isAvailable
                ? 'bg-[#C4F35E] text-[#141513] font-semibold'
                : 'text-[#5C5D56] dark:text-[#9A9C92] hover:bg-[#F1F1EC] dark:hover:bg-[#22231F]'
            }`}
          >
            <Compass className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Available</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmSignOut(true)}
            className="h-[52px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[#5C5D56] dark:text-[#9A9C92] hover:bg-[#F1F1EC] dark:hover:bg-[#22231F] cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </nav>
      </div>

      <ConfirmDialog
        open={confirmSignOut}
        title="Sign out?"
        description="You will be signed out of your Presence account and returned to the home screen."
        confirmLabel="Sign out"
        destructive
        onConfirm={onSignOut}
        onClose={() => setConfirmSignOut(false)}
      />
    </div>
  );
}
