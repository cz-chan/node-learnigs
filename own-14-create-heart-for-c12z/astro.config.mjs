// @ts-check
import { defineConfig, envField } from 'astro/config';

import vercel from '@astrojs/vercel';
import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig( {
  adapter: vercel(),
  // islas React (como c12z): componentes .tsx que se hidratan en el navegador con client:*
  integrations: [ react() ],
  // solo dev/preview local (Vercel lo ignora): IPv4 para que Bruno encuentre el servidor en localhost
  server: { host: '127.0.0.1' },
  env: {
    schema: {
      DATABASE_URL: envField.string( { context: 'server', access: 'secret' } ),
    }
  }
} );