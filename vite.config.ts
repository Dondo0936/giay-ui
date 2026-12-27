import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const page = (path: string) => resolve(import.meta.dirname, path);
const rawBase = process.env.VITE_BASE?.trim();
const base = rawBase ? `/${rawBase.replace(/^\/+|\/+$/g, '')}/`.replace(/^\/\/$/, '/') : '/';

export default defineConfig({
  base,
  plugins: [react()],
  input: {
    'bang-gia': page('index.html'),
    'dung-phim': page('dung-phim/index.html'),
    'tro-ly': page('tro-ly/index.html'),
    'viet-ma': page('viet-ma/index.html'),
    'hang-hoa': page('hang-hoa/index.html'),
  },
});
