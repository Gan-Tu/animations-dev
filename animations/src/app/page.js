import Image from 'next/image'
import Link from 'next/link'
import { galleryRows } from '../../pocket-objects/catalog.mjs'
import styles from './page.module.css'

const gallery = galleryRows.flatMap(([shape, entries]) =>
  entries.map(({ slug, name }) => ({ slug, name, shape }))
)

const exercises = [
  {
    href: '/stacked-cards',
    name: 'Stacked Cards',
    preview: (
      <div className={styles.stack}>
        <span />
        <span />
        <span />
      </div>
    ),
  },
  {
    href: '/css-transitions/simple-transform',
    name: 'Simple Transform',
    preview: <div className={styles.bounce} />,
  },
  {
    href: '/css-transitions/card-hover',
    name: 'Card Hover',
    preview: (
      <div className={styles.card}>
        <span>
          <span>
            Project name
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 3h7v7m0-7-8 8M3 14v7h7m-7 0 8-8" />
            </svg>
          </span>
        </span>
      </div>
    ),
  },
  {
    href: '/css-transitions/download-arrow',
    name: 'Download Arrow',
    preview: (
      <div className={styles.download}>
        <span>
          {[0, 1].map((id) => (
            <svg key={id} viewBox="0 0 24 24" fill="none">
              <path
                d="M18.25 14 12 20.25 5.75 14M12 19.5V3.75"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ))}
        </span>
      </div>
    ),
  },
  {
    href: '/css-transitions/toast',
    name: 'Toast',
    preview: (
      <div className={styles.toast}>
        {[0, 1].map((id) => (
          <span key={id}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="5" width="18" height="16" rx="3" />
              <path d="M7 2v6m10-6v6M3 11h18" />
            </svg>
          </span>
        ))}
      </div>
    ),
  },
  {
    href: '/keyframe-animations/text-reveal',
    name: 'Text Reveal',
    preview: (
      <div className={styles.reveal}>
        <span>
          {Array.from('Animations', (letter, index) => (
            <span key={index} style={{ '--i': index }}>{letter}</span>
          ))}
        </span>
      </div>
    ),
  },
  {
    href: '/keyframe-animations/orbit-animation',
    name: 'Orbit Animation',
    preview: (
      <div className={styles.orbit}>
        <span />
      </div>
    ),
  },
  {
    href: '/keyframe-animations/rotating-coin',
    name: 'Rotating Coin',
    preview: (
      <div className={styles.coin}>
        <span>
          {Array.from({ length: 9 }, (_, index) => (
            <span key={index} style={{ '--depth': index - 4 }}>
              {index === 0 || index === 8 ? '$' : null}
            </span>
          ))}
        </span>
      </div>
    ),
  },
]

function Arrow() {
  return (
    <svg
      className={styles.arrow}
      width="17"
      height="17"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 16 16 4m-10 0h10v10"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function AnimationIndex() {
  return (
    <main className={styles.index}>
      <header className={styles.header}>
        <h1>
          <svg
            width="48"
            height="40"
            viewBox="0 0 48 40"
            aria-hidden="true"
            className={styles.spring}
          >
            {[12, 20, 28, 36].map((cx) => (
              <ellipse
                key={cx}
                cx={cx}
                cy="20"
                rx="8"
                ry="16"
                transform={`rotate(24 ${cx} 20)`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.75"
              />
            ))}
          </svg>
          Animations
        </h1>
        <a href="https://github.com/Gan-Tu/animations-dev" className={styles.source}>
          GitHub <Arrow />
        </a>
      </header>
      <nav className={styles.gallery} aria-label="Interactive animations">
        {gallery.map(({ slug, name, shape }) => (
          <a href={'/' + slug} className={styles.demo} data-shape={shape} key={slug}>
            <div className={styles.preview}>
              <Image
                src={`/previews/${slug}.jpg`}
                width={shape === 'wide' ? 1280 : 720}
                height={450}
                priority={shape === 'phone'}
                alt=""
                unoptimized
              />
              <span className={styles.play} aria-hidden="true">
                <svg width="19" height="19" viewBox="0 0 20 20">
                  <path
                    d="M5 3.8Q5 1.7 7 2.9L17 9Q18.5 10 17 11L7 17.1Q5 18.3 5 16.2Z"
                    fill="currentColor"
                  />
                </svg>
              </span>
            </div>
            <span className={styles.label}>
              {name} <Arrow />
            </span>
          </a>
        ))}
      </nav>
      <section className={styles.practice}>
        <h2>Exercises</h2>
        <nav aria-label="Animation exercises">
          {exercises.map(({ href, name, preview }) => (
            <Link key={href} href={href}>
              <div className={styles.preview} aria-hidden="true">
                {preview}
              </div>
              <span className={styles.label}>
                {name} <Arrow />
              </span>
            </Link>
          ))}
        </nav>
      </section>
    </main>
  )
}
