import { shareMetadata } from '../../../../share.mjs'
import "./styles.css";

export const metadata = shareMetadata(
  '/keyframe-animations/orbit-animation',
  'Orbit Animation',
  'Watch the yellow ball pass in front of and behind a larger sphere.'
)

export default function Orbit() {
  return (
    <div className="wrapper">
      <div className="circle" />
      <div className="orbitingCircle" />
    </div>
  );
}