'use client'

import { useEffect, useState } from 'react'
import { Star } from 'lucide-react'

interface PublicRating {
  id: string
  score: number
  comment: string | null
  clientName: string
  eventType: string
}

export function PublicRatings() {
  const [ratings, setRatings] = useState<PublicRating[]>([])
  const [average, setAverage] = useState(0)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/ratings', { cache: 'no-store', signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!data) return
        setRatings(Array.isArray(data.ratings) ? data.ratings : [])
        setAverage(Number(data.average) || 0)
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setRatings([])
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoaded(true)
      })
    return () => controller.abort()
  }, [])

  if (!loaded || ratings.length === 0) return null

  return (
    <section className="soft-fade bg-[#F7F3EC] px-4 py-16 sm:px-6 lg:px-8 lg:py-24" aria-labelledby="client-stories-title">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#7A4A2C]">Client stories</p>
          <h2 id="client-stories-title" className="mt-3 font-bold text-3xl sm:text-4xl tracking-tight text-[#2A2622]">
            Celebrations, in their words
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-[#4A443C]">
            {ratings.length >= 3
              ? `${average.toFixed(1)} out of 5 from ${ratings.length} published reviews.`
              : `${ratings.length} published ${ratings.length === 1 ? 'review' : 'reviews'} from clients who chose to share their experience.`}
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {ratings.slice(0, 6).map((rating) => (
            <article key={rating.id} className="flex h-full flex-col rounded-[2rem] border border-[#D9D0C4] bg-[#F7F3EC] p-6">
              <div className="flex gap-1 text-[#7A4A2C]" role="img" aria-label={`${rating.score} out of 5 stars`}>
                {Array.from({ length: 5 }, (_, index) => (
                  <Star key={index} aria-hidden="true" className={`h-5 w-5 ${index < rating.score ? 'fill-current text-[#7A4A2C]' : 'fill-transparent text-[#D9D0C4]'}`} />
                ))}
              </div>
              {rating.comment && <blockquote className="mt-5 flex-1 whitespace-pre-wrap leading-relaxed text-[#2A2622]">“{rating.comment}”</blockquote>}
              <footer className="mt-6 border-t border-[#D9D0C4] pt-4">
                <p className="font-semibold text-[#2A2622]">{rating.clientName}</p>
                <p className="mt-1 text-sm text-[#4A443C]">{rating.eventType}</p>
              </footer>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
