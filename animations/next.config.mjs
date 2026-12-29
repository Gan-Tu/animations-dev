import { demos, studies } from './pocket-objects/catalog.mjs'

/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    // Full-screen players live in their own documents, isolated from Tailwind.
    return [...demos, ...studies].map(({ slug }) => ({
      source: '/' + slug,
      destination: '/pocket-objects/' + slug + '.html',
    }))
  },
}

export default nextConfig
