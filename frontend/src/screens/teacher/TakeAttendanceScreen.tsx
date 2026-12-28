import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  Camera,
  FilePlus2,
  Loader2,
  Mic,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { ClassroomPhoto, Subject } from '../../types';
import { ApiError } from '../../api/client';
import { Modal } from '../../components/Modal';
import { VoiceRecorderCard } from '../../components/VoiceRecorderCard';
import { formatShortDate, validatePhotoBatch } from '../../utils/attendance';

interface TakeAttendanceScreenProps {
  subjects: Subject[];
  selectedSubjectId: string;
  onSelectSubject: (subjectId: string) => void;
  photos: ClassroomPhoto[];
  onChangePhotos: (photos: ClassroomPhoto[]) => void;
  onAnalyseComplete: (input: {
    subjectId: string;
    startTimeIso: string;
    endTimeIso: string;
  }) => Promise<void>;
  onAnalyseVoiceComplete: (input: {
    subjectId: string;
    startTimeIso: string;
    endTimeIso: string;
    audioFile: File;
  }) => Promise<void>;
}

function getDefaultTimeInputs() {
  const now = new Date();
  const { isoDate } = formatShortDate(now);
  const startHour = String(now.getHours()).padStart(2, '0');
  const startMin = String(now.getMinutes()).padStart(2, '0');
  const endDate = new Date(now.getTime() + 60 * 60 * 1000);
  const endHour = String(endDate.getHours()).padStart(2, '0');
  const endMin = String(endDate.getMinutes()).padStart(2, '0');
  return {
    date: isoDate,
    startTime: `${startHour}:${startMin}`,
    endTime: `${endHour}:${endMin}`,
  };
}

export function TakeAttendanceScreen({
  subjects,
  selectedSubjectId,
  onSelectSubject,
  photos,
  onChangePhotos,
  onAnalyseComplete,
  onAnalyseVoiceComplete,
}: TakeAttendanceScreenProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [defaults] = useState(getDefaultTimeInputs);
  const [mode, setMode] = useState<'face' | 'voice'>('face');
  const [voiceAudio, setVoiceAudio] = useState<File | null>(null);
  const [sessionDate, setSessionDate] = useState(defaults.date);
  const [startTime, setStartTime] = useState(defaults.startTime);
  const [endTime, setEndTime] = useState(defaults.endTime);
  const [error, setError] = useState<string | null>(null);
  const [analysing, setAnalysing] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  };

  useEffect(() => {
    if (!cameraOpen) {
      stopCameraStream();
      return;
    }

    let cancelled = false;
    setCameraError(null);
    setCameraReady(false);

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (!cancelled) {
          setCameraError('Camera is unavailable on this device or browser.');
        }
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' },
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({ video: true });
        }

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraReady(true);
      } catch (err) {
        if (cancelled) return;
        if (
          err instanceof DOMException &&
          (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError')
        ) {
          setCameraError('No camera device was detected.');
        } else {
          setCameraError('Camera permission denied. Allow camera access in your browser settings.');
        }
      }
    })();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [cameraOpen]);

  const handleCaptureFromCamera = () => {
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
        const fileName = `classroom_${Date.now()}.jpg`;
        const file = new File([blob], fileName, { type: 'image/jpeg' });
        const validationError = validatePhotoBatch([file], photos.length);
        if (validationError) {
          setCameraError(validationError.message);
          return;
        }
        setError(null);
        setCameraError(null);
        onChangePhotos([
          ...photos,
          {
            id: `cam-${Date.now()}`,
            name: fileName,
            url: URL.createObjectURL(file),
            sizeBytes: file.size,
            file,
          },
        ]);
      },
      'image/jpeg',
      0.92,
    );
  };

  const handleFilesSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    const validationError = validatePhotoBatch(files, photos.length);
    if (validationError) {
      setError(validationError.message);
      event.target.value = '';
      return;
    }

    setError(null);
    const additions: ClassroomPhoto[] = files.map((file, idx) => ({
      id: `upload-${Date.now()}-${idx}`,
      name: file.name,
      url: URL.createObjectURL(file),
      sizeBytes: file.size,
      file,
    }));
    onChangePhotos([...photos, ...additions]);
    event.target.value = '';
  };

  const handleRemovePhoto = (photoId: string) => {
    const target = photos.find((p) => p.id === photoId);
    if (target?.url.startsWith('blob:')) {
      URL.revokeObjectURL(target.url);
    }
    onChangePhotos(photos.filter((p) => p.id !== photoId));
    setError(null);
  };

  const handleAnalyse = async () => {
    if (!selectedSubjectId) {
      setError('Create or select a subject before analysing.');
      return;
    }
    if (mode === 'face' && photos.length === 0) {
      setError('Add at least one classroom photo before running face matching.');
      return;
    }
    if (mode === 'voice' && !voiceAudio) {
      setError('Record or upload a WAV/FLAC classroom audio file before running voice matching.');
      return;
    }
    if (!sessionDate || !startTime || !endTime) {
      setError('Select a valid date, start time, and end time.');
      return;
    }

    const start = new Date(`${sessionDate}T${startTime}:00`);
    const end = new Date(`${sessionDate}T${endTime}:00`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      setError('Invalid session date or time.');
      return;
    }
    if (end <= start) {
      setError('End time must be later than start time.');
      return;
    }

    setError(null);
    setAnalysing(true);
    try {
      if (mode === 'voice' && voiceAudio) {
        await onAnalyseVoiceComplete({
          subjectId: selectedSubjectId,
          startTimeIso: start.toISOString(),
          endTimeIso: end.toISOString(),
          audioFile: voiceAudio,
        });
      } else {
        await onAnalyseComplete({
          subjectId: selectedSubjectId,
          startTimeIso: start.toISOString(),
          endTimeIso: end.toISOString(),
        });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Unable to analyse attendance. Please try again.');
      }
    } finally {
      setAnalysing(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div>
        <h1 className="text-[28px] md:text-[26px] font-bold tracking-tight text-[#161614] dark:text-[#F3F3EE]">
          Take attendance
        </h1>
        <p className="mt-0.5 text-sm text-[#5C5D56] dark:text-[#A8AA9F]">
          <span className="md:hidden">Choose a subject and add classroom photos.</span>
          <span className="hidden md:inline">
            Select a subject, set the session time, upload classroom photos, and run AI face matching.
          </span>
        </p>
      </div>

      <section className="mt-6 md:p-6 md:rounded-2xl md:bg-white md:dark:bg-[#1B1C19] md:border md:border-[#E6E6E0] md:dark:border-[#2C2D28]">
        {/* Step 1: Subject & Time */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-6">
            <label
              htmlFor="attendance-subject-select"
              className="block text-xs font-semibold text-[#161614] dark:text-[#E5E6DF] mb-2"
            >
              1. Choose subject
            </label>
            <select
              id="attendance-subject-select"
              value={selectedSubjectId}
              onChange={(e) => {
                onSelectSubject(e.target.value);
                setError(null);
              }}
              disabled={subjects.length === 0}
              className="w-full h-11 px-3.5 rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#141513] text-sm font-medium text-[#161614] dark:text-[#F3F3EE] cursor-pointer disabled:opacity-60"
            >
              {subjects.length === 0 ? (
                <option value="">No subjects available — create one first</option>
              ) : (
                subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.code} · {subject.name} ({subject.enrolledCount} students)
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="attendance-date"
              className="block text-xs font-semibold text-[#161614] dark:text-[#E5E6DF] mb-2"
            >
              Date
            </label>
            <input
              id="attendance-date"
              type="date"
              value={sessionDate}
              onChange={(e) => {
                setSessionDate(e.target.value);
                setError(null);
              }}
              className="w-full h-11 px-3 rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#141513] text-sm text-[#161614] dark:text-[#F3F3EE]"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="attendance-start"
              className="block text-xs font-semibold text-[#161614] dark:text-[#E5E6DF] mb-2"
            >
              Start time
            </label>
            <input
              id="attendance-start"
              type="time"
              value={startTime}
              onChange={(e) => {
                setStartTime(e.target.value);
                setError(null);
              }}
              className="w-full h-11 px-3 rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#141513] text-sm text-[#161614] dark:text-[#F3F3EE]"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="attendance-end"
              className="block text-xs font-semibold text-[#161614] dark:text-[#E5E6DF] mb-2"
            >
              End time
            </label>
            <input
              id="attendance-end"
              type="time"
              value={endTime}
              onChange={(e) => {
                setEndTime(e.target.value);
                setError(null);
              }}
              className="w-full h-11 px-3 rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#141513] text-sm text-[#161614] dark:text-[#F3F3EE]"
            />
          </div>
        </div>

        {/* Step 2: Capture Mode & Media */}
        <div className="mt-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold text-[#161614] dark:text-[#E5E6DF]">
                {mode === 'face'
                  ? `2. Classroom photos (${photos.length} selected)`
                  : '2. Classroom voice audio'}
              </span>

              <div
                role="tablist"
                aria-label="Attendance recognition mode"
                className="inline-flex p-0.5 rounded-lg bg-[#EFEFEA] dark:bg-[#242621]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'face'}
                  onClick={() => {
                    setMode('face');
                    setError(null);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    mode === 'face'
                      ? 'bg-white text-[#161614] shadow-sm dark:bg-[#1B1C19] dark:text-[#F3F3EE]'
                      : 'text-[#5C5D56] dark:text-[#9A9C92]'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Photos</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'voice'}
                  onClick={() => {
                    setMode('voice');
                    setError(null);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    mode === 'voice'
                      ? 'bg-white text-[#161614] shadow-sm dark:bg-[#1B1C19] dark:text-[#F3F3EE]'
                      : 'text-[#5C5D56] dark:text-[#9A9C92]'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Voice</span>
                </button>
              </div>
            </div>

            {mode === 'face' && (
              <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handleFilesSelected}
                  className="sr-only"
                  aria-label="Upload classroom photos"
                />

                <button
                  type="button"
                  onClick={() => setCameraOpen(true)}
                  className="min-h-[44px] md:min-h-[40px] px-4 rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#1B1C19] text-sm md:text-xs font-semibold text-[#161614] dark:text-[#F3F3EE] hover:bg-[#F1F1EC] dark:hover:bg-[#252622] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
                  <span className="md:hidden">Camera</span>
                  <span className="hidden md:inline">Use camera</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[44px] md:min-h-[40px] px-4 rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#1B1C19] text-sm md:text-xs font-semibold text-[#161614] dark:text-[#F3F3EE] hover:bg-[#F1F1EC] dark:hover:bg-[#252622] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                  <span className="md:hidden">Upload</span>
                  <span className="hidden md:inline">Add photos</span>
                </button>
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 p-3.5 rounded-xl bg-[#FEF2F2] text-[#991B1B] dark:bg-[#491010] dark:text-[#FCA5A5] text-sm flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'voice' ? (
            <div className="mt-4">
              <VoiceRecorderCard
                audioFile={voiceAudio}
                onChangeAudio={(file) => {
                  setVoiceAudio(file);
                  setError(null);
                }}
                hint="Record classroom audio or upload a WAV/FLAC file (max 10 MB) to match enrolled student voices."
              />
            </div>
          ) : photos.length === 0 ? (
            <div className="mt-4 p-8 rounded-2xl border border-dashed border-[#D3D3CB] dark:border-[#33352F] bg-white dark:bg-[#141513] text-center">
              <p className="text-sm font-semibold text-[#161614] dark:text-[#F3F3EE]">
                No classroom photos added
              </p>
              <p className="mt-1 text-xs text-[#5C5D56] dark:text-[#A8AA9F]">
                Upload JPG, PNG, or WebP photos (up to 5 MB each, max 10 photos).
              </p>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {photos.map((photo, index) => (
                <figure
                  key={photo.id}
                  className="rounded-xl overflow-hidden bg-white dark:bg-[#141513] border border-[#E6E6E0] dark:border-[#2C2D28]"
                >
                  <div className="aspect-[16/10] w-full bg-[#E9E9E3] dark:bg-[#232520] overflow-hidden">
                    <img
                      src={photo.url}
                      alt={`Classroom photo ${index + 1}: ${photo.name}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <figcaption className="px-3 py-2.5 flex items-center justify-between gap-2 text-xs text-[#5C5D56] dark:text-[#B4B6AC]">
                    <span className="truncate font-medium">
                      <span className="md:hidden">Photo {index + 1}</span>
                      <span className="hidden md:inline">{photo.name}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(photo.id)}
                      aria-label={`Remove ${photo.name}`}
                      className="p-1 rounded-md text-[#5C5D56] hover:text-[#991B1B] hover:bg-[#FEF2F2] dark:text-[#A8AA9F] dark:hover:text-[#FCA5A5] dark:hover:bg-[#491010] transition-colors cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4 md:hidden" />
                      <Trash2 className="hidden md:block w-3.5 h-3.5" />
                    </button>
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>

        {/* Analyse Action */}
        <div className="mt-6 pt-5 md:border-t md:border-[#ECECE6] md:dark:border-[#292B26] flex md:justify-end">
          <button
            type="button"
            onClick={handleAnalyse}
            disabled={analysing || subjects.length === 0}
            className="w-full md:w-auto min-h-[48px] md:min-h-[44px] px-6 rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] disabled:opacity-60 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            {analysing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{mode === 'voice' ? 'Analysing audio…' : 'Analysing photos…'}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>{mode === 'voice' ? 'Analyse audio' : 'Analyse photos'}</span>
              </>
            )}
          </button>
        </div>
      </section>

      <Modal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        title="Capture classroom photo"
        subtitle={`Take one or more photos (${photos.length}/10 added).`}
        maxWidthClass="max-w-[560px]"
      >
        <div className="flex flex-col gap-4">
          <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#1D1E1B] border border-[#E6E6E0] dark:border-[#2C2D28]">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={cameraReady ? 'w-full h-full object-cover' : 'hidden'}
            />
            {!cameraReady && !cameraError && (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-white text-xs">
                <Loader2 className="w-6 h-6 animate-spin text-[#C4F35E]" />
                <span>Starting camera…</span>
              </div>
            )}
            {cameraError && (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-center text-[#FCA5A5] text-xs sm:text-sm">
                <AlertCircle className="w-6 h-6" />
                <span>{cameraError}</span>
              </div>
            )}
          </div>

          {cameraError && cameraReady && (
            <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">{cameraError}</p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E6E6E0] dark:border-[#2C2D28]">
            <button
              type="button"
              onClick={() => setCameraOpen(false)}
              className="px-4 py-2.5 min-h-[42px] rounded-xl border border-[#E6E6E0] dark:border-[#2C2D28] bg-white dark:bg-[#1B1C19] text-sm font-medium text-[#161614] dark:text-[#F3F3EE] hover:bg-[#F1F1EC] dark:hover:bg-[#252622] transition-colors cursor-pointer"
            >
              Done
            </button>
            <button
              type="button"
              onClick={handleCaptureFromCamera}
              disabled={!cameraReady}
              className="px-5 py-2.5 min-h-[42px] rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] disabled:opacity-50 text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>Capture photo</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
