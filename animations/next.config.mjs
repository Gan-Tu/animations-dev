import { demos, studies } from './pocket-objects/catalog.mjs'

const routes = (scenes, player) => scenes.map(({ slug }) => ({
  source: '/' + slug,
  destination: '/pocket-objects/' + player + '.html',
}))

/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    // Full-screen players live in their own documents, isolated from Tailwind.
    return [...routes(demos, 'index'), ...routes(studies, 'studies')]
  },
}

export default nextConfig
