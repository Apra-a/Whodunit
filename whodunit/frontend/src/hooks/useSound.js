import { useEffect, useState } from 'react'
import { sound } from '../audio/engine'

/** Current sound settings, kept in sync with the engine. */
export function useSoundSettings() {
  const [settings, setSettings] = useState(sound.settings)
  useEffect(() => sound.subscribe(setSettings), [])
  return [settings, (patch) => sound.update(patch)]
}

export const playSfx = (name) => sound.play(name)
