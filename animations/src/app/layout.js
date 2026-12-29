import { Geist, Geist_Mono } from 'next/font/google'
import { shareMetadata } from '../../share.mjs'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata = {
  ...shareMetadata(
    '/',
    'Animations',
    'An interactive collection of WebGL, Canvas and CSS animation experiments by Gan Tu.'
  ),
  icons: { apple: '/apple-touch-icon.png' },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <div className="min-h-lvh place-content-center">
          <div className="flex justify-center">{children}</div>
        </div>
      </body>
    </html>
  )
}
