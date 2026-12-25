import type { Metadata, Viewport } from 'next'
// Fonts are served from our own site: the Content-Security-Policy blocks Google Fonts.
import '@fontsource/syne/400.css'
import '@fontsource/syne/500.css'
import '@fontsource/syne/600.css'
import '@fontsource/syne/700.css'
import '@fontsource/syne/800.css'
import '@fontsource/dm-sans/300.css'
import '@fontsource/dm-sans/400.css'
import '@fontsource/dm-sans/500.css'
import '@fontsource/dm-sans/600.css'
import './globals.css'
import MobileShell from '@/components/MobileShell'

export const metadata: Metadata = {
  title: "TauraNesu — Zimbabwe's Premium Automotive Marketplace",
  description: "Browse verified dealers. Sell your car fast. Zimbabwe's trusted automotive marketplace.",
  applicationName: 'TauraNesu',
  // Lets "Add to Home Screen" open the site full-screen, like an app (iOS).
  appleWebApp: {
    capable: true,
    title: 'TauraNesu',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: [
      { url: '/brand/tauranesu-icon.svg', type: 'image/svg+xml' },
      { url: '/pwa-icon?size=64', sizes: '64x64', type: 'image/png' },
    ],
    apple: [{ url: '/pwa-icon?size=180', sizes: '180x180', type: 'image/png' }],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Lets the app draw under the notch / home bar; the shell pads for it.
  viewportFit: 'cover',
  themeColor: '#0F172A',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <MobileShell>{children}</MobileShell>
      </body>
    </html>
  )
}
