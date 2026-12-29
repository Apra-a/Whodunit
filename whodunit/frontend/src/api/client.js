import axios from 'axios'

const TOKEN_KEY = 'whodunit_token'
const USER_KEY = 'whodunit_user'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  getUser: () => localStorage.getItem(USER_KEY),
  set: (token, username) => {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, username)
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  }
}

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5080/api',
  timeout: 240000, // retries and fallback models can take a while when Gemini is busy
  headers: { 'Content-Type': 'application/json' }
})

client.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const data = error.response?.data

    if (status === 401 && !error.config?.url?.includes('/auth/')) {
      tokenStore.clear()
      window.dispatchEvent(new Event('whodunit:logout'))
    }

    // Our API returns { error }. ASP.NET validation returns { errors: { Field: [...] } }.
    let message = data?.error
    if (!message && data?.errors) message = Object.values(data.errors).flat().join(' ')
    if (!message && error.code === 'ECONNABORTED') message = 'The request took too long. Try again.'
    if (!message && !error.response) message = 'Can’t reach the server. Is the backend running?'
    if (!message) message = 'Something went wrong. Try again.'

    return Promise.reject(Object.assign(new Error(message), { status }))
  }
)

export default client
