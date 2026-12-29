import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { useAuth } from './context/AuthContext'
import DeskLamp from './components/DeskLamp'
import TopBar from './components/TopBar'
import Login from './pages/Login'
import Home from './pages/Home'
import CaseFile from './pages/CaseFile'
import Interrogation from './pages/Interrogation'
import Accusation from './pages/Accusation'

function Protected({ children }) {
  const { username } = useAuth()
  return username ? children : <Navigate to="/login" replace />
}

export default function App() {
  const location = useLocation()
  const { username } = useAuth()

  return (
    <>
      <DeskLamp />
      {username && <TopBar />}
      <main className="stage">
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/login" element={username ? <Navigate to="/" replace /> : <Login />} />
            <Route path="/" element={<Protected><Home /></Protected>} />
            <Route path="/cases/:id" element={<Protected><CaseFile /></Protected>} />
            <Route path="/cases/:id/suspects/:suspectId" element={<Protected><Interrogation /></Protected>} />
            <Route path="/cases/:id/accuse" element={<Protected><Accusation /></Protected>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AnimatePresence>
      </main>
    </>
  )
}
