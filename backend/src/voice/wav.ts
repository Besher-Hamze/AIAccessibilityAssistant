/**
 * Minimal PCM WAV helpers, enough for voiceprint clips recorded by the app
 * (16 kHz, mono, 16-bit). No native audio libraries needed.
 */

export interface PcmWav {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  /** Interleaved little-endian PCM bytes. */
  data: Buffer;
}

export function parseWav(buf: Buffer): PcmWav | null {
  if (
    buf.length < 12 ||
    buf.toString('ascii', 0, 4) !== 'RIFF' ||
    buf.toString('ascii', 8, 12) !== 'WAVE'
  ) {
    return null;
  }
  let pos = 12;
  let fmt: { format: number; channels: number; rate: number; bits: number } | null =
    null;
  while (pos + 8 <= buf.length) {
    const id = buf.toString('ascii', pos, pos + 4);
    let size = buf.readUInt32LE(pos + 4);
    const body = pos + 8;
    if (id === 'fmt ') {
      fmt = {
        format: buf.readUInt16LE(body),
        channels: buf.readUInt16LE(body + 2),
        rate: buf.readUInt32LE(body + 4),
        bits: buf.readUInt16LE(body + 14),
      };
    } else if (id === 'data') {
      // Streaming writers may leave the size unset; use the rest of the file.
      if (size === 0 || body + size > buf.length) size = buf.length - body;
      // 1 = PCM, 0xFFFE = extensible (PCM in practice for these recordings).
      if (!fmt || (fmt.format !== 1 && fmt.format !== 0xfffe) || fmt.bits !== 16) {
        return null;
      }
      return {
        sampleRate: fmt.rate,
        channels: fmt.channels,
        bitsPerSample: fmt.bits,
        data: buf.subarray(body, body + size),
      };
    }
    pos = body + size + (size & 1);
  }
  return null;
}

export function buildWav(pcm: PcmWav): Buffer {
  const header = Buffer.alloc(44);
  const blockAlign = pcm.channels * (pcm.bitsPerSample / 8);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + pcm.data.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(pcm.channels, 22);
  header.writeUInt32LE(pcm.sampleRate, 24);
  header.writeUInt32LE(pcm.sampleRate * blockAlign, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(pcm.bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(pcm.data.length, 40);
  return Buffer.concat([header, pcm.data]);
}

const FRAME_MS = 30;

/** RMS (0..1) of each 30 ms frame of the first channel. */
function frameLevels(pcm: PcmWav): number[] {
  const step = pcm.channels * 2;
  const frameSamples = Math.floor((pcm.sampleRate * FRAME_MS) / 1000);
  const total = Math.floor(pcm.data.length / step);
  const levels: number[] = [];
  for (let start = 0; start + frameSamples <= total; start += frameSamples) {
    let sum = 0;
    for (let i = start; i < start + frameSamples; i++) {
      const v = pcm.data.readInt16LE(i * step) / 32768;
      sum += v * v;
    }
    levels.push(Math.sqrt(sum / frameSamples));
  }
  return levels;
}

/**
 * Cuts a recording down to a voiceprint reference: starts just before the
 * speech, lasts at most [maxSeconds]. Returns how much of it is speech.
 */
export function voiceprintClip(
  pcm: PcmWav,
  maxSeconds: number,
): { clip: PcmWav; speechSeconds: number } {
  const levels = frameLevels(pcm);
  const loud = Math.max(...levels, 0);
  // Speech = frames well above the quietest part, relative to the loudest.
  const sorted = [...levels].sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.1)] ?? 0;
  const threshold = Math.max(floor * 3, loud * 0.08, 0.004);
  const first = levels.findIndex((l) => l > threshold);
  const startFrame = Math.max(0, (first < 0 ? 0 : first) - 7);
  const maxFrames = Math.floor((maxSeconds * 1000) / FRAME_MS);
  const window = levels.slice(startFrame, startFrame + maxFrames);
  const speechSeconds = (window.filter((l) => l > threshold).length * FRAME_MS) / 1000;

  const bytesPerFrame =
    Math.floor((pcm.sampleRate * FRAME_MS) / 1000) * pcm.channels * 2;
  const data = pcm.data.subarray(
    startFrame * bytesPerFrame,
    (startFrame + window.length) * bytesPerFrame,
  );
  return { clip: { ...pcm, data }, speechSeconds };
}
