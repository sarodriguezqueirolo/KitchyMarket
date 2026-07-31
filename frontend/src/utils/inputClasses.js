/**
 * Clases de Tailwind compartidas para inputs de formularios.
 * Usada por LoginForm, RegisterForm y RecoverForm.
 * Marca el borde en rojo si hasError es true.
 */
export const inputClasses = (hasError) =>
  `w-full px-5 py-4 rounded-2xl border-2 outline-none transition-all bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 ${
    hasError
      ? 'border-red-200 focus:border-red-500'
      : 'border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-gray-700'
  }`
