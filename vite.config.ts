import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
    base: './',
    plugins: [
        VitePWA({
            registerType: 'prompt',
            workbox: {
                globPatterns: ['**/*.{html,js,css,png,woff2,ico}'],
                navigateFallback: 'index.html',
            },
            manifest: {
                id: './',
                name: 'Kondi Gym Tracker',
                short_name: 'Kondi',
                description: 'Log gym sets, manage routines, and export your training data.',
                start_url: './',
                scope: './',
                display: 'standalone',
                theme_color: '#f5f4f1',
                background_color: '#f5f4f1',
                icons: [
                    { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
                    { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
                    { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
                ],
            },
        }),
    ],
});
