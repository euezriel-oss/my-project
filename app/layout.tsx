import type { Metadata, Viewport } from 'next'
import { Rethink_Sans } from 'next/font/google'
import './globals.css'

const rethink = Rethink_Sans({
  subsets: ['latin'],
  variable: '--font-rethink',
  display: 'swap',
  weight: ['400', '500', '700'],
})

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: {
    default: 'eventguru | E.L.A. Wedding & Event Decors',
    template: '%s | eventguru',
  },
  description: 'Personally coordinated weddings and milestone events in Bacolod City.',
  openGraph: {
    siteName: 'eventguru',
    locale: 'en_PH',
    type: 'website',
    images: ['/images/gallery/long-banquet-table-tall-florals-candelabra.jpg'],
  },
}

export const viewport: Viewport = {
  themeColor: '#F7F3EC',
  colorScheme: 'light',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={rethink.variable} data-radius="soft">
      <body className={`bg-[#F7F3EC] text-[#2A2622] font-sans antialiased`}>
        {children}
      </body>
    </html>
  )
}
