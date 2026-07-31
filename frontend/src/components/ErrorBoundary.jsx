import { Component } from 'react'

/**
 * Error Boundary por sección. Si un componente dentro de esta sección lanza
 * una excepción no capturada, solo se cae esta sección — el resto de la app
 * sigue funcionando.
 *
 * Uso: <ErrorBoundary name="Dashboard"><Dashboard /></ErrorBoundary>
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error(`[ErrorBoundary:${this.props.name}]`, error, errorInfo)
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.handleReset)
      }

      return (
        <div
          role="alert"
          className="p-8 bg-red-50 dark:bg-red-900/20 rounded-3xl border border-red-200 dark:border-red-700/50 text-center"
        >
          <h2 className="text-xl font-black text-red-800 dark:text-red-300 mb-2">
            Algo salió mal
          </h2>
          <p className="text-red-600 dark:text-red-400 text-sm mb-4">
            La sección{' '}
            <span className="font-bold">{this.props.name || 'desconocida'}</span>{' '}
            encontró un error inesperado.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={this.handleReset}
              className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-2xl text-sm transition-all"
            >
              Reintentar
            </button>
            <a
              href="/"
              className="px-5 py-2 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-bold rounded-2xl text-sm border border-gray-200 dark:border-gray-600 transition-all hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Ir al inicio
            </a>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
