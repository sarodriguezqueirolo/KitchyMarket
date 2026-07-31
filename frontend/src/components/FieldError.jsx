/**
 * Muestra errores de validación de React Hook Form
 * debajo de cada campo del formulario.
 */
function FieldError({ message }) {
  if (!message) return null
  return (
    <p role="alert" className="text-xs text-red-500 font-medium mt-1 flex items-center gap-1">
      <span>⚠</span> {message}
    </p>
  )
}

export default FieldError
