// Share URLs must be absolute even when the page is opened via a Vercel alias.
const origin = 'https://animation.gan.dev'

export function shareMetadata(path, name, description) {
  const slug = path.split('/').pop() || 'gallery'
  const url = origin + path
  const image = {
    url: origin + '/share/' + slug + '.jpg',
    width: 1200,
    height: 630,
    type: 'image/jpeg',
    alt: name,
  }
  return {
    title: path === '/' ? 'Animations · Gan Tu' : name + ' · Animations',
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      siteName: 'Animations by Gan Tu',
      title: name,
      description,
      url,
      images: [image],
    },
    twitter: { card: 'summary_large_image', title: name, description, images: [image] },
  }
}
