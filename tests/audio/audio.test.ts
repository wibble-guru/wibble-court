import { describe, expect, it, vi } from 'vitest';
import { createAudioController } from '@/features/audio/audio';

describe('audio controller', () => {
  it('starts music after interaction and pauses when leaving the game', () => {
    const player = {
      loop: false,
      volume: 1,
      play: vi.fn().mockResolvedValue(undefined),
      pause: vi.fn(),
    };
    const audio = createAudioController(() => player);
    audio.start();
    expect(player.play).toHaveBeenCalledTimes(1);
    expect(player.loop).toBe(true);
    audio.stop();
    expect(player.pause).toHaveBeenCalledTimes(1);
  });
  it('does not throw when playback is blocked', async () => {
    const player = {
      loop: false,
      volume: 1,
      play: vi.fn().mockRejectedValue(new Error('blocked')),
      pause: vi.fn(),
    };
    const audio = createAudioController(() => player);
    expect(() => audio.start()).not.toThrow();
    await Promise.resolve();
  });
});

describe('gavel cues', () => {
  it('uses the opening and sentencing lines only', async () => {
    const { isGavelCue } = await import('@/features/audio/audio');
    expect(isGavelCue('P00', 2)).toBe(true);
    expect(isGavelCue('P00', 1)).toBe(false);
    expect(isGavelCue('P00', 0)).toBe(false);
    expect(isGavelCue('GUILTY-A', 0)).toBe(true);
    expect(isGavelCue('NOTGUILTY-C', 0)).toBe(true);
    expect(isGavelCue('J110', 0)).toBe(false);
    expect(isGavelCue('GUILTY-A', 1)).toBe(false);
  });
});
