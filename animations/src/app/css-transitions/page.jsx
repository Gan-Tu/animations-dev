import { shareMetadata } from '../../../share.mjs'
import Link from 'next/link'

export const metadata = shareMetadata(
  '/css-transitions',
  'CSS Transitions',
  'Try four small interactions with cards, buttons and notifications.'
)

export default function CssTransitions() {
  return (
    <ul className="text-center">
      <li className="underline">
        <Link href="/css-transitions/simple-transform">Simple Transform</Link>
      </li>
      <li className="underline">
        <Link href="/css-transitions/card-hover">Card Hover</Link>
      </li>
      <li className="underline">
        <Link href="/css-transitions/download-arrow">Download Arrow</Link>
      </li>
      <li className="underline">
        <Link href="/css-transitions/toast">Toast</Link>
      </li>
    </ul>
  )
}
