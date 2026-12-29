import { shareMetadata } from '../../../share.mjs'
import './styles.css'

export const metadata = shareMetadata(
  '/stacked-cards',
  'Stacked Cards',
  'Watch three overlapping cards settle into a stack.'
)

const LENGTH = 3

export default function StackedComponent() {
  return (
    <div className="wrapper">
      {new Array(LENGTH).fill(0).map((_, i) => (
        <div className="card" key={i} style={{ '--index': LENGTH - 1 - i }} />
      ))}
    </div>
  )
}
