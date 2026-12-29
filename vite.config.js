import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base so the same build works on GitHub Pages project sites
// (served from /sosc-challenge-2/) and at a domain root such as Vercel.
export default defineConfig({
  plugins: [react()],
  base: './'
});
