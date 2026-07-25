import {
  Html,
  Head,
  Body,
  Container,
  Text,
  Link,
  Button,
  Hr,
  Img,
  Section,
  Font,
} from '@react-email/components'

/* ── Brand constants ─────────────────────────────────── */
const BRAND_COLOR = '#863bff'
const BRAND_LIGHT = '#f5f0ff'
const BUTTON_BG = '#2563eb'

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
  margin: '0 0 24px',
  textAlign: 'center',
}

const button = {
  backgroundColor: BUTTON_BG,
  borderRadius: '12px',
  padding: '14px 28px',
  color: '#ffffff',
  fontWeight: '700',
  fontSize: '15px',
  textDecoration: 'none',
  textAlign: 'center',
  display: 'block',
  margin: '0 auto 24px',
  width: 'fit-content',
}

const small = {
  fontSize: '13px',
  color: '#a1a1aa',
  textAlign: 'center',
  margin: '0 0 8px',
  lineHeight: '1.5',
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

const link = {
  color: BUTTON_BG,
  textDecoration: 'underline',
  wordBreak: 'break-all',
}

/* ── Component ──────────────────────────────────────── */
function ResetPasswordEmail({
  resetLink = '#',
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
            <Text style={heading}>Recupera tu contraseña</Text>
            <Text style={text}>
              Recibimos una solicitud para restablecer tu contraseña. Haz clic en
              el siguiente botón para crear una nueva:
            </Text>

            <Button href={resetLink} style={button}>
              Restablecer contraseña
            </Button>

            <Text style={small}>Este enlace expira en 30 minutos.</Text>

            <Text style={small}>
              Si el botón no funciona, copia y pega este enlace en tu navegador:
            </Text>
            <Link href={resetLink} style={{ ...link, ...small }}>
              {resetLink}
            </Link>
          </Section>

          {/* ── Footer ── */}
          <Hr style={divider} />
          <Section style={footer}>
            <Text style={footerBrand}>Kitchy</Text>
            <Text style={footerText}>
              App de gestión gastronómica &middot; © {YEAR}
            </Text>
            <Text style={{ ...footerText, marginTop: '4px' }}>
              Si no solicitaste este cambio, ignora este email. Tu contraseña
              actual sigue siendo válida.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export default ResetPasswordEmail
