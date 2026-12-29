import { useId, useMemo } from 'react'

/**
 * A hand-drawn, noir police-sketch portrait built entirely in SVG.
 * Features come from the suspect's appearance (gender, hair, facial hair, accessory, build, age);
 * the small details (face shape, eyes, nose, mouth, brows) come from a seed of their name,
 * so the same suspect always looks the same.
 *
 * nerves (0-100) changes the face: brows lift and knit, eyes dart, sweat appears, the mouth tightens.
 */

const INK = '#221d19'
const PAPER = '#f1e9d6'

function seeded(str) {
  let h = 1779033703 ^ str.length
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  let a = h >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const r1 = (n) => Math.round(n * 10) / 10

function buildFeatures(suspect) {
  const a = suspect.appearance || {}
  const rand = seeded(suspect.name || 'unknown')
  const gender = a.gender || 'male'
  const build = a.build || 'average'
  const age = suspect.age || 40

  const shape = Math.floor(rand() * 4) // 0 oval, 1 round, 2 square, 3 long
  let hw = 31 + rand() * 5 + (build === 'heavy' ? 4 : build === 'slim' ? -2 : 0) - (gender === 'female' ? 2 : 0)
  if (shape === 1) hw += 2
  const jaw = [0.58, 0.72, 0.82, 0.55][shape] + (gender === 'male' ? 0.05 : 0.03)
  const top = shape === 3 ? 46 : 50
  const chin = shape === 3 ? 156 : shape === 1 ? 146 : 150

  return {
    gender, build, age,
    hair: a.hair || 'short',
    hairColor: a.hairColor || 'brown',
    facialHair: gender === 'female' ? 'none' : a.facialHair || 'none',
    accessory: a.accessory || 'none',
    hw: r1(hw), jaw, top, chin,
    eyeGap: r1(14.5 + rand() * 3.5),
    eyeType: Math.floor(rand() * 3),
    browType: Math.floor(rand() * 3),
    noseType: Math.floor(rand() * 3),
    mouthType: Math.floor(rand() * 3),
    lookX: rand() < 0.5 ? -1 : 1
  }
}

function headPath({ hw, jaw, top, chin }) {
  const c = 100
  const mid = top + 50
  return [
    `M ${c} ${top}`,
    `C ${r1(c + hw * 0.9)} ${top}, ${r1(c + hw)} ${top + 22}, ${r1(c + hw)} ${mid}`,
    `C ${r1(c + hw)} ${mid + 25}, ${r1(c + hw * jaw)} ${chin - 12}, ${c} ${chin}`,
    `C ${r1(c - hw * jaw)} ${chin - 12}, ${r1(c - hw)} ${mid + 25}, ${r1(c - hw)} ${mid}`,
    `C ${r1(c - hw)} ${top + 22}, ${r1(c - hw * 0.9)} ${top}, ${c} ${top} Z`
  ].join(' ')
}

function hairFill(color, ids) {
  switch (color) {
    case 'black': return INK
    case 'brown': return `url(#${ids.hatchDense})`
    case 'red': return `url(#${ids.hatchRed})`
    case 'blonde': return `url(#${ids.hatchLight})`
    case 'grey': return `url(#${ids.hatchGrey})`
    case 'white': return PAPER
    default: return `url(#${ids.hatchDense})`
  }
}

export default function SketchPortrait({ suspect, size = 120, nerves = 10, draw = false, alive = true, className = '' }) {
  const uid = useId().replace(/:/g, '')
  const f = useMemo(() => buildFeatures(suspect), [suspect])
  const ids = {
    wobble: `wb${uid}`, hatch: `ht${uid}`, hatchDense: `hd${uid}`, hatchLight: `hl${uid}`,
    hatchGrey: `hg${uid}`, hatchRed: `hr${uid}`, stipple: `st${uid}`, faceClip: `fc${uid}`
  }

  const { hw, top, chin, eyeGap, gender } = f
  const c = 100
  const eyeY = top + 51
  const browY = eyeY - 12
  const noseY = eyeY + 22
  const mouthY = noseY + 13
  const n = Math.max(0, Math.min(100, nerves)) / 100
  const browLift = n * 4
  const worry = n * 5
  const head = headPath(f)
  const hairCol = hairFill(f.hairColor, ids)
  const hairStroke = f.hairColor === 'black' ? INK : INK

  // ---------- body ----------
  const sw = f.build === 'heavy' ? 86 : f.build === 'slim' ? 62 : 74
  const nw = gender === 'female' ? 11 : f.build === 'heavy' ? 16 : 13
  const shoulders = `M ${c - nw} 150 L ${c - nw} 172 C ${c - nw - 12} 180, ${c - sw + 12} 182, ${c - sw} 198 L ${c - sw - 8} 240 L ${c + sw + 8} 240 L ${c + sw} 198 C ${c + sw - 12} 182, ${c + nw + 12} 180, ${c + nw} 172 L ${c + nw} 150`
  const neck = gender === 'female'
    ? `M ${c - nw} 140 L ${c - nw} 172 C ${c - nw - 14} 178, ${c - 22} 182, ${c - 20} 186 Q ${c} 202 ${c + 20} 186 C ${c + 22} 182, ${c + nw + 14} 178, ${c + nw} 172 L ${c + nw} 140 Z`
    : `M ${c - nw} 140 L ${c - nw} 178 L ${c + nw} 178 L ${c + nw} 140 Z`

  // ---------- hair ----------
  const backHair = (() => {
    if (f.hair === 'long') {
      return `M ${c - hw - 4} ${top + 30} C ${c - hw - 16} ${top + 80}, ${c - hw - 18} 170, ${c - hw - 6} 196 L ${c + hw + 6} 196 C ${c + hw + 18} 170, ${c + hw + 16} ${top + 80}, ${c + hw + 4} ${top + 30} Z`
    }
    if (f.hair === 'bob') {
      return `M ${c - hw - 5} ${top + 28} C ${c - hw - 10} ${top + 70}, ${c - hw - 10} ${chin - 10}, ${c - hw + 2} ${chin - 6} L ${c + hw - 2} ${chin - 6} C ${c + hw + 10} ${chin - 10}, ${c + hw + 10} ${top + 70}, ${c + hw + 5} ${top + 28} Z`
    }
    return null
  })()

  const frontHair = (() => {
    const L = c - hw, R = c + hw
    switch (f.hair) {
      case 'bald':
        return null
      case 'slicked':
        return `M ${L - 1} ${top + 34} C ${L - 2} ${top + 6}, ${c - hw * 0.5} ${top - 10}, ${c + 4} ${top - 9} C ${c + hw * 0.6} ${top - 8}, ${R + 2} ${top + 6}, ${R + 1} ${top + 34} C ${R - 4} ${top + 18}, ${c + 12} ${top + 10}, ${c - 6} ${top + 12} C ${c - 18} ${top + 14}, ${L + 4} ${top + 20}, ${L - 1} ${top + 34} Z`
      case 'bob':
        return `M ${L - 4} ${top + 40} C ${L - 6} ${top + 4}, ${c - hw * 0.5} ${top - 10}, ${c} ${top - 10} C ${c + hw * 0.5} ${top - 10}, ${R + 6} ${top + 4}, ${R + 4} ${top + 40} L ${R - 2} ${top + 24} L ${L + 2} ${top + 24} Z`
      case 'bun':
      case 'long':
        return `M ${L - 2} ${top + 40} C ${L - 4} ${top + 2}, ${c - hw * 0.5} ${top - 9}, ${c - 4} ${top - 9} C ${c + hw * 0.5} ${top - 9}, ${R + 4} ${top + 2}, ${R + 2} ${top + 40} C ${R - 6} ${top + 16}, ${c + 10} ${top + 6}, ${c - 4} ${top + 4} C ${c - 14} ${top + 8}, ${L + 6} ${top + 16}, ${L - 2} ${top + 40} Z`
      case 'curly':
        return null // drawn as circles below
      case 'short':
      default: {
        // a cap with a jagged, hand-cut fringe
        const jag = []
        const steps = 9
        for (let i = 0; i <= steps; i++) {
          const x = R - ((R - L) * i) / steps
          const y = top + 14 + (i % 2 === 0 ? 0 : 6) + Math.sin(i) * 2
          jag.push(`L ${r1(x)} ${r1(y)}`)
        }
        return `M ${L - 1} ${top + 30} C ${L - 3} ${top + 2}, ${c - hw * 0.5} ${top - 10}, ${c} ${top - 10} C ${c + hw * 0.5} ${top - 10}, ${R + 3} ${top + 2}, ${R + 1} ${top + 30} ${jag.join(' ')} Z`
      }
    }
  })()

  const curls = f.hair === 'curly'
    ? Array.from({ length: 11 }, (_, i) => {
        const ang = Math.PI * (1.02 + (i / 10) * 0.96)
        return { x: r1(c + Math.cos(ang) * (hw + 2)), y: r1(top + 32 + Math.sin(ang) * (hw + 4)) }
      })
    : []

  // ---------- features ----------
  const eyes = [-1, 1].map((side) => {
    const ex = c + side * eyeGap
    const w = f.eyeType === 2 ? 8.5 : 7.5
    const lid = f.eyeType === 1 ? 2.2 : 3.4
    return { side, ex, w, lid }
  })

  const browPath = (side) => {
    const x1 = c + side * (eyeGap - 8)
    const x2 = c + side * (eyeGap + 9)
    const inner = browY - browLift - worry * (f.browType === 2 ? 0.4 : 1)
    const outer = browY - browLift * 0.6 + (f.browType === 2 ? -2 : 0)
    const arch = f.browType === 1 ? -4 : -1.5
    return `M ${r1(x1)} ${r1(inner + (f.browType === 2 ? 3 : 0))} Q ${r1((x1 + x2) / 2)} ${r1(Math.min(inner, outer) + arch)} ${r1(x2)} ${r1(outer + 1)}`
  }
  const browWidth = gender === 'male' ? 2.8 : 1.8

  const nose = (() => {
    const s = f.lookX
    switch (f.noseType) {
      case 1: return `M ${c + s * 3} ${eyeY + 2} C ${c + s * 5} ${eyeY + 10}, ${c + s * 8} ${noseY - 4}, ${c + s * 6} ${noseY} M ${c - 6} ${noseY} Q ${c} ${noseY + 4} ${c + 6} ${noseY}`
      case 2: return `M ${c + s * 2} ${eyeY + 2} C ${c + s * 9} ${eyeY + 12}, ${c + s * 9} ${noseY - 2}, ${c + s * 3} ${noseY + 1} M ${c - 5} ${noseY - 1} Q ${c - 1} ${noseY + 3} ${c + 4} ${noseY + 1}`
      default: return `M ${c + s * 2} ${eyeY + 6} L ${c + s * 4} ${noseY - 3} M ${c - 5} ${noseY} Q ${c} ${noseY + 3} ${c + 5} ${noseY}`
    }
  })()

  const mouth = (() => {
    const w = gender === 'female' ? 10 : 11
    if (n > 0.7) {
      // tense, wavering line
      return { line: `M ${c - w} ${mouthY} Q ${c - w / 2} ${mouthY - 2} ${c} ${mouthY} T ${c + w} ${mouthY}`, lower: null }
    }
    const curve = [1.5, -2.5, 3.5][f.mouthType]
    const line = `M ${c - w} ${mouthY} Q ${c} ${mouthY + curve} ${c + w} ${mouthY}`
    const lower = gender === 'female'
      ? `M ${c - w + 3} ${mouthY + 4} Q ${c} ${mouthY + 8} ${c + w - 3} ${mouthY + 4}`
      : `M ${c - 4} ${mouthY + 6} Q ${c} ${mouthY + 7} ${c + 4} ${mouthY + 6}`
    return { line, lower }
  })()

  const ageLines = []
  if (f.age >= 42) ageLines.push(`M ${c - 9} ${noseY - 2} Q ${c - 15} ${mouthY - 2} ${c - 14} ${mouthY + 6}`, `M ${c + 9} ${noseY - 2} Q ${c + 15} ${mouthY - 2} ${c + 14} ${mouthY + 6}`)
  if (f.age >= 52) ageLines.push(`M ${c - 12} ${browY - 9} Q ${c} ${browY - 12} ${c + 12} ${browY - 9}`)
  if (f.age >= 62) ageLines.push(`M ${c - 10} ${browY - 15} Q ${c} ${browY - 17} ${c + 10} ${browY - 15}`, `M ${c - eyeGap - 6} ${eyeY + 7} Q ${c - eyeGap} ${eyeY + 10} ${c - eyeGap + 6} ${eyeY + 7}`, `M ${c + eyeGap - 6} ${eyeY + 7} Q ${c + eyeGap} ${eyeY + 10} ${c + eyeGap + 6} ${eyeY + 7}`)

  const beard = `M ${c - hw + 2} ${eyeY + 14} C ${c - hw + 2} ${chin - 6}, ${c - 16} ${chin + 8}, ${c} ${chin + 9} C ${c + 16} ${chin + 8}, ${c + hw - 2} ${chin - 6}, ${c + hw - 2} ${eyeY + 14} C ${c + hw - 8} ${mouthY + 6}, ${c + 10} ${mouthY + 2}, ${c} ${mouthY + 4} C ${c - 10} ${mouthY + 2}, ${c - hw + 8} ${mouthY + 6}, ${c - hw + 2} ${eyeY + 14} Z`
  const mustache = `M ${c - 13} ${mouthY - 1} C ${c - 10} ${noseY + 2}, ${c - 3} ${noseY + 3}, ${c} ${noseY + 5} C ${c + 3} ${noseY + 3}, ${c + 10} ${noseY + 2}, ${c + 13} ${mouthY - 1} C ${c + 6} ${mouthY - 3}, ${c - 6} ${mouthY - 3}, ${c - 13} ${mouthY - 1} Z`

  // Stroke props for an ink line. Passing fill: undefined keeps a fill that was set on the element before the spread.
  const ink = (extra = {}) => {
    const o = { stroke: INK, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round', className: 'ink', pathLength: 1, ...extra }
    if ('fill' in extra && extra.fill === undefined) delete o.fill
    return o
  }

  return (
    <svg
      className={`sketch ${draw ? 'sketch--draw' : ''} ${alive ? 'sketch--alive' : ''} ${n > 0.5 ? 'sketch--nervous' : ''} ${className}`}
      width={size}
      height={size * 1.2}
      viewBox="0 0 200 240"
      role="img"
      aria-label={`Sketch of ${suspect.name}`}
    >
      <defs>
        <filter id={ids.wobble} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed={Math.round(hw * 7)} />
          <feDisplacementMap in="SourceGraphic" scale="2.6" />
        </filter>
        <pattern id={ids.hatch} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <line x1="0" y1="0" x2="0" y2="5" stroke={INK} strokeWidth="0.8" opacity="0.55" />
        </pattern>
        <pattern id={ids.hatchDense} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
          <rect width="3" height="3" fill="#b9ab90" />
          <line x1="0" y1="0" x2="0" y2="3" stroke={INK} strokeWidth="1.3" opacity="0.8" />
        </pattern>
        <pattern id={ids.hatchRed} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
          <rect width="3" height="3" fill="#c98f6e" />
          <line x1="0" y1="0" x2="0" y2="3" stroke="#6e2a17" strokeWidth="1.1" opacity="0.8" />
        </pattern>
        <pattern id={ids.hatchLight} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-25)">
          <rect width="5" height="5" fill="#efe2bd" />
          <line x1="0" y1="0" x2="0" y2="5" stroke={INK} strokeWidth="0.6" opacity="0.45" />
        </pattern>
        <pattern id={ids.hatchGrey} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-25)">
          <rect width="4" height="4" fill="#dcd6cb" />
          <line x1="0" y1="0" x2="0" y2="4" stroke={INK} strokeWidth="0.7" opacity="0.5" />
        </pattern>
        <pattern id={ids.stipple} width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.55" fill={INK} opacity="0.65" />
          <circle cx="3" cy="2.6" r="0.5" fill={INK} opacity="0.5" />
        </pattern>
        <clipPath id={ids.faceClip}><path d={head} /></clipPath>
      </defs>

      <rect width="200" height="240" fill={PAPER} />
      {/* loose background shading, like a sketchbook page */}
      <path d={`M 18 70 L 60 28 M 18 100 L 80 38 M 22 130 L 92 60 M 140 210 L 190 160 M 150 230 L 192 188`} stroke={INK} strokeWidth="1" opacity="0.12" />

      <g filter={`url(#${ids.wobble})`}>
       <g transform="translate(100 98) scale(1.24) translate(-100 -100)">
        {/* clothes */}
        <path d={shoulders} fill={gender === 'female' ? `url(#${ids.hatchLight})` : `url(#${ids.hatch})`} {...ink({ fill: undefined, strokeWidth: 2.2 })} />
        {gender === 'male' && (
          <path d={`M ${c - sw + 22} 196 L ${c - 6} 226 M ${c + sw - 22} 196 L ${c + 6} 226 M ${c - nw - 2} 176 L ${c} 194 L ${c + nw + 2} 176 M ${c - 3} 194 L ${c - 5} 240 M ${c + 3} 194 L ${c + 5} 240`} {...ink({ strokeWidth: 1.6 })} />
        )}
        {gender === 'nonbinary' && (
          <path d={`M ${c - nw - 6} 166 Q ${c} 172 ${c + nw + 6} 166 L ${c + nw + 6} 182 Q ${c} 188 ${c - nw - 6} 182 Z`} fill={`url(#${ids.hatchGrey})`} {...ink({ fill: undefined, strokeWidth: 1.6 })} />
        )}

        {backHair && <path d={backHair} fill={hairCol} {...ink({ fill: undefined, stroke: hairStroke, strokeWidth: 2 })} />}
        {f.hair === 'bun' && <circle cx={c} cy={top - 12} r="14" fill={hairCol} {...ink({ fill: undefined, strokeWidth: 2 })} />}

        {/* neck */}
        <path d={neck} fill={PAPER} {...ink({ fill: undefined, strokeWidth: 2 })} />
        <path d={`M ${c + nw - 7} 142 L ${c + nw} 142 L ${c + nw} 168 L ${c + 2} 152 Z`} fill={`url(#${ids.hatch})`} stroke="none" />

        {/* ears */}
        {[-1, 1].map((s) => (
          <path key={s} d={`M ${c + s * (hw - 2)} ${eyeY - 4} C ${c + s * (hw + 8)} ${eyeY - 8}, ${c + s * (hw + 9)} ${eyeY + 16}, ${c + s * (hw - 1)} ${eyeY + 18}`} fill={PAPER} {...ink({ fill: undefined, strokeWidth: 2 })} />
        ))}

        {/* face */}
        <path d={head} fill={PAPER} />
        <g clipPath={`url(#${ids.faceClip})`} className="wash">
          {/* light from the upper left: hatch the right side and under the cheekbone */}
          <path d={`M ${c + hw * 0.45} ${top - 5} Q ${c + hw * 0.75} ${top + 60} ${c + hw * 0.2} ${chin + 4} L ${c + hw + 10} ${chin + 4} L ${c + hw + 10} ${top - 5} Z`} fill={`url(#${ids.hatch})`} />
          <path d={`M ${c - hw} ${eyeY + 14} Q ${c - hw * 0.6} ${eyeY + 22} ${c - hw * 0.45} ${mouthY + 4} L ${c - hw} ${mouthY + 10} Z`} fill={`url(#${ids.hatch})`} opacity="0.6" />
          {f.facialHair === 'stubble' && <path d={beard} fill={`url(#${ids.stipple})`} />}
        </g>
        {/* second, faint construction outline gives the sketched feel */}
        <path d={head} stroke={INK} strokeWidth="0.9" fill="none" opacity="0.28" transform="translate(1.6 -1.2) rotate(0.8 100 100)" />
        <path d={head} {...ink({ strokeWidth: 2.4 })} />

        {/* age lines */}
        {ageLines.map((d, i) => <path key={i} d={d} {...ink({ strokeWidth: 1, opacity: 0.6 })} />)}

        {/* nose */}
        <path d={nose} {...ink({ strokeWidth: 1.6 })} />

        {/* facial hair */}
        {f.facialHair === 'beard' && <path d={beard} fill={hairCol} {...ink({ fill: undefined, strokeWidth: 1.6 })} />}
        {(f.facialHair === 'mustache' || f.facialHair === 'beard') && <path d={mustache} fill={hairCol === PAPER ? `url(#${ids.hatchGrey})` : hairCol} {...ink({ fill: undefined, strokeWidth: 1.4 })} />}

        {/* mouth */}
        <path d={mouth.line} {...ink({ strokeWidth: 1.9 })} />
        {mouth.lower && <path d={mouth.lower} {...ink({ strokeWidth: 1.1, opacity: 0.7 })} />}

        {/* eyes */}
        {eyes.map(({ side, ex, w, lid }) => (
          <g key={side} className="sketch__eye" style={{ transformOrigin: `${ex}px ${eyeY}px` }}>
            <path d={`M ${r1(ex - w)} ${eyeY} Q ${ex} ${r1(eyeY - lid * 2)} ${r1(ex + w)} ${eyeY}`} {...ink({ strokeWidth: 2 })} />
            <path d={`M ${r1(ex - w + 1)} ${eyeY + 1} Q ${ex} ${eyeY + 4} ${r1(ex + w - 1)} ${eyeY + 1}`} {...ink({ strokeWidth: 1, opacity: 0.6 })} />
            <g className="sketch__pupil">
              <circle cx={ex + f.lookX * 1.2} cy={eyeY - 0.4} r={n > 0.6 ? 2.4 : 3.1} fill={INK} />
              <circle cx={ex + f.lookX * 1.2 - 1} cy={eyeY - 1.4} r="0.8" fill={PAPER} />
            </g>
            {f.eyeType === 1 && <path d={`M ${r1(ex - w)} ${eyeY - 3} Q ${ex} ${eyeY - 6} ${r1(ex + w)} ${eyeY - 3}`} {...ink({ strokeWidth: 1, opacity: 0.6 })} />}
          </g>
        ))}

        {/* brows */}
        {[-1, 1].map((s) => <path key={s} d={browPath(s)} {...ink({ strokeWidth: browWidth })} className="ink sketch__brow" />)}

        {/* front hair */}
        {frontHair && <path d={frontHair} fill={hairCol} {...ink({ fill: undefined, strokeWidth: 2 })} />}
        {f.hair === 'slicked' && (
          <path d={`M ${c - hw + 6} ${top + 6} Q ${c} ${top - 6} ${c + hw - 4} ${top + 8} M ${c - hw + 10} ${top + 12} Q ${c + 4} ${top} ${c + hw - 8} ${top + 14}`} {...ink({ strokeWidth: 0.9, stroke: f.hairColor === 'black' ? PAPER : INK, opacity: 0.7 })} />
        )}
        {curls.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="9" fill={hairCol} {...ink({ fill: undefined, strokeWidth: 1.6 })} />)}
        {f.hair === 'curly' && <ellipse cx={c} cy={top + 6} rx={hw - 2} ry="14" fill={hairCol} stroke="none" />}
        {f.hair === 'bald' && (
          <>
            <path d={`M ${c - 16} ${top + 8} Q ${c - 6} ${top + 2} ${c + 2} ${top + 4}`} {...ink({ strokeWidth: 1, opacity: 0.4 })} />
            {[-1, 1].map((s) => <path key={s} d={`M ${c + s * (hw - 1)} ${eyeY - 14} Q ${c + s * (hw + 3)} ${eyeY - 6} ${c + s * (hw - 1)} ${eyeY + 2}`} fill={hairCol} {...ink({ fill: undefined, strokeWidth: 3 })} />)}
          </>
        )}

        {/* accessories */}
        {f.accessory === 'glasses' && (
          <g>
            {eyes.map(({ side, ex }) => <rect key={side} x={ex - 11} y={eyeY - 8} width="22" height="16" rx="6" {...ink({ strokeWidth: 1.8 })} />)}
            <path d={`M ${c - eyeGap + 11} ${eyeY - 2} Q ${c} ${eyeY - 6} ${c + eyeGap - 11} ${eyeY - 2} M ${c - eyeGap - 11} ${eyeY - 2} L ${c - hw} ${eyeY - 4} M ${c + eyeGap + 11} ${eyeY - 2} L ${c + hw} ${eyeY - 4}`} {...ink({ strokeWidth: 1.6 })} />
          </g>
        )}
        {f.accessory === 'monocle' && (
          <g>
            <circle cx={c + eyeGap} cy={eyeY} r="11" {...ink({ strokeWidth: 2 })} />
            <path d={`M ${c + eyeGap + 8} ${eyeY + 8} C ${c + eyeGap + 14} ${eyeY + 40}, ${c + hw + 4} ${eyeY + 60}, ${c + hw + 10} 180`} {...ink({ strokeWidth: 0.9, strokeDasharray: '2 2', pathLength: undefined, className: '' })} />
          </g>
        )}
        {f.accessory === 'earrings' && [-1, 1].map((s) => <circle key={s} cx={c + s * (hw + 2)} cy={eyeY + 22} r="3.5" {...ink({ strokeWidth: 1.6 })} />)}
        {f.accessory === 'scarf' && (
          <path d={`M ${c - nw - 8} 160 Q ${c} 170 ${c + nw + 8} 160 L ${c + nw + 10} 176 Q ${c} 186 ${c - nw - 10} 176 Z M ${c + 4} 178 L ${c + 14} 222 L ${c + 26} 220 L ${c + 14} 176`} fill={`url(#${ids.hatchGrey})`} {...ink({ fill: undefined, strokeWidth: 1.8 })} />
        )}
        {f.accessory === 'hat' && (gender === 'female' ? (
          <path d={`M ${c - hw - 8} ${top + 32} C ${c - hw - 6} ${top - 12}, ${c + hw + 6} ${top - 12}, ${c + hw + 8} ${top + 32} Q ${c + hw + 14} ${top + 34} ${c + hw + 12} ${top + 38} Q ${c} ${top + 22} ${c - hw - 12} ${top + 38} Q ${c - hw - 14} ${top + 34} ${c - hw - 8} ${top + 32} Z`} fill={`url(#${ids.hatchDense})`} {...ink({ fill: undefined, strokeWidth: 2 })} />
        ) : (
          <g>
            <path d={`M ${c - hw + 2} ${top + 12} C ${c - hw + 2} ${top - 20}, ${c - 8} ${top - 26}, ${c} ${top - 20} C ${c + 8} ${top - 26}, ${c + hw - 2} ${top - 20}, ${c + hw - 2} ${top + 12} Z`} fill={INK} {...ink({ fill: undefined, strokeWidth: 2 })} />
            <path d={`M ${c - hw + 2} ${top + 4} L ${c + hw - 2} ${top + 4}`} stroke={PAPER} strokeWidth="3" opacity="0.5" />
            <path d={`M ${c - hw - 24} ${top + 16} Q ${c} ${top + 2} ${c + hw + 24} ${top + 16} Q ${c} ${top + 26} ${c - hw - 24} ${top + 16} Z`} fill={INK} {...ink({ fill: undefined, strokeWidth: 2 })} />
          </g>
        ))}

        {/* nerves: sweat */}
        {n >= 0.6 && <path className="sketch__sweat" d={`M ${c + hw - 6} ${top + 26} q -3 6 0 9 q 3 -3 0 -9 Z`} fill="#9fb6c7" stroke={INK} strokeWidth="1" />}
        {n >= 0.85 && <path className="sketch__sweat sketch__sweat--2" d={`M ${c - hw + 8} ${top + 32} q -3 6 0 9 q 3 -3 0 -9 Z`} fill="#9fb6c7" stroke={INK} strokeWidth="1" />}
       </g>
      </g>
    </svg>
  )
}
