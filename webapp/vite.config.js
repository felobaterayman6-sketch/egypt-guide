import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// النشر داخل مجلد react/ على GitHub Pages، ويمكن نقله للجذر بتغيير base فقط
export default defineConfig({
  base: process.env.SITE_BASE || '/egypt-guide/react/',
  plugins: [react()],
  build: { outDir: '../react', emptyOutDir: true, assetsDir: 'assets' }
});
