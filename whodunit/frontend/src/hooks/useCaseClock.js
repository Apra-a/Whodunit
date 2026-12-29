import { useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { casesApi } from '../api/whodunit'

/** When the countdown hits zero, ask the server to close the case and go to the verdict. */
export function useCaseClock(caseId) {
  const navigate = useNavigate()
  const busy = useRef(false)

  return useCallback(async () => {
    if (busy.current) return
    busy.current = true
    const attempt = () => casesApi.timeout(caseId)
    try {
      let verdict
      try {
        verdict = await attempt()
      } catch (e) {
        // Our clock may be a second or two ahead of the server's. Wait and try once more.
        await new Promise((r) => setTimeout(r, 3500))
        verdict = await attempt()
      }
      navigate(`/cases/${caseId}/accuse`, { state: { verdict } })
    } catch {
      // Already closed elsewhere (or the server closed it): the verdict page will load it.
      navigate(`/cases/${caseId}/accuse`)
    } finally {
      busy.current = false
    }
  }, [caseId, navigate])
}
