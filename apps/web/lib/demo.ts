/**
 * Read-only demo mode (DEMO_MODE=true at build time, see next.config.mjs).
 *
 * The API refuses every write and model call in demo mode; the web app hides or
 * disables the controls that would make them, so visitors never see the 403.
 */
export const DEMO_MODE = process.env.DEMO_MODE === 'true';

export const REPO_URL = 'https://github.com/Azhar-khann/notetube';

/** The landing page's main button, to /dashboard: the demo on the demo build, your own data on a self-hosted copy. */
export const PRIMARY_CTA_LABEL = DEMO_MODE ? 'Try the demo' : 'Open Notetube';

/** The model every step of the demo content was generated with (apps/api/demo). */
export const DEMO_MODEL = 'gpt-6.1-terra';

export const DEMO_TOOLTIPS = {
  readOnly: 'Read-only demo: changes are off',
  addVideo: 'Run Notetube yourself to add your own videos',
  ai: 'AI features are off in the read-only demo',
  chat: 'Chat is off in the read-only demo',
  subtopicDetails: 'AI explanations are off in the demo',
  notesNotSaved: 'Not saved in the demo',
} as const;
