import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Loader2,
  Upload,
} from 'lucide-react';
import type { StudentProfile, ThemeMode } from '../../types';
import {
  ApiError,
  enrollStudentVoice,
  loginStudent,
  registerStudent,
  setStoredAuth,
} from '../../api/client';
import { useUiStore } from '../../store/useUiStore';
import { BrandMark } from '../../components/BrandMark';
import { StatusBadge } from '../../components/StatusBadge';
import { ThemeToggle } from '../../components/ThemeToggle';
import { VoiceRecorderCard } from '../../components/VoiceRecorderCard';

interface StudentRegistrationScreenProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onBack: () => void;
  onRegistered: (student: StudentProfile) => void;
}

export function StudentRegistrationScreen({
  theme,
  onToggleTheme,
  onBack,
  onRegistered,
}: StudentRegistrationScreenProps) {
  const [fullName, setFullName] = useState('');
  const [consent, setConsent] = useState(false);
  const [capturedImage, setCapturedImage] = useState<File | Blob | null>(null);
  const [voiceAudio, setVoiceAudio] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [liveCameraActive, setLiveCameraActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setLiveCameraActive(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera is unavailable on this device. Upload a clear face photo instead.');
      return;
    }
    try {
      setError(null);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      setCapturedImage(null);
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setLiveCameraActive(true);
    } catch (err) {
      if (err instanceof DOMException && (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError')) {
        setError('No camera device was detected. Upload a face photo instead.');
      } else {
        setError('Camera permission denied. Allow camera access or upload a face photo.');
      }
    }
  };

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        stopCamera();
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setCapturedImage(blob);
        setPreviewUrl(URL.createObjectURL(blob));
        setError(null);
      },
      'image/jpeg',
      0.92,
    );
  };

  const handleFileSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPEG, PNG, and WebP images are supported.');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must not exceed 5 MB.');
      event.target.value = '';
      return;
    }
    stopCamera();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setCapturedImage(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError(null);
    event.target.value = '';
  };

  const handleRetake = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setCapturedImage(null);
    setError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = fullName.trim();
    if (!trimmedName) {
      setError('Enter your full name to create your student account.');
      return;
    }
    if (!capturedImage) {
      setError('Capture or upload one clear photo of your face before registering.');
      return;
    }
    if (!consent) {
      setError('Please provide biometric consent so Presence can match your face in class photos.');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const regRes = await registerStudent({
        name: trimmedName,
        consent,
        image: capturedImage,
      });

      const loginRes = await loginStudent(capturedImage);
      setStoredAuth(loginRes.access_token, 'student');

      if (voiceAudio) {
        try {
          await enrollStudentVoice(voiceAudio);
        } catch (voiceErr) {
          const detail =
            voiceErr instanceof ApiError
              ? voiceErr.detail
              : 'Could not save voice profile.';
          useUiStore
            .getState()
            .pushToast(`Account created, but voice enrollment failed: ${detail}`, 'error');
        }
      }

      stopCamera();

      onRegistered({
        id: String(regRes.student_id),
        name: regRes.name,
        rollId: `#${regRes.student_id}`,
        faceVerified: true,
        consentGiven: true,
        enrolledSubjectIds: [],
      });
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
          onClick={() => {
            stopCamera();
            onBack();
          }}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#161614] dark:text-[#F3F3EE] hover:opacity-75 transition-opacity cursor-pointer min-h-[40px] whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="sm:hidden">Back</span>
          <span className="hidden sm:inline">Back to face sign in</span>
        </button>
        <div className="flex items-center gap-3">
          <BrandMark />
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-6 sm:py-10">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="w-full max-w-[440px] bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] rounded-2xl p-6 sm:p-8 animate-fade-in"
        >
          <h1 className="text-[24px] font-bold tracking-tight text-[#161614] dark:text-[#F3F3EE]">
            Student registration
          </h1>
          <p className="mt-1 text-sm text-[#5C5D56] dark:text-[#A8AA9F]">
            Enter your name and capture one clear photo for attendance matching.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileSelected}
            className="sr-only"
            aria-label="Upload face photo"
          />

          {error && (
            <div
              role="alert"
              className="mt-4 p-3 rounded-xl bg-[#FEF2F2] text-[#991B1B] dark:bg-[#5B1111] dark:text-[#FCA5A5] text-xs sm:text-sm flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-5">
            <label
              htmlFor="student-fullname"
              className="block text-xs font-semibold text-[#161614] dark:text-[#E5E6DF] mb-1.5"
            >
              Full name
            </label>
            <input
              id="student-fullname"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full h-11 px-3.5 rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#141513] text-sm text-[#161614] dark:text-[#F3F3EE] placeholder:text-[#9A9B93]"
            />
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-[#161614] dark:text-[#E5E6DF]">
                Face capture
              </span>
              {capturedImage ? (
                <StatusBadge variant="verified" label="Captured" compact />
              ) : (
                <span className="text-xs font-medium text-[#5C5D56] dark:text-[#9A9C92]">
                  Not captured
                </span>
              )}
            </div>

            <div className="relative aspect-[16/11] w-full rounded-xl overflow-hidden bg-[#1D1E1B] border border-[#E6E6E0] dark:border-[#2C2D28]">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={liveCameraActive ? 'w-full h-full object-cover scale-x-[-1]' : 'hidden'}
              />
              {liveCameraActive ? (
                <button
                  type="button"
                  onClick={captureFrame}
                  className="absolute bottom-3 right-3 px-4 py-2 min-h-[36px] rounded-lg bg-[#C4F35E] text-[#141513] text-xs font-semibold hover:bg-[#B6E74F] cursor-pointer"
                >
                  Capture photo
                </button>
              ) : previewUrl ? (
                <>
                  <img
                    src={previewUrl}
                    alt="Captured student face preview"
                    className="w-full h-full object-cover object-center"
                  />
                  <button
                    type="button"
                    onClick={handleRetake}
                    className="absolute bottom-3 right-3 px-3.5 py-2 min-h-[36px] rounded-lg bg-white text-[#161614] border border-[#E6E6E0] shadow-sm text-xs font-semibold hover:bg-[#F7F7F5] transition-colors cursor-pointer"
                  >
                    Retake photo
                  </button>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-white p-4 text-center">
                  <Camera className="w-7 h-7 text-[#C4F35E]" />
                  <p className="text-xs text-[#C7C9BE]">
                    Look straight at the camera in good lighting or upload a photo.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={startCamera}
                      className="px-3.5 py-2 rounded-lg bg-[#C4F35E] text-[#141513] text-xs font-semibold hover:bg-[#B6E74F] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Use camera</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-lg bg-white/10 text-white hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload photo</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-[#161614] dark:text-[#E5E6DF]">
                Voice profile <span className="font-normal text-[#5C5D56] dark:text-[#9A9C92]">(Optional)</span>
              </span>
              {voiceAudio && <StatusBadge variant="verified" label="Ready" compact />}
            </div>
            <VoiceRecorderCard
              audioFile={voiceAudio}
              onChangeAudio={setVoiceAudio}
              hint="Optionally record a 3–5 second voice sample or upload WAV/FLAC for voice attendance."
            />
          </div>

          <label className="mt-5 flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                if (e.target.checked) setError(null);
              }}
              className="mt-0.5 w-4 h-4 rounded accent-[#20211F] dark:accent-[#C4F35E] shrink-0"
            />
            <span className="text-xs leading-[1.45] text-[#5C5D56] dark:text-[#A8AA9F]">
              I consent to Presence storing my face profile for classroom attendance
              verification.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 w-full min-h-[46px] rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] disabled:opacity-60 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Registering…</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Create student account</span>
              </>
            )}
          </button>
        </form>
      </main>

      <footer className="py-5 px-4 text-center text-xs text-[#5C5D56] dark:text-[#9A9C92]">
        You can withdraw consent or delete your face profile anytime.
      </footer>
    </div>
  );
}
