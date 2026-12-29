import Image from 'next/image'
import Link from 'next/link'
import { demos } from '../../pocket-objects/catalog.mjs'
import styles from './page.module.css'

const [tea, pills, camera, claw, sheep, dog, sushi, ufo, laundry] = demos
const gallery = [sushi, ufo, laundry, dog, sheep, tea, camera, claw, pills].map((demo) => ({
  ...demo,
  shape: demo === sheep || demo === dog ? 'wide' : demo.field ? 'scene' : 'phone',
}))

const exercises = [
  {
    href: '/stacked-cards',
    name: 'Stacked Cards',
    icon: <path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5" />,
  },
  {
    href: '/css-transitions',
    name: 'CSS Transitions',
    icon: (
      <>
        <path d="M4 18C13 18 10 6 20 6" />
        <circle cx="4" cy="18" r="2" />
        <circle cx="20" cy="6" r="2" />
      </>
    ),
  },
  {
    href: '/keyframe-animations',
    name: 'Keyframe Animations',
    icon: <path d="m3 12 5.5-8 5.5 8-5.5 8L3 12Zm11-8 6 8-6 8" />,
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
        {gallery.map(({ slug, name, shape }, index) => (
          <a href={'/' + slug} className={styles.demo} data-shape={shape} key={slug}>
            <div className={styles.preview}>
              <Image
                src={`/previews/${slug}.jpg`}
                width={shape === 'wide' ? 1280 : 720}
                height={450}
                priority={index < 3}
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
          {exercises.map(({ href, name, icon }) => (
            <Link key={href} href={href}>
              <svg
                aria-hidden="true"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {icon}
              </svg>
              {name}
              <Arrow />
            </Link>
          ))}
        </nav>
      </section>
    </main>
  )
}
