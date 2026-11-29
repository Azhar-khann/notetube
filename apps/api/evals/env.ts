/**
 * Environment for an eval run. Imported first by run.ts, before anything that
 * reads process.env at load time.
 */
import 'dotenv/config';

export const JUDGE_MODEL = process.env.EVAL_JUDGE_MODEL || 'gpt-6.2-sol';
export const JUDGE_EFFORT = process.env.EVAL_JUDGE_REASONING_EFFORT || 'medium';

// Keep eval traces out of the development project in LangSmith.
process.env.LANGSMITH_PROJECT = 'notetube-evals';
if (process.env.LANGCHAIN_PROJECT) process.env.LANGCHAIN_PROJECT = 'notetube-evals';

// The models under test are set with LLM_MODEL per run, so per-task overrides
// in .env would silently mix models. Drop them for the eval.
export const droppedOverrides = Object.keys(process.env).filter(
  (k) => /^LLM_(MODEL|REASONING_EFFORT)_/.test(k) && !/^LLM_(MODEL|REASONING_EFFORT)_EVAL_/.test(k)
);
for (const k of droppedOverrides) delete process.env[k];

// The eval's own tasks (lib/llm.ts: evalQuestions, evalJudge) always use the judge.
for (const task of ['EVAL_QUESTIONS', 'EVAL_JUDGE']) {
  process.env[`LLM_MODEL_${task}`] = JUDGE_MODEL;
  process.env[`LLM_REASONING_EFFORT_${task}`] = JUDGE_EFFORT;
}
