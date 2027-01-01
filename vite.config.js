import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages publie ce projet sous /test_map1/.
export default defineConfig({
  plugins: [react()],
  base: '/test_map1/',
});
