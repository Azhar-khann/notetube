<!-- Written by hand; report.ts copies it into RESULTS.md. The "before" numbers come from the run before the fix, so a new run can't regenerate them. -->
## Bug found by the evals

Videos longer than 2 hours are broken down in 2-hour parts, one model call per part. The prompt told every part that its chapters had to cover the whole video, from 0 s to the video's end, though each part only sees its own transcript. Both models followed that instruction on both long videos in the set. The first part ended with a placeholder chapter for the rest of the video ("Unprovided Remaining Video", "Content Not Available for Analysis"). The second part then made up chapters for the first two hours. The coverage check caught the overlaps, and the judge gave all four breakdowns 2/5 for faithfulness.

The fix is in `generateVideoBreakdown.ts`:

- Each part is told its own time range and must cover exactly that range.
- No part before the last may describe the rest of the video as missing.
- After generation, a deterministic repair drops chapters outside the part, clips the rest to it and closes gaps.
- A reply with no chapter inside the part gets the usual corrective retry.

Single-part videos keep the same prompt, so videos 1-13 replayed from the cache unchanged.

| Video | Model | Chapter overlap | Chapters with no transcript | Faithfulness | Coverage | Sampled chapters match (mean of 3) |
|---|---|---|---|---|---|---|
| 14. Deep Dive into LLMs like ChatGPT | gpt-6-luna | 12,684 s → 0 s | 7 → 0 | 2 → 4 | 3 → 5 | 1.7 → 4.7 |
| 14. Deep Dive into LLMs like ChatGPT | gpt-6.1-terra | 12,684 s → 0 s | 1 → 0 | 2 → 4 | 4 → 5 | 2.5 → 5.0 |
| 15. SQL Tutorial, Full Database Course | gpt-6-luna | 31,278 s → 0 s | 17 → 0 | 2 → 4 | 3 → 5 | 2.5 → 5.0 |
| 15. SQL Tutorial, Full Database Course | gpt-6.1-terra | 31,278 s → 0 s | 2 → 0 | 2 → 4 | 3 → 5 | 4.5 → 4.7 |

The prompt change alone fixed it. In the run after the fix, the repair didn't need to move any chapter, no reply needed the corrective retry, and the breakdown cost the same within $0.003 per video. Each number is from one run before and one run after.

## Chat answer spans corrected by hand

The judge wrote an answer span for each chat question: the part of the video that answers it. The routing check and the chat judge's evidence both use it. All 45 spans were read against the transcripts, and 5 were wrong. 3 pointed at the wrong part of the video, 1 stopped before the worked result, and 1 started a minute early. All 5 were corrected by hand and the chat answers re-judged. Routing went from 41 to 44 of 45 for gpt-6-luna and from 38 to 41 of 45 for gpt-6.1-terra. In all three wrong-place cases, both models had picked the topic that holds the answer.

## Latency tails

The longest waits in the step tables, gpt-6.1-terra's mind map (p95 5.4 min) and readings (p95 5.3 min), are calls that stalled for about 5 minutes before the SDK retried them. On retry they succeeded in 6-22 s. They ran in the full run, before `lib/llm.ts` set a 2-minute request timeout, and account for 3 of the 4 retried calls in these results. The fourth stalled in the run after the fix: gpt-6.1-terra's mind map on video 14. The new timeout cut it off at 2 minutes, and the retry succeeded in 30 s.
