import cloudflare from '@cloudflare/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  // The preset's ignores, plus Angular's build cache.
  ignorePatterns: [...cloudflare.ignorePatterns, '.angular/**'],
  overrides: [
    {
      // Angular's HttpTestingController types a request body as `any`, so tests
      // cast it (`req.request.body as FormData`) to read the uploaded fields.
      files: ['**/*.spec.ts'],
      rules: { 'typescript/no-unsafe-type-assertion': 'off' },
    },
  ],
  rules: {
    // Kept off on purpose: the Angular docs and this codebase write arrays as `Review[]`,
    // and switching to `Array<Review>` changes style only, not behaviour.
    'typescript/array-type': 'off',
  },
});
