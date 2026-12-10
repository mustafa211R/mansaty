import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

// يُبنى هذا المشروع إلى المجلد /lab/ في جذر المنصة ليُخدَّم من الرابط نفسه.
const root = import.meta.dirname;

export default defineConfig({
  root,
  base: '/lab/',
  plugins: [react(), tailwindcss()],
  resolve: {alias: {'@': root}},
  build: {
    outDir: path.resolve(root, '../../lab'),
    emptyOutDir: true,
    chunkSizeWarningLimit: 2500,
  },
});
