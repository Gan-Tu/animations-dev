import { demos } from './pocket-objects/catalog.mjs'

/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    // Each URL opens the same player in its own document, isolated from Tailwind.
    return demos.map(({ slug }) => ({
      source: '/' + slug,
      destination: '/pocket-objects/index.html',
    }))
  },
}

export default nextConfig
