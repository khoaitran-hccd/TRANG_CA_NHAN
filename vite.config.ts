import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const url = env.VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const key = env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';

  fs.writeFileSync(
    path.resolve(__dirname, 'src/worker-env.generated.ts'),
    `export const BUILD_SUPABASE_URL = ${JSON.stringify(url)};\nexport const BUILD_SUPABASE_ANON_KEY = ${JSON.stringify(key)};\n`
  );

  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: true,
    },
  };
});
