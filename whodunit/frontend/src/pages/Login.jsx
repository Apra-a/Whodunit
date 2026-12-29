import { useState } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import Page from '../components/Page'
import Typewriter from '../components/Typewriter'
import ErrorNote from '../components/ErrorNote'

export default function Login() {
  const { signIn } = useAuth()
  const [mode, setMode] = useState('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await signIn(mode, username, password)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page className="login">
      <div className="login__hero">
        <h1 className="masthead">Whodunit</h1>
        <Typewriter
          className="login__tag"
          speed={38}
          text="Every case is written fresh. Someone in the room is lying. You get twelve questions to find out who."
        />
      </div>

      <motion.form
        className="folder login__folder"
        onSubmit={submit}
        initial={{ rotate: 2, y: 40, opacity: 0 }}
        animate={{ rotate: -1, y: 0, opacity: 1 }}
        transition={{ delay: 0.3, type: 'spring', stiffness: 120, damping: 16 }}
      >
        <div className="folder__tab">{mode === 'login' ? 'Sign in' : 'New detective'}</div>
        <label className="field">
          <span>Username</span>
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required minLength={3} maxLength={40} />
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={6} />
        </label>
        <ErrorNote message={error} />
        <button className="btn btn--ink" disabled={busy}>
          {busy ? 'Checking credentials…' : mode === 'login' ? 'Sign in' : 'Create account'}
        </button>
        <button type="button" className="btn-link folder__switch" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>
          {mode === 'login' ? 'New here? Create an account' : 'Already have an account? Sign in'}
        </button>
      </motion.form>
    </Page>
  )
}
