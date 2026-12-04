import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// base: مسار النشر (جذر الموقع أو مجلد react/)، outDir/assetsDir: للسماح ببناء نسخة الجذر دون المساس بالمعاينة
export default defineConfig({
  base: process.env.SITE_BASE || '/egypt-guide/react/',
  plugins: [react()],
  build: {
    outDir: process.env.SITE_OUT || '../react',
    emptyOutDir: true,
    assetsDir: process.env.SITE_ASSETS || 'assets'
  }
});
