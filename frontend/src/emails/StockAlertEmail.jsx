import {
  Html,
  Head,
  Body,
  Container,
  Text,
  Section,
  Hr,
  Img,
  Font,
} from '@react-email/components'

/* ── Brand constants ─────────────────────────────────── */
const ACCENT_BLUE = '#2563eb'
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
  maxWidth: '560px',
  margin: '0 auto',
  boxShadow: '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
  overflow: 'hidden',
}

/* ── Header ────────────────────────────────────────── */
const headerBg = {
  backgroundColor: BRAND_LIGHT,
  padding: '32px 32px 24px',
  textAlign: 'center',
}

const logo = {
  width: '130px',
  height: 'auto',
}

/* ── Content ────────────────────────────────────────── */
const contentSection = {
  padding: '28px 32px 20px',
}

const headingWrapper = {
  borderLeft: `4px solid ${ACCENT_BLUE}`,
  paddingLeft: '16px',
  marginBottom: '16px',
}

const heading = {
  fontSize: '20px',
  fontWeight: '700',
  color: '#18181b',
  margin: '0',
  lineHeight: '1.4',
}

const paragraph = {
  fontSize: '15px',
  lineHeight: '1.6',
  color: '#52525b',
  margin: '0 0 20px',
}

const productItem = {
  backgroundColor: '#fafafa',
  borderRadius: '10px',
  padding: '14px 18px',
  marginBottom: '10px',
  border: '1px solid #f1f1f4',
}

const productName = {
  fontSize: '15px',
  fontWeight: '600',
  color: '#18181b',
  margin: '0 0 4px',
}

const productDetail = {
  fontSize: '13px',
  color: '#71717a',
  margin: '0',
}

/* ── Footer ────────────────────────────────────────── */
const divider = {
  border: 'none',
  borderTop: '1px solid #e4e4e7',
  margin: '0 32px',
}

const footer = {
  padding: '20px 32px 28px',
  textAlign: 'center',
}

const footerText = {
  fontSize: '12px',
  color: '#a1a1aa',
  margin: '0 0 4px',
}

const footerBrand = {
  fontSize: '13px',
  fontWeight: '600',
  color: BRAND_COLOR,
  margin: '0',
}

/* ── Component ──────────────────────────────────────── */
function StockAlertEmail({
  products = [],
  tipo = 'stock',
  logoUrl = LOGO_URL_DEFAULT,
}) {
  const cantidad = products.length
  const esRendimientos = tipo === 'rendimientos'
  const plural = cantidad !== 1 ? 's' : ''
  const titulo = esRendimientos
    ? `Stock trabajado bajo en ${cantidad} producto${plural}`
    : `Stock bajo en ${cantidad} producto${plural}`
  const colorTitulo = esRendimientos ? '#d97706' : '#dc2626'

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

          {/* ── Alert body ── */}
          <Section style={contentSection}>
            <Section style={headingWrapper}>
              <Text style={{ ...heading, color: colorTitulo }}>{titulo}</Text>
            </Section>
            <Text style={paragraph}>
              Los siguientes productos tienen stock por debajo del nivel de
              reposición:
            </Text>

            {products.map((p, i) => (
              <Section key={`${p.nombre}-${i}`} style={productItem}>
                <Text style={productName}>{p.nombre}</Text>
                <Text style={productDetail}>
                  Actual: {p.actual} {p.unidad} — Mínimo: {p.minimo} {p.unidad}
                </Text>
              </Section>
            ))}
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

export default StockAlertEmail
