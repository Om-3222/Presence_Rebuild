import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { AlertCircle, Mic, Square, Trash2, Upload } from 'lucide-react';
import { convertBlobToWavFile, validateAudioFile } from '../utils/audio';

interface VoiceRecorderCardProps {
  audioFile: File | null;
  onChangeAudio: (file: File | null) => void;
  hint?: string;
}

export function VoiceRecorderCard({
  audioFile,
  onChangeAudio,
  hint = 'Record a short voice clip or upload a WAV/FLAC file (max 10 MB).',
}: VoiceRecorderCardProps) {
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!audioFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(audioFile);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [audioFile]);

  const stopTracksAndTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      stopTracksAndTimer();
    };
  }, []);

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Microphone recording is unavailable in this browser. Upload a WAV or FLAC file instead.');
      return;
    }

    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        stopTracksAndTimer();
        setRecording(false);
        const rawBlob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        chunksRef.current = [];

        if (rawBlob.size === 0) {
          setError('Recorded audio was empty. Please try again.');
          return;
        }

        setProcessing(true);
        try {
          const wavFile = await convertBlobToWavFile(rawBlob);
          const validationErr = validateAudioFile(wavFile);
          if (validationErr) {
            setError(validationErr);
            return;
          }
          onChangeAudio(wavFile);
        } catch {
          setError('Could not process recorded audio. Try uploading a WAV or FLAC file.');
        } finally {
          setProcessing(false);
        }
      };

      recorder.start();
      setSeconds(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      stopTracksAndTimer();
      setError('Microphone permission denied. Allow mic access or upload a WAV/FLAC file.');
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const handleFileSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const validationErr = validateAudioFile(file);
    if (validationErr) {
      setError(validationErr);
      event.target.value = '';
      return;
    }
    setError(null);
    onChangeAudio(file);
    event.target.value = '';
  };

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-[#F7F7F5] dark:bg-[#141513] p-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/wav,audio/x-wav,audio/flac,.wav,.flac"
        onChange={handleFileSelected}
        className="sr-only"
        aria-label="Upload WAV or FLAC audio file"
      />

      {error && (
        <div
          role="alert"
          className="mb-3 p-2.5 rounded-lg bg-[#FEF2F2] text-[#991B1B] dark:bg-[#491010] dark:text-[#FCA5A5] text-xs flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {audioFile && previewUrl ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#161614] dark:text-[#F3F3EE] truncate">
              {audioFile.name} ({(audioFile.size / 1024).toFixed(0)} KB)
            </span>
            <button
              type="button"
              onClick={() => {
                onChangeAudio(null);
                setError(null);
              }}
              aria-label="Remove audio"
              className="p-1.5 rounded-lg text-[#5C5D56] hover:text-[#991B1B] hover:bg-[#FEF2F2] dark:text-[#A8AA9F] dark:hover:text-[#FCA5A5] dark:hover:bg-[#491010] transition-colors cursor-pointer shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
          <audio controls src={previewUrl} className="w-full h-9" />
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-xs text-[#5C5D56] dark:text-[#A8AA9F]">{hint}</p>

          <div className="flex flex-wrap items-center gap-2">
            {recording ? (
              <button
                type="button"
                onClick={stopRecording}
                className="min-h-[38px] px-3.5 rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Stop recording ({formatTimer(seconds)})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={startRecording}
                disabled={processing}
                className="min-h-[38px] px-3.5 rounded-lg bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] disabled:opacity-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{processing ? 'Encoding WAV…' : 'Record voice'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={recording || processing}
              className="min-h-[38px] px-3.5 rounded-lg border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#1B1C19] text-xs font-semibold text-[#161614] dark:text-[#F3F3EE] hover:bg-[#F1F1EC] dark:hover:bg-[#252622] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Upload WAV / FLAC</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
