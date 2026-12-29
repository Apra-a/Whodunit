import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authApi } from '../api/whodunit'
import { tokenStore } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [username, setUsername] = useState(() => (tokenStore.get() ? tokenStore.getUser() : null))

  const logout = useCallback(() => {
    tokenStore.clear()
    setUsername(null)
  }, [])

  useEffect(() => {
    const onLogout = () => setUsername(null)
    window.addEventListener('whodunit:logout', onLogout)
    return () => window.removeEventListener('whodunit:logout', onLogout)
  }, [])

  const signIn = async (mode, user, pass) => {
    const res = mode === 'register' ? await authApi.register(user, pass) : await authApi.login(user, pass)
    tokenStore.set(res.token, res.username)
    setUsername(res.username)
  }

  return <AuthContext.Provider value={{ username, signIn, logout }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
