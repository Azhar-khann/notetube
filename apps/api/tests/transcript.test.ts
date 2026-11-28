import { describe, expect, it } from 'vitest';
import { normalizeTranscriptSegments } from '../routes/videos/services/fetchDetails';

describe('normalizeTranscriptSegments', () => {
  it('keeps srv3 millisecond values', () => {
    expect(normalizeTranscriptSegments([{ text: 'hi', offset: 1200, duration: 800 }]))
      .toEqual([{ text: 'hi', startMs: 1200, endMs: 2000 }]);
  });

  it('converts classic second values and decodes entities', () => {
    expect(normalizeTranscriptSegments([{ text: 'it&#39;s &amp; that', offset: 1.5, duration: 2.25 }]))
      .toEqual([{ text: "it's & that", startMs: 1500, endMs: 3750 }]);
  });

  it('drops empty segments', () => {
    expect(normalizeTranscriptSegments([{ text: '  ', offset: 0, duration: 1000 }])).toEqual([]);
  });
});
