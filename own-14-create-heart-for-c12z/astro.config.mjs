// @ts-check
import { defineConfig, envField } from 'astro/config';

import vercel from '@astrojs/vercel';

// https://astro.build/config
export default defineConfig( {
  adapter: vercel(),
  env: {
    schema: {
      DATABASE_URL: envField.string( { context: 'server', access: 'secret' } ),
    }
  }
} );