import type { Metadata, Viewport } from 'next'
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
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=DM+Sans:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <MobileShell>{children}</MobileShell>
      </body>
    </html>
  )
}
