import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite'; /* <-- L'import de Tailwind est ici */

export default defineConfig({
  plugins: [
    react({ fastRefresh: false }),
    tailwindcss(), /* <-- L'activation de Tailwind est ici */
  ],
  server: {
    port: 5173,
    strictPort: false,
    hmr: { port: 5173 },
  },
  build: {
    outDir: 'assets',
    emptyOutDir: true,
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        entryFileNames: 'main.js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name && assetInfo.name.endsWith('.css')) {
            return 'style.css';
          }
          return '[name][extname]';
        },
      },
    },
  },
});