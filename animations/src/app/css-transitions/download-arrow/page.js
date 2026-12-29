import { shareMetadata } from '../../../../share.mjs'
import './styles.css'

export const metadata = shareMetadata(
  '/css-transitions/download-arrow',
  'Download Arrow',
  'Hover over the button to see one arrow slide out as another slides in.'
)

const ArrowDown = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M18.25 14L12 20.25L5.75 14M12 19.5V3.75"
      stroke="black"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

export default function DownloadArrow() {
  return (
    <button aria-label="Download PDF" className="download-button">
      {ArrowDown}
      {ArrowDown}
    </button>
  )
}
