import express from 'express'
import { render } from '@react-email/render'
import VerificationEmail from './templates/VerificationEmail.jsx'
import ResetPasswordEmail from './templates/ResetPasswordEmail.jsx'
import StockAlertEmail from './templates/StockAlertEmail.jsx'
import PaymentReminderEmail from './templates/PaymentReminderEmail.jsx'
import PaymentReceiptEmail from './templates/PaymentReceiptEmail.jsx'

const TEMPLATES = {
  verification: VerificationEmail,
  'reset-password': ResetPasswordEmail,
  'stock-alert': StockAlertEmail,
  'payment-reminder': PaymentReminderEmail,
  'payment-receipt': PaymentReceiptEmail,
}

const app = express()
app.use(express.json({ limit: '100kb' }))

app.post('/:template', async (req, res) => {
  const Template = TEMPLATES[req.params.template]
  if (!Template) {
    return res.status(404).json({ error: 'Template not found' })
  }

  try {
    const props = req.body || {}
    const html = await render(Template(props))
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.send(html)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', templates: Object.keys(TEMPLATES) })
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`Email render service running on port ${PORT}`)
})
