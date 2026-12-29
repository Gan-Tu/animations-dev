import { shareMetadata } from '../../../share.mjs'
import Link from 'next/link'

export const metadata = shareMetadata(
  '/keyframe-animations',
  'Keyframe Animations',
  'Explore three CSS animations with letters, orbits and a spinning coin.'
)

export default function KeyframeAnimations() {
  return (
    <ul className="text-center">
      <li className="underline">
        <Link href="/keyframe-animations/text-reveal">Text Reveal</Link>
      </li>
      <li className="underline">
        <Link href="/keyframe-animations/orbit-animation">Orbit Animation</Link>
      </li>
      <li className="underline">
        <Link href="/keyframe-animations/rotating-coin">Rotating Coin</Link>
      </li>
    </ul>
  )
}
