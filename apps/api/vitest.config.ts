import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    env: {
      // Unit tests never touch the network or a database.
      DATABASE_URL: 'postgres://test:test@localhost:5432/test',
      OPENAI_API_KEY: 'sk-test',
    },
  },
});
