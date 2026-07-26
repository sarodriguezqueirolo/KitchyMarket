import {
  Html,
  Head,
  Body,
  Container,
  Text,
  Hr,
  Img,
  Section,
  Font,
} from '@react-email/components'

/* ── Brand constants ─────────────────────────────────── */
const BRAND_COLOR = '#863bff'
const BRAND_LIGHT = '#f5f0ff'

const LOGO_URL_DEFAULT = 'http://localhost:5173/logo_light.svg'
const YEAR = new Date().getFullYear()

/* ── Styles ──────────────────────────────────────────── */
const main = {
  fontFamily: 'Roboto, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif',
  backgroundColor: '#f4f4f5',
  padding: '32px 16px',
}

const container = {
  backgroundColor: '#ffffff',
  borderRadius: '16px',
  padding: '0',
  maxWidth: '520px',
  margin: '0 auto',
  boxShadow: '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
  overflow: 'hidden',
}

const headerBg = {
  backgroundColor: BRAND_LIGHT,
  padding: '32px 32px 24px',
  textAlign: 'center',
}

const logo = {
  width: '130px',
  height: 'auto',
}

const contentSection = {
  padding: '32px',
}

const heading = {
  fontSize: '22px',
  fontWeight: '700',
  color: '#18181b',
  margin: '0 0 12px',
  textAlign: 'center',
  lineHeight: '1.4',
}

const text = {
  fontSize: '15px',
  lineHeight: '1.6',
  color: '#52525b',
  margin: '0 0 16px',
  textAlign: 'center',
}

const highlightBox = {
  backgroundColor: '#fffbeb',
  border: '1px solid #fde68a',
  borderRadius: '12px',
  padding: '16px 24px',
  margin: '0 0 24px',
  textAlign: 'center',
}

const highlightLabel = {
  fontSize: '12px',
  color: '#92400e',
  textTransform: 'uppercase',
  fontWeight: '700',
  letterSpacing: '0.5px',
  margin: '0 0 4px',
}

const highlightAmount = {
  fontSize: '28px',
  fontWeight: '800',
  color: '#b45309',
  margin: '0 0 4px',
}

const highlightDate = {
  fontSize: '14px',
  color: '#92400e',
  margin: '0',
}

const divider = {
  border: 'none',
  borderTop: '1px solid #e4e4e7',
  margin: '0 32px',
}

const footer = {
  padding: '20px 32px 28px',
  textAlign: 'center',
}

const footerBrand = {
  fontSize: '13px',
  fontWeight: '600',
  color: BRAND_COLOR,
  margin: '0 0 4px',
}

const footerText = {
  fontSize: '12px',
  color: '#a1a1aa',
  margin: '0',
}

/* ── Component ──────────────────────────────────────── */
function PaymentReminderEmail({
  planNombre = '—',
  monto = '0.00',
  moneda = 'EUR',
  diasRestantes = '5',
  fechaVencimiento = '—',
  logoUrl = LOGO_URL_DEFAULT,
}) {
  return (
    <Html>
      <Head>
        <Font
          fontFamily="Roboto"
          fallbackFontFamily="sans-serif"
          webFont={{
            url: 'https://fonts.gstatic.com/s/roboto/v27/KFOmCnqEu92Fr1Mu4mxKKTU1Kg.woff2',
            format: 'woff2',
          }}
          fontWeight={400}
          fontStyle="normal"
        />
        <Font
          fontFamily="Roboto"
          fallbackFontFamily="sans-serif"
          webFont={{
            url: 'https://fonts.gstatic.com/s/roboto/v27/KFOlCnqEu92Fr1MmEU9fBBc4AMP6lQ.woff2',
            format: 'woff2',
          }}
          fontWeight={700}
          fontStyle="normal"
        />
      </Head>
      <Body style={main}>
        <Container style={container}>
          {/* ── Logo header ── */}
          <Section style={headerBg}>
            <Img
              src={logoUrl}
              alt="Kitchy — Inventario Gastronómico"
              width="130"
              style={logo}
            />
          </Section>

          {/* ── Content ── */}
          <Section style={contentSection}>
            <Text style={heading}>
              Tu suscripción vence en {diasRestantes} días
            </Text>
            <Text style={text}>
              Hola, te recordamos que tu suscripción al plan{' '}
              <strong>{planNombre}</strong> está próxima a vencer. Realiza el
              pago para seguir usando Kitchy sin interrupciones.
            </Text>

            {/* ── Highlight box ── */}
            <Section style={highlightBox}>
              <Text style={highlightLabel}>Importe pendiente</Text>
              <Text style={highlightAmount}>
                {monto} {moneda}
              </Text>
              <Text style={highlightDate}>
                Vence el {fechaVencimiento}
              </Text>
            </Section>

            <Text style={text}>
              Transfiere el importe a los datos bancarios que aparecen en tu
              panel de Kitchy, en la sección{' '}
              <strong>Suscripción &gt; Transferencia bancaria</strong>.
            </Text>

            <Text style={{ ...text, marginBottom: 0 }}>
              Si ya realizaste el pago, ignora este mensaje.
            </Text>
          </Section>

          {/* ── Footer ── */}
          <Hr style={divider} />
          <Section style={footer}>
            <Text style={footerBrand}>Kitchy</Text>
            <Text style={footerText}>
              App de gestión gastronómica &middot; © {YEAR}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export default PaymentReminderEmail
