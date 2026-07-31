/**
 * Constantes de marca compartidas entre todos los templates de email.
 * Cada template define sus propios estilos (varían ligeramente entre sí).
 *
 * NOSONAR: el uso de valores fijos de color/marca es intencional — son
 * constantes de diseño, no configurables por el usuario.
 */

export const BRAND_COLOR = '#863bff'
export const BRAND_LIGHT = '#f5f0ff'
export const BUTTON_BG = '#2563eb'
export const LOGO_URL_DEFAULT = 'http://localhost:5173/logo_light.svg'
export const YEAR = new Date().getFullYear()
