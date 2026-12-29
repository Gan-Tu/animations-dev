// Attach to a positioned video/canvas wrapper. The wrapper sets the aspect ratio.
export function mountProgress(wrapper) {
  const overlay = document.createElement('div');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.style.cssText =
    'position:absolute;inset:0;pointer-events:none;container-type:size;overflow:hidden';
  overlay.innerHTML = `
    <div style="--u:min(100cqw / 566,100cqh / 318);
        position:absolute;inset-inline:1.94346%;top:83.33333%;transform:translateY(-50%);
        height:calc(4 * var(--u));border-radius:100vmax;background:#ffffff45">
      <div style="position:absolute;inset:0;transform-origin:left;transform:scaleX(0);
          background:white;border-radius:inherit;box-shadow:0 0 calc(6 * var(--u)) #ffffffc7"></div>
      <div style="position:absolute;inset:0">
        <svg viewBox="-22 -22 44 44" style="position:absolute;top:50%;left:0;transform:translate(-50%,-50%);
            width:calc(44 * var(--u));height:calc(44 * var(--u));
            background:radial-gradient(closest-side,#9ecbffea 9%,#96c9ff87 44%,#91bfff00)">
          <path fill="#08090d" stroke="#e2f1ff" stroke-width="1.55" stroke-linejoin="round"
            style="filter:drop-shadow(0 0 1.7px #8bbcff)"
            d="M-7.9 -5.35 Q-9.2 -9.2 -5.35 -7.9 L6.4 -3.6 Q10.25 -2.1 6.45 -.45
            L2.85 .9 Q1.4 1.4 .9 2.85 L-.45 6.45 Q-2.1 10.25 -3.6 6.4 Z"/>
        </svg>
      </div>
    </div>`;
  wrapper.append(overlay);
  const [fill, position] = overlay.firstElementChild.children;
  return {
    element: overlay,
    update(fraction) {
      const t = Math.max(0, Math.min(1, Number(fraction) || 0));
      fill.style.transform = `scaleX(${t})`;
      position.style.transform = `translate3d(${100 * t}%,0,0)`;
    },
  };
}
