import { describe, expect, it } from 'vitest';
import { encodeWav, toBase64 } from '../src/record/wav.js';

describe('wav encoder', () => {
  const wav = encodeWav(new Float32Array([0, 1, -1, 2]), new Float32Array([0.5, -0.5, 0, 0]), 44100);
  const dv = new DataView(wav.buffer);

  it('writes a valid 16-bit stereo header', () => {
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe('RIFF');
    expect(String.fromCharCode(...wav.slice(8, 16))).toBe('WAVEfmt ');
    expect(dv.getUint16(22, true)).toBe(2);
    expect(dv.getUint32(24, true)).toBe(44100);
    expect(dv.getUint32(40, true)).toBe(4 * 4);
    expect(wav.length).toBe(44 + 16);
  });

  it('interleaves L/R and clips to full scale', () => {
    expect(dv.getInt16(44, true)).toBe(0);
    expect(dv.getInt16(46, true)).toBe(Math.floor(0.5 * 0x7fff));
    expect(dv.getInt16(48, true)).toBe(0x7fff); // 1 → max
    expect(dv.getInt16(52, true)).toBe(-0x8000); // -1 → min
    expect(dv.getInt16(56, true)).toBe(0x7fff); // 2 clipped
  });

  it('base64 round-trips', () => {
    expect([...Buffer.from(toBase64(wav), 'base64')]).toEqual([...wav]);
  });
});
