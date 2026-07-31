import { AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import LoginForm from '../components/LoginForm'
import RegisterForm from '../components/RegisterForm'
import RecoverForm from '../components/RecoverForm'

export default function Login() {
  const [modo, setModo] = useState('login') // 'login' | 'registro' | 'recuperar'

  const resetToLogin = () => setModo('login')

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <AnimatePresence mode="wait">
        {modo === 'login' && (
          <LoginForm
            onSwitchToRegister={() => setModo('registro')}
            onSwitchToRecover={() => setModo('recuperar')}
          />
        )}

        {modo === 'registro' && (
          <RegisterForm onBack={resetToLogin} />
        )}

        {modo === 'recuperar' && (
          <RecoverForm onBack={resetToLogin} />
        )}
      </AnimatePresence>
    </div>
  )
}
