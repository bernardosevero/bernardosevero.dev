import { defineConfig, fontProviders } from 'astro/config';
import { loadEnv } from 'vite';
import { cvAsset } from './src/config/cv';
import { validateCvAsset } from './src/utils/validate-cv';

const env = loadEnv(process.env.NODE_ENV || 'development', process.cwd(), [
  'SITE_URL',
  'BASE_PATH',
]);

export default defineConfig({
  site: env.SITE_URL || 'https://bernardosevero.dev',
  base: env.BASE_PATH || '/',
  output: 'static',
  integrations: [
    {
      name: 'validate-cv-asset',
      hooks: {
        'astro:config:done': ({ config }) => validateCvAsset(cvAsset, config.publicDir),
      },
    },
  ],
  devToolbar: { enabled: false },
  // Fonts never swap in after the first paint (display: optional), so text cannot move when
  // one arrives late; BaseLayout preloads the faces used above the fold so they rarely do.
  // Astro also sizes each fallback to its font, for the visits that keep the fallback.
  fonts: [
    {
      // Tiny5 keeps C, B, G, and 5 distinct in capitals at label sizes, where Pixelify Sans
      // closed C into O and B into G.
      name: 'Tiny5',
      cssVariable: '--font-tiny5',
      provider: fontProviders.local(),
      display: 'optional',
      fallbacks: ['Courier New', 'monospace'],
      options: {
        variants: [
          {
            src: ['@fontsource/tiny5/files/tiny5-latin-700-normal.woff2'],
            weight: 700,
            style: 'normal',
          },
        ],
      },
    },
    {
      name: 'VT323',
      cssVariable: '--font-vt323',
      provider: fontProviders.local(),
      display: 'optional',
      fallbacks: ['Courier New', 'monospace'],
      options: {
        variants: [
          {
            src: ['@fontsource/vt323/files/vt323-latin-400-normal.woff2'],
            weight: 400,
            style: 'normal',
          },
        ],
      },
    },
    {
      name: 'Alegreya',
      cssVariable: '--font-alegreya',
      provider: fontProviders.local(),
      display: 'optional',
      fallbacks: ['Georgia', 'serif'],
      options: {
        variants: [
          {
            src: ['@fontsource/alegreya/files/alegreya-latin-400-normal.woff2'],
            weight: 400,
            style: 'normal',
          },
          {
            src: ['@fontsource/alegreya/files/alegreya-latin-400-italic.woff2'],
            weight: 400,
            style: 'italic',
          },
          {
            src: ['@fontsource/alegreya/files/alegreya-latin-700-normal.woff2'],
            weight: 700,
            style: 'normal',
          },
        ],
      },
    },
  ],
});
