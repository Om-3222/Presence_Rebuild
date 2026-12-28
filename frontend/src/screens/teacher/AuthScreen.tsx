import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react';
import type { TeacherProfile, ThemeMode } from '../../types';
import {
  ApiError,
  loginTeacher,
  registerTeacher,
  setStoredAuth,
} from '../../api/client';
import { BrandMark } from '../../components/BrandMark';
import { ThemeToggle } from '../../components/ThemeToggle';

interface TeacherAuthScreenProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onBack: () => void;
  onGoToStudent: () => void;
  onAuthenticated: (profile: TeacherProfile, isNewAccount: boolean) => void;
}

export function TeacherAuthScreen({
  theme,
  onToggleTheme,
  onBack,
  onGoToStudent,
  onAuthenticated,
}: TeacherAuthScreenProps) {
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    username?: string;
    password?: string;
  }>({});

  const switchMode = (nextMode: 'signin' | 'register') => {
    setMode(nextMode);
    setError(null);
    setFieldErrors({});
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const nextErrors: typeof fieldErrors = {};
    const trimmedUsername = username.trim();

    if (mode === 'register' && fullName.trim().length < 1) {
      nextErrors.name = 'Enter your full name.';
    }
    if (!trimmedUsername || (mode === 'register' && trimmedUsername.length < 3)) {
      nextErrors.username =
        mode === 'register'
          ? 'Username must be at least 3 characters.'
          : 'Enter your username.';
    }
    if (mode === 'register' && password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    } else if (mode === 'signin' && password.length < 1) {
      nextErrors.password = 'Enter your password.';
    } else if (password.length > 72) {
      nextErrors.password = 'Password must be 72 characters or fewer.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        const res = await loginTeacher({
          username: trimmedUsername,
          password,
        });
        setStoredAuth(res.access_token, 'teacher');
        onAuthenticated(
          {
            id: res.teacher_id,
            name: res.name,
            username: res.username,
          },
          false,
        );
      } else {
        const res = await registerTeacher({
          name: fullName.trim(),
          username: trimmedUsername,
          password,
        });
        setStoredAuth(res.access_token, 'teacher');
        onAuthenticated(
          {
            id: res.teacher_id,
            name: res.name,
            username: res.username,
          },
          true,
        );
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError('Unable to reach the server. Make sure the backend is running.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F5] dark:bg-[#111210] text-[#161614] dark:text-[#F3F3EE]">
      <header className="w-full max-w-[1160px] mx-auto px-5 md:px-10 h-[72px] flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#161614] dark:text-[#F3F3EE] hover:opacity-75 transition-opacity cursor-pointer min-h-[40px] whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="sm:hidden">Back</span>
          <span className="hidden sm:inline">Back to role select</span>
        </button>
        <div className="flex items-center gap-3">
          <BrandMark />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-[440px] bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] rounded-2xl p-6 sm:p-8 animate-fade-in">
          <h1 className="text-[26px] font-bold tracking-tight text-[#161614] dark:text-[#F3F3EE]">
            Teacher account
          </h1>
          <p className="mt-1.5 text-sm text-[#5C5D56] dark:text-[#A8AA9F]">
            Sign in or register to manage your subjects and attendance sessions.
          </p>

          {/* Segmented control */}
          <div
            role="tablist"
            aria-label="Account mode"
            className="mt-6 p-1 rounded-xl bg-[#EFEFEA] dark:bg-[#242621] grid grid-cols-2 gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => switchMode('signin')}
              className={`min-h-[40px] rounded-lg text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${mode === 'signin'
                ? 'bg-white text-[#161614] shadow-sm dark:bg-[#1B1C19] dark:text-[#F3F3EE]'
                : 'text-[#5C5D56] hover:text-[#161614] dark:text-[#9A9C92] dark:hover:text-[#F3F3EE]'
                }`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={`min-h-[40px] rounded-lg text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${mode === 'register'
                ? 'bg-white text-[#161614] shadow-sm dark:bg-[#1B1C19] dark:text-[#F3F3EE]'
                : 'text-[#5C5D56] hover:text-[#161614] dark:text-[#9A9C92] dark:hover:text-[#F3F3EE]'
                }`}
            >
              Create account
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 p-3.5 rounded-xl bg-[#FEF2F2] text-[#991B1B] dark:bg-[#491010] dark:text-[#FCA5A5] text-sm flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4" noValidate>
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="teacher-name"
                  className="block text-xs font-semibold text-[#161614] dark:text-[#E5E6DF] mb-1.5"
                >
                  Full name
                </label>
                <input
                  id="teacher-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Dr. Ananya Rao"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#141513] text-sm text-[#161614] dark:text-[#F3F3EE] placeholder:text-[#9A9B93]"
                />
                {fieldErrors.name && (
                  <p className="mt-1 text-xs text-[#991B1B] dark:text-[#FCA5A5]">{fieldErrors.name}</p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="teacher-username"
                className="block text-xs font-semibold text-[#161614] dark:text-[#E5E6DF] mb-1.5"
              >
                Username
              </label>
              <input
                id="teacher-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="teacher01"
                className="w-full h-11 px-3.5 rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#141513] text-sm text-[#161614] dark:text-[#F3F3EE] placeholder:text-[#9A9B93]"
              />
              {fieldErrors.username && (
                <p className="mt-1 text-xs text-[#991B1B] dark:text-[#FCA5A5]">{fieldErrors.username}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="teacher-password"
                className="block text-xs font-semibold text-[#161614] dark:text-[#E5E6DF] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="teacher-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter password'}
                  className="w-full h-11 pl-3.5 pr-11 rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#141513] text-sm text-[#161614] dark:text-[#F3F3EE] placeholder:text-[#9A9B93]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#5C5D56] hover:text-[#161614] hover:bg-[#F1F1EC] dark:text-[#9A9C92] dark:hover:text-[#F3F3EE] dark:hover:bg-[#22231F] transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-[#991B1B] dark:text-[#FCA5A5]">{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full min-h-[46px] rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] disabled:opacity-60 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{mode === 'signin' ? 'Sign in as Teacher' : 'Create teacher account'}</span>
            </button>
          </form>
        </div>
      </main>

      <footer className="py-5 px-4 text-center text-xs text-[#5C5D56] dark:text-[#9A9C92]">
        Student?{' '}
        <button
          type="button"
          onClick={onGoToStudent}
          className="underline underline-offset-2 text-[#161614] dark:text-[#F3F3EE] font-medium hover:opacity-75 cursor-pointer"
        >
          Sign in with your face
        </button>
      </footer>
    </div>
  );
}
