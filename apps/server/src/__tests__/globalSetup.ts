import { execSync } from 'node:child_process';

// Create the test database if needed and sync it to the Prisma schema.
export default function setup() {
  execSync('npx prisma db push --skip-generate', { stdio: 'inherit', env: process.env });
}
