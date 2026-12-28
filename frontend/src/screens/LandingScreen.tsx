import { useState } from 'react';
import { ArrowDown, ArrowRight, CheckCircle2, GraduationCap, Smile } from 'lucide-react';
import type { ThemeMode } from '../types';
import { BrandMark } from '../components/BrandMark';
import { ThemeToggle } from '../components/ThemeToggle';

interface LandingScreenProps {
  onSelectTeacher: () => void;
  onSelectStudent: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function LandingScreen({
  onSelectTeacher,
  onSelectStudent,
  theme,
  onToggleTheme,
}: LandingScreenProps) {
  const [hoveredSide, setHoveredSide] = useState<'teacher' | 'student' | null>(null);

  const teacherWidthClass =
    hoveredSide === 'teacher'
      ? 'lg:w-[60%] lg:px-14 xl:px-16'
      : hoveredSide === 'student'
        ? 'lg:w-[40%] lg:px-6 xl:px-8'
        : 'lg:w-1/2 lg:px-12 xl:px-16';

  const studentWidthClass =
    hoveredSide === 'student'
      ? 'lg:w-[60%] lg:px-14 xl:px-16'
      : hoveredSide === 'teacher'
        ? 'lg:w-[40%] lg:px-6 xl:px-8'
        : 'lg:w-1/2 lg:px-12 xl:px-16';

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F5] dark:bg-[#111210] text-[#161614] dark:text-[#F3F3EE]">
      {/* Fixed Glassy Blur Navbar */}
      <header className="fixed top-0 left-0 right-0 z-30 h-[76px] backdrop-blur-md bg-white/55 dark:bg-[#111210]/65 border-b border-black/5 dark:border-white/10">
        <div className="w-full max-w-[1280px] mx-auto px-5 md:px-10 h-full flex items-center justify-between gap-4">
          <BrandMark />
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full bg-[#C4F35E] text-[#141513] text-xs font-semibold whitespace-nowrap">
              <span className="sm:hidden">College AI</span>
              <span className="hidden sm:inline">College AI Attendance</span>
            </span>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </div>
        </div>
      </header>

      {/* Stacked on Mobile/Tablet/Foldable (<lg), 50/50 Split with 60/40 Hover on Desktop (lg+) */}
      <main
        onMouseLeave={() => setHoveredSide(null)}
        className="flex flex-col lg:flex-row overflow-x-hidden"
      >
        {/* Teacher Half (Lime background, Primary text) */}
        <section
          aria-label="For teachers"
          onMouseEnter={() => setHoveredSide('teacher')}
          className={`relative w-full min-h-screen bg-[#C4F35E] text-[#141513] flex items-center justify-center px-6 sm:px-10 pt-[96px] pb-16 lg:pt-[100px] lg:pb-16 lg:transition-[width,padding] lg:duration-500 lg:ease-[cubic-bezier(0.22,1,0.36,1)] ${teacherWidthClass}`}
        >
          <div className="w-full max-w-[460px]">
            <div className="w-12 h-12 rounded-xl bg-[#20211F] text-white flex items-center justify-center">
              <GraduationCap className="w-6 h-6" aria-hidden="true" />
            </div>

            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.08em] text-[#141513]/75">
              For Teachers
            </p>
            <h1 className="mt-2.5 text-[32px] sm:text-[38px] lg:text-[42px] font-bold tracking-[-0.03em] leading-[1.12] text-[#141513] lg:min-h-[2.25em]">
              Take attendance in under a minute.
            </h1>
            <p className="mt-4 text-[15px] leading-[1.6] text-[#141513]/80 lg:min-h-[3.25em]">
              Create subjects, capture classroom photos, review AI matches before
              saving, and export CSV records.
            </p>

            <div className="mt-7">
              <button
                type="button"
                onClick={onSelectTeacher}
                className="min-h-[46px] px-6 rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Teacher login &amp; register</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-8 pt-5 border-t border-[#141513]/15 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#141513]/85">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>No hardware scanners</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Manual review &amp; CSV export</span>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              document.getElementById('student-section')?.scrollIntoView({ behavior: 'smooth' })
            }
            className="lg:hidden absolute bottom-5 left-0 right-0 flex items-center justify-center gap-1.5 text-xs font-medium text-[#141513]/75 cursor-pointer"
          >
            <span>Scroll down for student</span>
            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </section>

        {/* Student Half (Surface subtle background, Primary text, Right-aligned) */}
        <section
          id="student-section"
          aria-label="For students"
          onMouseEnter={() => setHoveredSide('student')}
          className={`w-full min-h-screen bg-[#EFEFEA] dark:bg-[#1B1C19] text-[#161614] dark:text-[#F3F3EE] flex items-center justify-center px-6 sm:px-10 pt-[96px] pb-16 lg:pt-[100px] lg:pb-16 lg:transition-[width,padding] lg:duration-500 lg:ease-[cubic-bezier(0.22,1,0.36,1)] ${studentWidthClass}`}
        >
          <div className="w-full max-w-[460px] text-right flex flex-col items-end">
            <div className="w-12 h-12 rounded-xl bg-white dark:bg-[#262822] text-[#161614] dark:text-[#F3F3EE] border border-[#E6E6E0] dark:border-[#2C2D28] flex items-center justify-center">
              <Smile className="w-6 h-6" aria-hidden="true" />
            </div>

            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.08em] text-[#5C5D56] dark:text-[#A8AA9F]">
              For Students
            </p>
            <h2 className="mt-2.5 text-[32px] sm:text-[38px] lg:text-[42px] font-bold tracking-[-0.03em] leading-[1.12] text-[#161614] dark:text-[#F3F3EE] lg:min-h-[2.25em]">
              Sign in and track attendance.
            </h2>
            <p className="mt-4 text-[15px] leading-[1.6] text-[#5C5D56] dark:text-[#A8AA9F] lg:min-h-[3.25em]">
              Join subjects with a subject code, check your live attendance
              percentage, and view session history.
            </p>

            <div className="mt-7 flex items-center justify-end">
              <button
                type="button"
                onClick={onSelectStudent}
                className="min-h-[46px] px-6 rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Student login &amp; register</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="w-full mt-8 pt-5 border-t border-[#161614]/10 dark:border-white/10 flex flex-wrap items-center justify-end gap-x-5 gap-y-2 text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Instant face sign-in</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Live subject percentages</span>
              </span>
            </div>
          </div>
        </section>
      </main>

      {/* Footer visible on scroll */}
      <footer className="w-full bg-[#F7F7F5] dark:bg-[#111210] border-t border-[#E6E6E0] dark:border-[#242521]">
        <div className="w-full max-w-[1280px] mx-auto px-5 md:px-10 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5C5D56] dark:text-[#9A9C92]">
          <span>Presence · College AI Attendance</span>
          <span>Face recognition attendance &amp; subject tracking</span>
        </div>
      </footer>
    </div>
  );
}
