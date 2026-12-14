import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
export default defineConfig({
    plugins: [react(), tailwindcss()],
    build: {
        rollupOptions: {
            output: {
                manualChunks(id) {
                    if (id.includes('node_modules/firebase'))
                        return 'firebase';
                    if (id.includes('node_modules/xlsx'))
                        return 'xlsx';
                    if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-'))
                        return 'recharts';
                    if (id.includes('node_modules/@tanstack'))
                        return 'table';
                    if (id.includes('node_modules/@phosphor-icons'))
                        return 'icons';
                },
            },
        },
    },
});
