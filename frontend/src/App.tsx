import { useEffect } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useAuthStore } from './store/useAuthStore';
import { useUiStore } from './store/useUiStore';
import { ToastStack } from './components/ToastStack';
import { StudentPortal } from './portals/StudentPortal';
import { TeacherPortal } from './portals/TeacherPortal';
import { LandingScreen } from './screens/LandingScreen';
import { StudentFaceLoginScreen as FaceLoginScreen } from './screens/student/FaceLoginScreen';
import { StudentRegistrationScreen as RegistrationScreen } from './screens/student/RegistrationScreen';
import { TeacherAuthScreen as AuthScreen } from './screens/teacher/AuthScreen';

export default function App() {
  const navigate = useNavigate();

  const authInitialized = useAuthStore((s) => s.authInitialized);
  const teacher = useAuthStore((s) => s.teacher);
  const student = useAuthStore((s) => s.student);
  const restoreSession = useAuthStore((s) => s.restoreSession);
  const handleTeacherAuthenticated = useAuthStore(
    (s) => s.handleTeacherAuthenticated,
  );
  const handleStudentAuthenticated = useAuthStore(
    (s) => s.handleStudentAuthenticated,
  );

  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const toasts = useUiStore((s) => s.toasts);
  const dismissToast = useUiStore((s) => s.dismissToast);
  const pushToast = useUiStore((s) => s.pushToast);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem('presence-theme-v1', theme);
    } catch {
      // Ignore storage quota errors
    }
  }, [theme]);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  const isTeacherAuthed = Boolean(teacher.username);
  const isStudentAuthed = Boolean(student.id);

  return (
    <>
      <Routes>
        <Route
          path="/"
          element={
            <LandingScreen
              onSelectTeacher={() =>
                navigate(isTeacherAuthed ? '/teacher/dashboard' : '/teacher/auth')
              }
              onSelectStudent={() =>
                navigate(isStudentAuthed ? '/student/dashboard' : '/student/login')
              }
              theme={theme}
              onToggleTheme={toggleTheme}
            />
          }
        />

        <Route
          path="/teacher/auth"
          element={
            isTeacherAuthed ? (
              <Navigate to="/teacher/dashboard" replace />
            ) : (
              <AuthScreen
                theme={theme}
                onToggleTheme={toggleTheme}
                onBack={() => navigate('/')}
                onGoToStudent={() => navigate('/student/login')}
                onAuthenticated={async (profile, isNewAccount) => {
                  await handleTeacherAuthenticated(profile, isNewAccount);
                  navigate('/teacher/dashboard');
                }}
              />
            )
          }
        />

        <Route
          path="/teacher/*"
          element={
            !authInitialized ? null : isTeacherAuthed ? (
              <TeacherPortal />
            ) : (
              <Navigate to="/teacher/auth" replace />
            )
          }
        />

        <Route
          path="/student/login"
          element={
            isStudentAuthed ? (
              <Navigate to="/student/dashboard" replace />
            ) : (
              <FaceLoginScreen
                theme={theme}
                onToggleTheme={toggleTheme}
                onBack={() => navigate('/')}
                onGoToRegister={() => navigate('/student/register')}
                onAuthenticated={async (profile) => {
                  await handleStudentAuthenticated(profile);
                  navigate('/student/dashboard');
                }}
              />
            )
          }
        />

        <Route
          path="/student/register"
          element={
            isStudentAuthed ? (
              <Navigate to="/student/dashboard" replace />
            ) : (
              <RegistrationScreen
                theme={theme}
                onToggleTheme={toggleTheme}
                onBack={() => navigate('/student/login')}
                onRegistered={async (profile) => {
                  pushToast(`Welcome to Presence, ${profile.name}`);
                  await handleStudentAuthenticated(profile);
                  navigate('/student/dashboard');
                }}
              />
            )
          }
        />

        <Route
          path="/student/*"
          element={
            !authInitialized ? null : isStudentAuthed ? (
              <StudentPortal />
            ) : (
              <Navigate to="/student/login" replace />
            )
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
