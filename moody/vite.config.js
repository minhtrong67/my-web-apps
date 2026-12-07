import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  build: {
    // Tách thư viện lớn thành chunk riêng để cache lâu dài và tải song song.
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id)) return 'react'
          if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) return 'firebase'
          if (/node_modules\/(recharts|d3-|victory-vendor|recharts-scale)/.test(id)) return 'charts'
          if (id.includes('@material/material-color-utilities')) return 'color'
        }
      }
    },
    chunkSizeWarningLimit: 600
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'favicon.svg', 'favicon-32.png', 'apple-touch-icon.png', 'icons/*.png'],
      manifest: {
        id: '/',
        name: 'Moody — Nhật ký tâm trạng',
        short_name: 'Moody',
        description: 'Theo dõi tâm trạng mỗi ngày, xem xu hướng và lưu ảnh thống kê',
        lang: 'vi',
        dir: 'ltr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        // Màu thương hiệu (primary teal): splash screen liền mạch với nền icon; thanh trạng thái sẽ đổi theo giao diện khi app mở (<meta name="theme-color">).
        theme_color: '#006a60',
        background_color: '#006a60',
        categories: ['health', 'lifestyle', 'productivity'],
        icons: [
          { src: '/icons/icon-48.png', sizes: '48x48', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-96.png', sizes: '96x96', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-144.png', sizes: '144x144', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: '/icons/icon-monochrome-512.png', sizes: '512x512', type: 'image/png', purpose: 'monochrome' }
        ],
        screenshots: [
          { src: '/landing/desktop-stats-light.webp', sizes: '1440x900', type: 'image/webp', form_factor: 'wide', label: 'Statistics' },
          { src: '/landing/mobile-dashboard-light.webp', sizes: '780x1688', type: 'image/webp', form_factor: 'narrow', label: 'Today' }
        ]
      }
    })
  ]
})
