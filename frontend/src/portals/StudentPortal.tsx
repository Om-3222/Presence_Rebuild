import { useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import type { StudentView } from '../types';
import { useAuthStore } from '../store/useAuthStore';
import { useStudentStore } from '../store/useStudentStore';
import { useUiStore } from '../store/useUiStore';
import { StudentShell } from '../components/AppShell';
import { EnrollVoiceModal } from '../components/EnrollVoiceModal';
import { JoinSubjectModal } from '../components/JoinSubjectModal';
import { AvailableSubjectsScreen } from '../screens/student/AvailableSubjectsScreen';
import { StudentDashboardScreen as DashboardScreen } from '../screens/student/DashboardScreen';
import { StudentSubjectDetailsScreen as SubjectDetailsScreen } from '../screens/student/SubjectDetailsScreen';

function StudentSubjectDetailsRoute() {
  const { subjectId } = useParams();
  const navigate = useNavigate();
  const subjects = useStudentStore((s) => s.subjects);
  const studentProgress = useStudentStore((s) => s.studentProgress);
  const leaveSubject = useStudentStore((s) => s.leaveSubject);

  const activeSubject = subjects.find((s) => s.id === subjectId) ?? subjects[0];
  if (!activeSubject) return <Navigate to="/student/dashboard" replace />;

  return (
    <SubjectDetailsScreen
      subject={activeSubject}
      progress={
        studentProgress[activeSubject.id] ?? {
          subjectId: activeSubject.id,
          attended: 0,
          total: 0,
          history: [],
        }
      }
      onBack={() => navigate('/student/dashboard')}
      onLeaveSubject={async (id) => {
        await leaveSubject(id);
        navigate('/student/dashboard');
      }}
    />
  );
}

export function StudentPortal() {
  const navigate = useNavigate();
  const location = useLocation();

  const student = useAuthStore((s) => s.student);
  const signOut = useAuthStore((s) => s.signOut);

  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const pushToast = useUiStore((s) => s.pushToast);
  const joinSubjectOpen = useUiStore((s) => s.joinSubjectOpen);
  const setJoinSubjectOpen = useUiStore((s) => s.setJoinSubjectOpen);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);

  const subjects = useStudentStore((s) => s.subjects);
  const availableSubjects = useStudentStore((s) => s.availableSubjects);
  const studentProgress = useStudentStore((s) => s.studentProgress);
  const joinSubject = useStudentStore((s) => s.joinSubject);
  const leaveSubject = useStudentStore((s) => s.leaveSubject);

  const activeView: StudentView = location.pathname.startsWith('/student/available-subjects')
    ? 'available-subjects'
    : location.pathname.startsWith('/student/subjects/')
      ? 'subject-details'
      : 'dashboard';

  const activeSubjectId = location.pathname.split('/student/subjects/')[1];
  const activeSubject = subjects.find((s) => s.id === activeSubjectId);

  const mobileSubHeader =
    activeView === 'subject-details' && activeSubject
      ? {
          title: activeSubject.code,
          backLabel: 'Subjects',
          onBack: () => navigate('/student/dashboard'),
        }
      : undefined;

  const handleNavigate = (view: 'dashboard' | 'available-subjects') => {
    navigate(view === 'available-subjects' ? '/student/available-subjects' : '/student/dashboard');
  };

  return (
    <>
      <StudentShell
        activeView={activeView}
        onNavigate={handleNavigate}
        studentName={student.name}
        studentRollId={student.rollId}
        onSignOut={() => {
          signOut();
          navigate('/');
        }}
        theme={theme}
        onToggleTheme={toggleTheme}
        mobileSubHeader={mobileSubHeader}
      >
        <Routes>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route
            path="dashboard"
            element={
              <DashboardScreen
                enrolledSubjects={subjects}
                progressMap={studentProgress}
                onJoinSubject={() => setJoinSubjectOpen(true)}
                onEnrollVoice={() => setVoiceModalOpen(true)}
                onOpenSubject={(subjectId) => navigate(`/student/subjects/${subjectId}`)}
                onLeaveSubject={leaveSubject}
              />
            }
          />
          <Route
            path="available-subjects"
            element={
              <AvailableSubjectsScreen
                availableSubjects={availableSubjects}
                onJoinByCode={() => setJoinSubjectOpen(true)}
                onQuickJoin={async (code) => {
                  await joinSubject(code);
                }}
              />
            }
          />
          <Route path="subjects/:subjectId" element={<StudentSubjectDetailsRoute />} />
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Routes>
      </StudentShell>

      <JoinSubjectModal
        open={joinSubjectOpen}
        availableSubjects={availableSubjects}
        onClose={() => setJoinSubjectOpen(false)}
        onJoin={joinSubject}
      />

      <EnrollVoiceModal
        open={voiceModalOpen}
        onClose={() => setVoiceModalOpen(false)}
        onEnrolled={() => pushToast('Voice profile saved')}
      />
    </>
  );
}
