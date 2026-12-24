import { defineConfig } from '@rsbuild/core'
import { pluginReact } from '@rsbuild/plugin-react'

export default defineConfig({
  html: {
    favicon: './public/favicon.svg',

    meta: {
      author: 'Bronson Avila',
      description: 'Turn a photo of a handwritten list into a checklist.',
      keywords: 'ai, checklist, gemini, image recognition, list, todo, vision',
      'og:description': { content: 'Turn a photo of a handwritten list into a checklist.', property: 'og:description' },
      'og:image': { content: 'https://gptodo.app/preview.png', property: 'og:image' },
      'og:title': { content: 'GPToDo', property: 'og:title' },
      'twitter:card': 'summary_large_image',
      viewport: 'width=device-width, initial-scale=1, viewport-fit=cover'
    },

    tags: [
      { tag: 'link', attrs: { href: '/icon.png', rel: 'apple-touch-icon' } },
      { tag: 'link', attrs: { href: '/manifest.webmanifest', rel: 'manifest' } },
      {
        tag: 'script',
        attrs: {
          async: true,
          src: `https://www.googletagmanager.com/gtag/js?id=${process.env.PUBLIC_GOOGLE_ANALYTICS_ID}`
        }
      },
      {
        tag: 'script',
        children: `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${process.env.PUBLIC_GOOGLE_ANALYTICS_ID}');
        `
      }
    ],

    title: 'GPToDo'
  },

  plugins: [pluginReact()],

  server: {
    // Compression would hold back the answer until it is complete
    compress: false,

    proxy: {
      '/functions': {
        changeOrigin: true,
        headers: { origin: 'http://localhost:3000' },
        target: `https://${process.env.PUBLIC_SUPABASE_PROJECT_ID}.supabase.co`
      }
    }
  }
})
