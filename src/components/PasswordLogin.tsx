import { useState, type FormEvent } from 'react'
import { useAuth } from '../auth'

export default function PasswordLogin() {
  const { signInWithPassword, signUpWithPassword } = useAuth()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      if (mode === 'register') await signUpWithPassword(email.trim(), password)
      else await signInWithPassword(email.trim(), password)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na operação')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="lp-login-password" onSubmit={submit}>
      <div className="lp-login-switch">
        <button type="button" className={mode === 'login' ? 'is-active' : ''} onClick={() => { setMode('login'); setError('') }}>Entrar com senha</button>
        <button type="button" className={mode === 'register' ? 'is-active' : ''} onClick={() => { setMode('register'); setError('') }}>Criar conta</button>
      </div>
      <label htmlFor="pw-email">Endereço de e-mail</label>
      <input id="pw-email" type="email" className="lp-login-input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      <label htmlFor="pw-password">Senha{mode === 'register' ? ' (mínimo 8 caracteres)' : ''}</label>
      <input id="pw-password" type="password" className="lp-login-input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} required />
      {error && <p className="lp-login-error">{error}</p>}
      <button type="submit" className="lp-login-submit" disabled={submitting}>
        {submitting ? 'Processando…' : mode === 'register' ? 'Cadastrar e entrar' : 'Entrar'}
      </button>
    </form>
  )
}
