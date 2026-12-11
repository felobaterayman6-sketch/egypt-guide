import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// base: مسار النشر (افتراضيًا جذر الدومين على Vercel)، outDir/assetsDir: مجلد ناتج البناء
// SITE_BASE و SITE_OUT و SITE_ASSETS تسمح ببناء نسخة بمسار فرعي لو احتجناها
export default defineConfig({
  base: process.env.SITE_BASE || '/',
  plugins: [react()],
  build: {
    outDir: process.env.SITE_OUT || '../dist',
    emptyOutDir: true,
    assetsDir: process.env.SITE_ASSETS || 'assets'
  }
});
