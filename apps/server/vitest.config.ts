import { defineConfig } from 'vitest/config';

// Tests wipe tables, so they get their own database. CI sets DATABASE_URL to
// realtime_collab_test; locally .env points at the dev DB, which vitest does
// not load, so default to the test DB here.
process.env.DATABASE_URL ??=
  'postgresql://postgres:postgres@localhost:5432/realtime_collab_test?schema=public';

const dbName = new URL(process.env.DATABASE_URL).pathname.slice(1);
if (!dbName.endsWith('_test')) {
  throw new Error(
    `Refusing to run tests against "${dbName}": tests delete data. Use a database whose name ends in _test.`
  );
}

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    globalSetup: ['src/__tests__/globalSetup.ts'],
    // Test files share one database and clean it up; running them in parallel races.
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules', 'dist', 'prisma'],
    },
  },
});
