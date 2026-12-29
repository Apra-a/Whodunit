import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import SoundControl from './SoundControl'

export default function TopBar() {
  const { username, logout } = useAuth()
  return (
    <header className="topbar">
      <Link to="/" className="brand">Whodunit</Link>
      <div className="topbar__right">
        <SoundControl />
        <span className="topbar__who">Detective {username}</span>
        <button className="btn-link" onClick={logout}>Sign out</button>
      </div>
    </header>
  )
}
