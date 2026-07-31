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
  Button,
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
function PaymentReceiptEmail({
  planNombre = '—',
  monto = '0.00',
  moneda = 'EUR',
  fechaPago = '—',
  facturaUrl = null,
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
            <Text style={heading}>¡Gracias por tu pago!</Text>
            <Text style={text}>
              Te enviamos el recibo de tu pago del plan{' '}
              <strong>{planNombre}</strong>.
            </Text>

            {/* ── Highlight box ── */}
            <Section style={highlightBox}>
              <Text style={highlightLabel}>Recibo de pago</Text>
              <Text style={highlightAmount}>
                {monto} {moneda}
              </Text>
              <Text style={highlightDate}>
                Pagado el {fechaPago}
              </Text>
            </Section>

            {facturaUrl ? (
              <>
                <Text style={text}>
                  Podés ver el detalle de tu factura en Stripe con el siguiente
                  botón.
                </Text>
                <Section style={{ textAlign: 'center', margin: '0 0 24px' }}>
                  <Button
                    href={facturaUrl}
                    style={{
                      backgroundColor: BRAND_COLOR,
                      color: '#ffffff',
                      padding: '12px 24px',
                      borderRadius: '10px',
                      fontWeight: '700',
                      fontSize: '15px',
                      textDecoration: 'none',
                      display: 'inline-block',
                    }}
                  >
                    Ver factura en Stripe
                  </Button>
                </Section>
              </>
            ) : (
              <Text style={text}>
                Recibo emitido para transferencia bancaria. Si tenés dudas
                contactanos.
              </Text>
            )}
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

export default PaymentReceiptEmail
