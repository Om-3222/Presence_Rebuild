const ALLOWED_AUDIO_TYPES = new Set(['audio/wav', 'audio/x-wav', 'audio/flac']);
const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

export function validateAudioFile(file: {
  name: string;
  type: string;
  size: number;
}): string | null {
  if (!ALLOWED_AUDIO_TYPES.has(file.type)) {
    return `"${file.name}" is not supported. Upload a WAV or FLAC audio file.`;
  }
  if (file.size === 0) {
    return `"${file.name}" is empty.`;
  }
  if (file.size > MAX_AUDIO_BYTES) {
    return `"${file.name}" exceeds the 10 MB limit.`;
  }
  return null;
}

function writeString(view: DataView, offset: number, str: string): void {
  for (let i = 0; i < str.length; i += 1) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

export function encodePcmToWav(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeString(view, 36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export async function convertBlobToWavFile(
  blob: Blob,
  filename = `voice_${Date.now()}.wav`,
): Promise<File> {
  const arrayBuffer = await blob.arrayBuffer();
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  const audioCtx = new AudioCtx();
  try {
    const decoded = await audioCtx.decodeAudioData(arrayBuffer);
    const channelCount = decoded.numberOfChannels;
    const length = decoded.length;
    const mono = new Float32Array(length);

    for (let ch = 0; ch < channelCount; ch += 1) {
      const data = decoded.getChannelData(ch);
      for (let i = 0; i < length; i += 1) {
        mono[i] += data[i] / channelCount;
      }
    }

    const wavBlob = encodePcmToWav(mono, decoded.sampleRate);
    return new File([wavBlob], filename, { type: 'audio/wav' });
  } finally {
    await audioCtx.close().catch(() => {});
  }
}
