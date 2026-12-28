import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  Loader2,
  Smile,
  Upload,
} from 'lucide-react';
import type { StudentProfile, ThemeMode } from '../../types';
import { ApiError, loginStudent, setStoredAuth } from '../../api/client';
import { BrandMark } from '../../components/BrandMark';
import { ThemeToggle } from '../../components/ThemeToggle';

type FaceScanState =
  | 'ready'
  | 'scanning'
  | 'denied'
  | 'unavailable'
  | 'error'
  | 'success';

interface StudentFaceLoginScreenProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onBack: () => void;
  onGoToRegister: () => void;
  onAuthenticated: (student: StudentProfile) => void;
}

export function StudentFaceLoginScreen({
  theme,
  onToggleTheme,
  onBack,
  onGoToRegister,
  onAuthenticated,
}: StudentFaceLoginScreenProps) {
  const [scanState, setScanState] = useState<FaceScanState>('ready');
  const [liveCameraActive, setLiveCameraActive] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(null);
  const [matchedName, setMatchedName] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
      if (uploadedPreviewUrl) {
        URL.revokeObjectURL(uploadedPreviewUrl);
      }
    };
  }, [uploadedPreviewUrl]);

  const startLiveCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setScanState('unavailable');
      return;
    }
    try {
      setErrorMessage(null);
      if (uploadedPreviewUrl) {
        URL.revokeObjectURL(uploadedPreviewUrl);
        setUploadedPreviewUrl(null);
      }
      setUploadedFile(null);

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
        await videoRef.current.play().catch(() => { });
      }
      setLiveCameraActive(true);
      setScanState('ready');
    } catch (err) {
      if (err instanceof DOMException && (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError')) {
        setScanState('unavailable');
      } else {
        setScanState('denied');
      }
    }
  };

  const handleFileSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setScanState('error');
      setErrorMessage('Only JPEG, PNG, and WebP images are supported.');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setScanState('error');
      setErrorMessage('Image size must not exceed 5 MB.');
      event.target.value = '';
      return;
    }
    stopCamera();
    if (uploadedPreviewUrl) {
      URL.revokeObjectURL(uploadedPreviewUrl);
    }
    setUploadedFile(file);
    setUploadedPreviewUrl(URL.createObjectURL(file));
    setScanState('ready');
    setErrorMessage(null);
    event.target.value = '';
  };

  const captureVideoBlob = async (): Promise<Blob | null> => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return null;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.92);
    });
  };

  const handleSignInWithFace = async () => {
    setErrorMessage(null);

    let imagePayload: File | Blob | null = uploadedFile;
    if (!imagePayload && liveCameraActive) {
      imagePayload = await captureVideoBlob();
    }

    if (!imagePayload) {
      setScanState('error');
      setErrorMessage('Start your camera or upload a face photo first.');
      return;
    }

    setScanState('scanning');
    try {
      const res = await loginStudent(imagePayload);
      setStoredAuth(res.access_token, 'student');
      setMatchedName(res.student.name);
      setScanState('success');
      setTimeout(() => {
        stopCamera();
        onAuthenticated({
          id: String(res.student.student_id),
          name: res.student.name,
          rollId: `#${res.student.student_id}`,
          faceVerified: true,
          consentGiven: true,
          enrolledSubjectIds: [],
        });
      }, 1000);
    } catch (err) {
      setScanState('error');
      if (err instanceof ApiError) {
        setErrorMessage(err.detail);
      } else {
        setErrorMessage('Unable to reach the server. Make sure the backend is running.');
      }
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
          <span className="hidden sm:inline">Back to role select</span>
        </button>
        <div className="flex items-center gap-3">
          <BrandMark />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-6 sm:py-10">
        <div className="w-full max-w-[440px] sm:bg-white sm:dark:bg-[#1B1C19] sm:border sm:border-[#E6E6E0] sm:dark:border-[#2C2D28] sm:rounded-2xl sm:p-7 animate-fade-in">
          <div className="text-center">
            <h1 className="text-[24px] font-bold tracking-tight text-[#161614] dark:text-[#F3F3EE]">
              Student face sign in
            </h1>
            <p className="mt-1 text-sm text-[#5C5D56] dark:text-[#A8AA9F]">
              Position your face inside the guide or upload a clear photo to sign in.
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileSelected}
            className="sr-only"
            aria-label="Upload face photo"
          />

          {/* Camera / Face Frame */}
          <div className="relative mt-5 aspect-[4/4.3] sm:aspect-[4/3.6] w-full rounded-2xl overflow-hidden bg-[#1D1E1B] border border-[#E6E6E0] dark:border-[#2C2D28]">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={liveCameraActive ? 'w-full h-full object-cover scale-x-[-1]' : 'hidden'}
            />
            {liveCameraActive ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <div className="w-[62%] h-[78%] rounded-full border-2 border-[#C4F35E] shadow-[0_0_0_9999px_rgba(0,0,0,0.18)]" />
              </div>
            ) : uploadedPreviewUrl ? (
              <img
                src={uploadedPreviewUrl}
                alt="Uploaded face preview"
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center text-white">
                <Camera className="w-9 h-9 text-[#C4F35E]" />
                <p className="text-xs text-[#C7C9BE] max-w-[260px]">
                  Start your webcam or upload a clear front-facing photo (JPG, PNG, or WebP).
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
                  <button
                    type="button"
                    onClick={startLiveCamera}
                    className="px-3.5 py-2 rounded-lg bg-[#C4F35E] text-[#141513] text-xs font-semibold hover:bg-[#B6E74F] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Start camera</span>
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

            {scanState === 'scanning' && (
              <div className="absolute inset-0 bg-black/45 flex flex-col items-center justify-center gap-2 text-white">
                <Loader2 className="w-8 h-8 animate-spin text-[#C4F35E]" />
                <span className="text-sm font-semibold">Verifying face match…</span>
              </div>
            )}

            {scanState === 'success' && (
              <div className="absolute inset-0 bg-[#0D3B20]/65 flex flex-col items-center justify-center gap-2 text-white">
                <CheckCircle2 className="w-10 h-10 text-[#C4F35E]" />
                <span className="text-sm font-semibold">Matched · {matchedName}</span>
              </div>
            )}
          </div>

          {scanState === 'denied' && (
            <div
              role="alert"
              className="mt-4 p-3.5 rounded-xl bg-[#FEF2F2] text-[#991B1B] dark:bg-[#5B1111] dark:text-[#FCA5A5] text-xs sm:text-sm flex items-start gap-2.5"
            >
              <CameraOff className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">Camera permission denied</p>
                <p className="mt-0.5 opacity-90">
                  Allow camera access in your browser settings, or upload a face photo instead.
                </p>
              </div>
            </div>
          )}

          {scanState === 'unavailable' && (
            <div
              role="status"
              className="mt-4 p-3.5 rounded-xl bg-[#FFF6E5] text-[#854D0E] dark:bg-[#422600] dark:text-[#FDE68A] text-xs sm:text-sm flex items-start gap-2.5"
            >
              <CameraOff className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">Camera unavailable</p>
                <p className="mt-0.5 opacity-90">
                  No camera device was detected. Use &ldquo;Upload photo&rdquo; to sign in.
                </p>
              </div>
            </div>
          )}

          {scanState === 'error' && errorMessage && (
            <div
              role="alert"
              className="mt-4 p-3.5 rounded-xl bg-[#FEF2F2] text-[#991B1B] dark:bg-[#5B1111] dark:text-[#FCA5A5] text-xs sm:text-sm flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleSignInWithFace}
            disabled={scanState === 'scanning' || scanState === 'success' || (!liveCameraActive && !uploadedFile)}
            className="mt-5 w-full min-h-[48px] rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] disabled:opacity-50 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {scanState === 'scanning' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Matching face…</span>
              </>
            ) : (
              <>
                <Smile className="w-4 h-4" aria-hidden="true" />
                <span>Sign in with face</span>
              </>
            )}
          </button>

          <div className="mt-4 flex flex-col items-center gap-2.5 text-center">
            <button
              type="button"
              onClick={() => {
                stopCamera();
                onGoToRegister();
              }}
              className="text-sm font-medium underline underline-offset-2 text-[#161614] dark:text-[#F3F3EE] hover:opacity-75 cursor-pointer"
            >
              New student? Register with face
            </button>
          </div>
        </div>
      </main>

      <footer className="py-5 px-4 text-center text-xs text-[#5C5D56] dark:text-[#9A9C92]">
        Your face data is used only for classroom attendance matching.
      </footer>
    </div>
  );
}
