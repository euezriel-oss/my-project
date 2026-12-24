'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Pause, Play } from 'lucide-react'
import { Wordmark } from '@/components/Wordmark'
import { EditorialImage } from '@/components/EditorialImage'
import {
  initialMotionPaused,
  readStoredMotionPaused,
  reducedMotionMediaQuery,
  writeStoredMotionPaused,
} from '@/lib/motion-preference'

export function HeroSection() {
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    setPaused(initialMotionPaused())

    const media = reducedMotionMediaQuery()
    if (!media) return
    const handleChange = () => {
      setPaused(readStoredMotionPaused() ?? media.matches)
    }
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [])

  function toggleMotion() {
    setPaused((current) => {
      const next = !current
      writeStoredMotionPaused(next)
      return next
    })
  }

  return (
    <section className={`eg-hero eg-hero--split${paused ? ' eg-hero--paused' : ''}`} aria-labelledby="landing-title">
      {/* Full-bleed photographic background on the right */}
      <div className="eg-hero-photo" aria-hidden="true">
        <EditorialImage
          src="/images/gallery/long-banquet-table-tall-florals-candelabra.jpg"
          alt="Elegant banquet table with tall floral centerpieces and crystal candelabra"
          fill
          priority
          className="eg-hero-photo-img"
          sizes="100vw"
          style={{ objectFit: 'cover', objectPosition: 'center' }}
        />
      </div>

      <button
        type="button"
        className="eg-motion-toggle"
        onClick={toggleMotion}
        aria-pressed={paused}
        aria-label={paused ? 'Resume background animation' : 'Pause background animation'}
        title={paused ? 'Resume background animation' : 'Pause background animation'}
      >
        {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
      </button>

      <div className="eg-hero-content">
        <h1 id="landing-title" className="eg-hero-title">
          <Wordmark size="lg" animate />
        </h1>
        <p className="eg-hero-copy">
          Personally coordinated weddings and milestone events, beautifully styled by Mr. E in Bacolod City.
        </p>
        <div className="eg-hero-actions">
          <Link href="/register" className="eg-button eg-button--solid">
            Book your event <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
          <Link href="/packages" className="eg-button eg-button--secondary">
            See packages
          </Link>
        </div>
      </div>
    </section>
  )
}
