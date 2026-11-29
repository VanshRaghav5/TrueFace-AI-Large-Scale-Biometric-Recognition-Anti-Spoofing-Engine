"""Audio preprocessing pipeline for speaker verification.

Applies a chain of signal-processing steps to raw browser mic recordings
before embedding extraction. The goal is to bring browser-captured audio
(WebM→WAV, variable mic quality, room noise) closer to the clean 16kHz
VoxCeleb-style audio the ECAPA-TDNN model was trained on.

Steps applied (in order):
1. Resample to 16kHz (model target rate)
2. Pre-emphasis filter  — boosts high-frequency content, compensates mic roll-off
3. Wiener noise reduction — attenuates stationary background noise
4. VAD-based silence trimming — removes leading/trailing silence
5. RMS normalization — ensures consistent loudness across recordings

Each step is independently guarded; a failure falls through to the next step
using the previous output, so preprocessing never raises.
"""

from __future__ import annotations

import numpy as np
from dataclasses import dataclass
from typing import Optional
from scipy import signal as scipy_signal


@dataclass
class PreprocessingStats:
    original_duration_s: float
    processed_duration_s: float
    original_sr: int
    processed_sr: int
    rms_before: float
    rms_after: float
    silence_trimmed_s: float
    steps_applied: list[str]


TARGET_SR = 16_000
PRE_EMPHASIS_COEF = 0.97       # standard telephony pre-emphasis
TARGET_RMS = 0.08              # consistent loudness level
MIN_DURATION_S = 0.5           # discard clips shorter than this after trimming
VAD_FRAME_MS = 20              # VAD frame length in milliseconds
VAD_ENERGY_PERCENTILE = 20     # noise floor percentile
VAD_ENERGY_MULTIPLIER = 4.0    # speech frame threshold = floor * multiplier
VAD_PADDING_MS = 150           # keep N ms of context around speech frames


def resample(samples: np.ndarray, src_sr: int, dst_sr: int) -> np.ndarray:
    """Resample from src_sr to dst_sr using polyphase filtering."""
    if src_sr == dst_sr:
        return samples
    num_target = int(len(samples) * dst_sr / src_sr)
    if num_target <= 0:
        return samples
    return scipy_signal.resample_poly(
        samples,
        dst_sr,
        src_sr,
        window=("kaiser", 5.0),
    ).astype(np.float32)


def apply_pre_emphasis(samples: np.ndarray, coef: float = PRE_EMPHASIS_COEF) -> np.ndarray:
    """High-pass pre-emphasis: y[n] = x[n] - coef * x[n-1].

    Flattens the speech spectrum and compensates for the low-frequency
    dominance of mic recordings, improving ECAPA-TDNN feature extraction.
    """
    if len(samples) < 2:
        return samples
    emphasized = np.empty_like(samples)
    emphasized[0] = samples[0]
    emphasized[1:] = samples[1:] - coef * samples[:-1]
    return emphasized


def wiener_noise_reduction(samples: np.ndarray, sr: int) -> np.ndarray:
    """Stationary noise reduction via Wiener filter in the STFT domain.

    Estimates the noise floor from the first 300ms and subtracts it with
    a spectral floor. Fully vectorised — no Python frame loop.
    """
    if len(samples) < sr // 4:
        return samples

    n_fft = 512
    hop = n_fft // 4
    window = np.hanning(n_fft).astype(np.float32)

    # Build STFT matrix using stride tricks (vectorised, no Python loop)
    n_frames = max(1, (len(samples) - n_fft) // hop + 1)
    # Pad signal so last frame is complete
    padded = np.zeros(n_frames * hop + n_fft, dtype=np.float32)
    padded[:len(samples)] = samples

    indices = np.arange(n_fft)[None, :] + hop * np.arange(n_frames)[:, None]
    frames = padded[indices] * window  # (n_frames, n_fft)

    stft = np.fft.rfft(frames, axis=1).T  # (freq_bins, n_frames)
    power = np.abs(stft) ** 2

    noise_frames = max(1, int(0.3 * sr / hop))
    noise_psd = np.mean(power[:, :noise_frames], axis=1, keepdims=True) + 1e-10

    snr_est = np.maximum(power / noise_psd - 1.0, 0.0)
    gain = np.maximum(snr_est / (snr_est + 1.0), 0.05)

    stft_clean = stft * gain  # (freq_bins, n_frames)

    frames_clean = np.fft.irfft(stft_clean.T, axis=1).astype(np.float32)  # (n_frames, n_fft)
    frames_clean *= window

    # Overlap-add
    out_len = n_frames * hop + n_fft
    output = np.zeros(out_len, dtype=np.float32)
    norm   = np.zeros(out_len, dtype=np.float32)
    for i in range(n_frames):
        s = i * hop
        output[s:s + n_fft] += frames_clean[i]
        norm  [s:s + n_fft] += window ** 2
    norm = np.where(norm < 1e-8, 1.0, norm)
    return (output / norm)[:len(samples)]


def vad_trim(samples: np.ndarray, sr: int) -> tuple[np.ndarray, float]:
    """Remove leading and trailing silence using energy-based VAD.

    Returns (trimmed_samples, seconds_removed).
    """
    frame_len = int(sr * VAD_FRAME_MS / 1000)
    if frame_len < 1 or len(samples) < frame_len * 2:
        return samples, 0.0

    num_frames = len(samples) // frame_len
    frames = samples[: num_frames * frame_len].reshape(num_frames, frame_len)
    energies = np.mean(frames ** 2, axis=1)

    noise_floor = np.percentile(energies, VAD_ENERGY_PERCENTILE) + 1e-9
    threshold = noise_floor * VAD_ENERGY_MULTIPLIER
    is_speech = energies > threshold

    if not np.any(is_speech):
        return samples, 0.0

    # Pad around speech frames
    pad_frames = max(1, int(VAD_PADDING_MS / VAD_FRAME_MS))
    padded = np.zeros_like(is_speech)
    for i in range(len(is_speech)):
        if is_speech[i]:
            start = max(0, i - pad_frames)
            end = min(len(is_speech), i + pad_frames + 1)
            padded[start:end] = True

    first = np.argmax(padded)
    last = len(padded) - np.argmax(padded[::-1])

    start_sample = first * frame_len
    end_sample = min(last * frame_len, len(samples))

    if end_sample <= start_sample:
        return samples, 0.0

    trimmed = samples[start_sample:end_sample]
    removed_s = (len(samples) - len(trimmed)) / sr
    return trimmed.astype(np.float32), removed_s


def rms_normalize(samples: np.ndarray, target_rms: float = TARGET_RMS) -> np.ndarray:
    """Scale audio to a consistent RMS loudness level."""
    if len(samples) == 0:
        return samples
    rms = float(np.sqrt(np.mean(samples ** 2)))
    if rms < 1e-9:
        return samples
    gain = target_rms / rms
    # Hard-limit gain to avoid amplifying very quiet noise
    gain = min(gain, 20.0)
    return np.clip(samples * gain, -1.0, 1.0).astype(np.float32)


def preprocess_for_speaker_verification(
    samples: np.ndarray,
    sample_rate: int,
) -> tuple[np.ndarray, int, PreprocessingStats]:
    """Full preprocessing pipeline for speaker verification.

    Returns (processed_samples, 16000, stats).
    Each step is guarded so a failure falls through to the previous output.
    """
    steps_applied: list[str] = []
    original_len = len(samples)
    original_sr = sample_rate
    rms_before = float(np.sqrt(np.mean(samples ** 2))) if len(samples) else 0.0

    # Step 1: Resample to 16kHz
    try:
        resampled = resample(samples, sample_rate, TARGET_SR)
        if sample_rate != TARGET_SR:
            steps_applied.append("resample")
        samples = resampled
        sample_rate = TARGET_SR
    except Exception:
        pass  # keep original sample rate

    # Step 2: Pre-emphasis
    try:
        samples = apply_pre_emphasis(samples)
        steps_applied.append("pre_emphasis")
    except Exception:
        pass

    # Step 3: Wiener noise reduction (skip for very short clips to avoid artefacts)
    if len(samples) >= sample_rate // 2:  # >= 500ms
        try:
            samples = wiener_noise_reduction(samples, sample_rate)
            steps_applied.append("wiener_denoise")
        except Exception:
            pass

    # Step 4: VAD silence trimming
    trimmed_s = 0.0
    try:
        samples, trimmed_s = vad_trim(samples, sample_rate)
        if trimmed_s > 0.05:
            steps_applied.append(f"vad_trim({trimmed_s:.2f}s)")
    except Exception:
        pass

    # Step 5: RMS normalization
    rms_after_raw = float(np.sqrt(np.mean(samples ** 2))) if len(samples) else 0.0
    try:
        samples = rms_normalize(samples)
        steps_applied.append("rms_normalize")
    except Exception:
        pass

    rms_after = float(np.sqrt(np.mean(samples ** 2))) if len(samples) else 0.0

    stats = PreprocessingStats(
        original_duration_s=round(original_len / original_sr, 3),
        processed_duration_s=round(len(samples) / sample_rate, 3),
        original_sr=original_sr,
        processed_sr=sample_rate,
        rms_before=round(rms_before, 4),
        rms_after=round(rms_after, 4),
        silence_trimmed_s=round(trimmed_s, 3),
        steps_applied=steps_applied,
    )

    return samples, sample_rate, stats
