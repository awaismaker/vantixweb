import { dirname } from 'path';
import { fileURLToPath } from 'url';
import { FlatCompat } from '@eslint/eslintrc';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({ baseDirectory: __dirname });

const eslintConfig = [
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    // src/generated holds the Prisma client, which is machine-written, large,
    // and regenerated on every schema change. Linting it produces noise nobody
    // can action and slows every run. agent/ is the standalone LiveKit voice
    // worker (its own package.json, tsconfig, node_modules) - not part of the
    // Next.js app, and its deps are never installed at the repo root.
    ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts', 'src/generated/**', 'agent/**'],
  },
];

export default eslintConfig;
