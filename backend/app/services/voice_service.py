
from functools import lru_cache
import webrtcvad
import numpy as np
from resemblyzer import VoiceEncoder, preprocess_wav


class VoiceRecognitionError(Exception):
    """Raised when voice processing fails."""


@lru_cache(maxsize=1)
def get_voice_encoder():
    """
    Load the Resemblyzer model only when voice recognition
    is requested. Reuse it for subsequent requests.
    """
    try:
        import torch

        original_load = torch.load

        def _load_compat(*args, **kwargs):
            kwargs.setdefault("weights_only", False)
            return original_load(*args, **kwargs)

        torch.load = _load_compat
        try:
            return VoiceEncoder()
        finally:
            torch.load = original_load
    except Exception as error:
        raise VoiceRecognitionError(
            "Unable to load the voice recognition model."
        ) from error


def extract_voice_embedding(audio_bytes: bytes) -> list[float]:
    """
    Extract a speaker embedding from uploaded audio.
    """
    if not audio_bytes:
        raise VoiceRecognitionError("Audio file is empty.")

    try:
        import io
        import soundfile as sf

        audio, sample_rate = sf.read(
            io.BytesIO(audio_bytes),
            dtype="float32",
        )

        if audio.ndim == 2:
            audio = np.mean(audio, axis=1)

        if len(audio) == 0:
            raise VoiceRecognitionError("Audio contains no usable samples.")

        wav = preprocess_wav(audio, source_sr=sample_rate)

        if len(wav) == 0:
            raise VoiceRecognitionError("Could not process the audio.")

        encoder = get_voice_encoder()
        embedding = encoder.embed_utterance(wav)

        return embedding.astype(float).tolist()

    except VoiceRecognitionError:
        raise
    except Exception as error:
        raise VoiceRecognitionError(
            "Could not extract a voice profile from this audio."
        ) from error



def extract_speech_segments(
    audio_bytes: bytes,
    min_segment_seconds: float = 1.5,
) -> list[np.ndarray]:
    """
    Detect speech regions in an audio recording.

    Returns separate speech segments as 16 kHz float32 arrays.
    """
    import io
    import soundfile as sf

    try:
        audio, sample_rate = sf.read(
            io.BytesIO(audio_bytes),
            dtype="float32",
        )

        if audio.ndim == 2:
            audio = np.mean(audio, axis=1)

        if len(audio) == 0:
            raise VoiceRecognitionError("Audio contains no usable samples.")

        # Resample and normalize using Resemblyzer preprocessing.
        wav = preprocess_wav(audio, source_sr=sample_rate)

        sample_rate = 16000
        frame_duration_ms = 30
        frame_size = int(sample_rate * frame_duration_ms / 1000)

        # WebRTC VAD requires 16-bit PCM frames.
        pcm_audio = (
            np.clip(wav, -1.0, 1.0) * 32767
        ).astype(np.int16)

        vad = webrtcvad.Vad(2)

        frames = [
            pcm_audio[i:i + frame_size]
            for i in range(0, len(pcm_audio) - frame_size + 1, frame_size)
        ]

        segments = []
        current_frames = []
        silence_frames = 0

        max_silence_frames = 10  # 300 ms

        for frame in frames:
            frame_bytes = frame.tobytes()

            is_speech = vad.is_speech(
                frame_bytes,
                sample_rate,
            )

            if is_speech:
                current_frames.append(frame)
                silence_frames = 0

            elif current_frames:
                silence_frames += 1

                # Preserve short pauses inside speech.
                current_frames.append(frame)

                if silence_frames > max_silence_frames:
                    segment = np.concatenate(current_frames[:-max_silence_frames])

                    duration = len(segment) / sample_rate

                    if duration >= min_segment_seconds:
                        segments.append(
                            segment.astype(np.float32) / 32768.0
                        )

                    current_frames = []
                    silence_frames = 0

        # Process the final segment.
        if current_frames:
            segment = np.concatenate(current_frames)
            duration = len(segment) / sample_rate

            if duration >= min_segment_seconds:
                segments.append(
                    segment.astype(np.float32) / 32768.0
                )

        if not segments:
            raise VoiceRecognitionError(
                "No sufficiently long speech segments were detected."
            )

        return segments

    except VoiceRecognitionError:
        raise
    except Exception as error:
        raise VoiceRecognitionError(
            "Unable to detect speech segments in the recording."
        ) from error



def extract_segment_embeddings(audio_bytes: bytes) -> list[list[float]]:
    """
    Extract one speaker embedding from each detected speech segment.
    """
    segments = extract_speech_segments(audio_bytes)
    encoder = get_voice_encoder()

    embeddings = []

    for segment in segments:
        embedding = encoder.embed_utterance(segment)
        embeddings.append(embedding.astype(float).tolist())

    if not embeddings:
        raise VoiceRecognitionError(
            "No usable voice embeddings could be generated."
        )

    return embeddings
