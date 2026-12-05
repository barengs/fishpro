import tailwindcss from '@tailwindcss/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  server: {
    headers: {
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    },
  },
  plugins: [
    tailwindcss(),
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router-dom')) {
              return 'vendor-react';
            }
            if (id.includes('framer-motion')) {
              return 'vendor-motion';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('three')) {
              return 'vendor-three';
            }
            if (id.includes('gsap')) {
              return 'vendor-gsap';
            }
            if (id.includes('zod')) {
              return 'vendor-zod';
            }
          }
          if (
            id.includes('/src/components/ui/') ||
            id.includes('/src/components/modals/DetailModal') ||
            id.includes('/src/components/modals/CrudModal') ||
            id.includes('/src/components/modals/ConfirmDeleteModal') ||
            id.includes('/src/hooks/') ||
            id.includes('/src/components/layout/NotificationBell')
          ) {
            return 'shared-ui';
          }
          if (id.includes('/src/components/dashboard/')) {
            return 'shared-dashboard';
          }
          if (
            id.includes('/src/utils/') ||
            id.includes('/src/services/') ||
            id.includes('/src/config/api')
          ) {
            return 'shared-core';
          }
        },
      },
    },
  },
})
