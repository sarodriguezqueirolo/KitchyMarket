import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { render } from '@react-email/render'
import VerificationEmail from './src/emails/VerificationEmail'
import ResetPasswordEmail from './src/emails/ResetPasswordEmail'
import StockAlertEmail from './src/emails/StockAlertEmail'
import PaymentReminderEmail from './src/emails/PaymentReminderEmail'
import PaymentReceiptEmail from './src/emails/PaymentReceiptEmail'

const TEMPLATES = {
  verification: VerificationEmail,
  'reset-password': ResetPasswordEmail,
  'stock-alert': StockAlertEmail,
  'payment-reminder': PaymentReminderEmail,
  'payment-receipt': PaymentReceiptEmail,
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'email-render',
      configureServer(server) {
        server.middlewares.use('/render-email', async (req, res) => {
          if (req.method !== 'POST') {
            res.statusCode = 405
            res.end(JSON.stringify({ error: 'Method not allowed' }))
            return
          }

          const templateName = req.url?.replace(/^\//, '') || ''
          const Template = TEMPLATES[templateName]
          if (!Template) {
            res.statusCode = 404
            res.end(JSON.stringify({ error: 'Template not found' }))
            return
          }

          try {
            const buffer = await new Promise((resolve, reject) => {
              const parts = []
              req.on('data', (chunk) => {
                if (chunk instanceof Promise) {
                  chunk.then(c => parts.push(Buffer.isBuffer(c) ? c : Buffer.from(c)))
                } else {
                  parts.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
                }
              })
              req.on('end', () => resolve(Buffer.concat(parts)))
              req.on('error', reject)
            })
            const props = buffer.length ? JSON.parse(buffer.toString('utf-8')) : {}
            const html = await render(Template(props))
            res.setHeader('Content-Type', 'text/html; charset=utf-8')
            res.end(html)
          } catch (err) {
            res.statusCode = 400
            res.end(JSON.stringify({ error: err.message }))
          }
        })
      }
    }
  ],
  server: {
    host: true,
    port: 5173,
    allowedHosts: ['frontend'],
    proxy: {
      '/api': {
        target: 'http://app:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  }
})
