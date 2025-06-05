import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const moduleExclude = (match) => ({
  name: `exclude-${match}`,
  resolveId(id) {
    if (id.includes(match)) return id;
  },
  load(id) {
    if (id.includes(match)) return `export default {}`;
  },
});

export default defineConfig({
  plugins: [react(), moduleExclude('text-encoding')],
  build: {
    outDir: 'dist',
    optimizeDeps: {},
    include: [
      'gun',
      'gun/gun',
      'gun/sea',
      'gun/sea.js',
      'gun/lib/radix',
      'gun/lib/radisk',
      'gun/lib/store',
      'gun/lib/rindexed',
      'gun/axe',
    ],
  },
});
