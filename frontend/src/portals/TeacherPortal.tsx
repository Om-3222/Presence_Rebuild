import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import type { TeacherView } from '../types';
import { useAuthStore } from '../store/useAuthStore';
import { useTeacherStore } from '../store/useTeacherStore';
import { useUiStore } from '../store/useUiStore';
import { TeacherShell } from '../components/AppShell';
import { CreateSubjectModal } from '../components/CreateSubjectModal';
import { ShareInviteModal } from '../components/ShareInviteModal';
import { TeacherDashboardScreen as DashboardScreen } from '../screens/teacher/DashboardScreen';
import { TeacherRecordsScreen as RecordsScreen } from '../screens/teacher/RecordsScreen';
import { ReviewAttendanceScreen } from '../screens/teacher/ReviewAttendanceScreen';
import { TeacherSessionDetailsScreen as SessionDetailsScreen } from '../screens/teacher/SessionDetailsScreen';
import { TeacherSubjectDetailsScreen as SubjectDetailsScreen } from '../screens/teacher/SubjectDetailsScreen';
import { TeacherSubjectsScreen as SubjectsScreen } from '../screens/teacher/SubjectsScreen';
import { TakeAttendanceScreen } from '../screens/teacher/TakeAttendanceScreen';

function deriveTeacherView(pathname: string): TeacherView {
  if (pathname.startsWith('/teacher/take-attendance')) return 'take-attendance';
  if (pathname.startsWith('/teacher/review-attendance')) return 'review-attendance';
  if (pathname.startsWith('/teacher/subjects/')) return 'subject-details';
  if (pathname.startsWith('/teacher/subjects')) return 'subjects';
  if (pathname.startsWith('/teacher/records/')) return 'session-details';
  if (pathname.startsWith('/teacher/records')) return 'records';
  return 'dashboard';
}

function SubjectDetailsRoute() {
  const { subjectId } = useParams();
  const navigate = useNavigate();
  const subjects = useTeacherStore((s) => s.subjects);
  const setSelectedSubjectId = useTeacherStore((s) => s.setSelectedSubjectId);
  const copyText = useUiStore((s) => s.copyText);

  const activeSubject = subjects.find((s) => s.id === subjectId) ?? subjects[0];
  if (!activeSubject) return <Navigate to="/teacher/subjects" replace />;

  return (
    <SubjectDetailsScreen
      subject={activeSubject}
      onBack={() => navigate('/teacher/subjects')}
      onTakeAttendance={(id) => {
        setSelectedSubjectId(id);
        navigate('/teacher/take-attendance');
      }}
      onCopy={copyText}
    />
  );
}

function SessionDetailsRoute() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const sessions = useTeacherStore((s) => s.sessions);
  const pushToast = useUiStore((s) => s.pushToast);

  const activeSession = sessions.find((s) => s.id === sessionId) ?? sessions[0];
  if (!activeSession) return <Navigate to="/teacher/records" replace />;

  return (
    <SessionDetailsScreen
      session={activeSession}
      onBack={() => navigate('/teacher/records')}
      onNotify={(text) => pushToast(text)}
    />
  );
}

export function TeacherPortal() {
  const navigate = useNavigate();
  const location = useLocation();

  const teacher = useAuthStore((s) => s.teacher);
  const signOut = useAuthStore((s) => s.signOut);

  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const pushToast = useUiStore((s) => s.pushToast);
  const copyText = useUiStore((s) => s.copyText);
  const createSubjectOpen = useUiStore((s) => s.createSubjectOpen);
  const setCreateSubjectOpen = useUiStore((s) => s.setCreateSubjectOpen);
  const shareSubject = useUiStore((s) => s.shareSubject);
  const setShareSubject = useUiStore((s) => s.setShareSubject);

  const subjects = useTeacherStore((s) => s.subjects);
  const sessions = useTeacherStore((s) => s.sessions);
  const selectedSubjectId = useTeacherStore((s) => s.selectedSubjectId);
  const setSelectedSubjectId = useTeacherStore((s) => s.setSelectedSubjectId);
  const photos = useTeacherStore((s) => s.photos);
  const setPhotos = useTeacherStore((s) => s.setPhotos);
  const reviewDraft = useTeacherStore((s) => s.reviewDraft);
  const createSubject = useTeacherStore((s) => s.createSubject);
  const startReview = useTeacherStore((s) => s.startReview);
  const startVoiceReview = useTeacherStore((s) => s.startVoiceReview);
  const toggleDraftStudent = useTeacherStore((s) => s.toggleDraftStudent);
  const resolveUnmatched = useTeacherStore((s) => s.resolveUnmatched);
  const discardDraft = useTeacherStore((s) => s.discardDraft);
  const confirmSaveSession = useTeacherStore((s) => s.confirmSaveSession);

  const activeView = deriveTeacherView(location.pathname);

  let mobileSubHeader:
    | { title: string; backLabel: string; onBack: () => void }
    | undefined;

  if (activeView === 'review-attendance' && reviewDraft) {
    mobileSubHeader = {
      title: `Review · ${reviewDraft.subjectCode}`,
      backLabel: 'Back',
      onBack: () => navigate('/teacher/take-attendance'),
    };
  } else if (activeView === 'subject-details') {
    const id = location.pathname.split('/teacher/subjects/')[1];
    const subj = subjects.find((s) => s.id === id);
    if (subj) {
      mobileSubHeader = {
        title: `${subj.code} · ${subj.section}`,
        backLabel: 'Back',
        onBack: () => navigate('/teacher/subjects'),
      };
    }
  } else if (activeView === 'session-details') {
    mobileSubHeader = {
      title: 'Session details',
      backLabel: 'Records',
      onBack: () => navigate('/teacher/records'),
    };
  }

  const handleNavigate = (view: TeacherView) => {
    switch (view) {
      case 'dashboard':
        navigate('/teacher/dashboard');
        break;
      case 'take-attendance':
        navigate('/teacher/take-attendance');
        break;
      case 'review-attendance':
        navigate('/teacher/review-attendance');
        break;
      case 'subjects':
        navigate('/teacher/subjects');
        break;
      case 'records':
        navigate('/teacher/records');
        break;
      default:
        navigate('/teacher/dashboard');
    }
  };

  return (
    <>
      <TeacherShell
        activeView={activeView}
        onNavigate={handleNavigate}
        teacherName={teacher.name || teacher.username}
        teacherDepartment={teacher.username ? `@${teacher.username}` : 'Teacher'}
        onSignOut={() => {
          signOut();
          navigate('/');
        }}
        theme={theme}
        onToggleTheme={toggleTheme}
        mobileSubHeader={mobileSubHeader}
        hideMobileBottomNav={activeView === 'review-attendance'}
      >
        <Routes>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route
            path="dashboard"
            element={
              <DashboardScreen
                subjects={subjects}
                sessions={sessions}
                onTakeAttendance={() => navigate('/teacher/take-attendance')}
                onViewAllRecords={() => navigate('/teacher/records')}
                onOpenSession={(sessionId) => navigate(`/teacher/records/${sessionId}`)}
                onCreateSubject={() => setCreateSubjectOpen(true)}
              />
            }
          />
          <Route
            path="subjects"
            element={
              <SubjectsScreen
                subjects={subjects}
                onCreateSubject={() => setCreateSubjectOpen(true)}
                onShareSubject={(subj) => setShareSubject(subj)}
                onOpenSubject={(subjectId) => navigate(`/teacher/subjects/${subjectId}`)}
              />
            }
          />
          <Route path="subjects/:subjectId" element={<SubjectDetailsRoute />} />
          <Route
            path="take-attendance"
            element={
              <TakeAttendanceScreen
                subjects={subjects}
                selectedSubjectId={selectedSubjectId || subjects[0]?.id || ''}
                onSelectSubject={setSelectedSubjectId}
                photos={photos}
                onChangePhotos={setPhotos}
                onAnalyseComplete={async (input) => {
                  await startReview(input);
                  navigate('/teacher/review-attendance');
                }}
                onAnalyseVoiceComplete={async (input) => {
                  await startVoiceReview(input);
                  navigate('/teacher/review-attendance');
                }}
              />
            }
          />
          <Route
            path="review-attendance"
            element={
              reviewDraft ? (
                <ReviewAttendanceScreen
                  draft={reviewDraft}
                  onToggleStudent={toggleDraftStudent}
                  onResolveUnmatched={resolveUnmatched}
                  onDiscard={() => {
                    discardDraft();
                    navigate('/teacher/take-attendance');
                  }}
                  onConfirmSave={async () => {
                    await confirmSaveSession();
                    navigate('/teacher/records');
                  }}
                />
              ) : (
                <Navigate to="/teacher/take-attendance" replace />
              )
            }
          />
          <Route
            path="records"
            element={
              <RecordsScreen
                subjects={subjects}
                sessions={sessions}
                onOpenSession={(sessionId) => navigate(`/teacher/records/${sessionId}`)}
                onNotify={(text) => pushToast(text)}
              />
            }
          />
          <Route path="records/:sessionId" element={<SessionDetailsRoute />} />
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Routes>
      </TeacherShell>

      <CreateSubjectModal
        open={createSubjectOpen}
        onClose={() => setCreateSubjectOpen(false)}
        onCreate={(input) => createSubject(input, teacher.name)}
        onCopyCode={(code) => copyText('Joining code', code)}
      />

      <ShareInviteModal
        subject={shareSubject}
        onClose={() => setShareSubject(null)}
        onCopy={copyText}
      />
    </>
  );
}
