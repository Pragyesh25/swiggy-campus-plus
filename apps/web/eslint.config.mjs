import { FlatCompat } from '@eslint/eslintrc';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const compat = new FlatCompat({ baseDirectory: __dirname });

const config = [
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    files: ['components/**/*.{ts,tsx}', 'app/(student)/**/*.{ts,tsx}', 'app/(business)/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "Identifier[name='SWIGGY_MCP_URL']",
          message: 'SWIGGY_MCP_URL must only be accessed in server route handlers, never in client components.',
        },
        {
          selector: "Identifier[name='SWIGGY_MCP_TOKEN']",
          message: 'SWIGGY_MCP_TOKEN must only be accessed in server route handlers, never in client components.',
        },
      ],
    },
  },
];

export default config;
