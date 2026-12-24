import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react'

type Size = 'sm' | 'md' | 'lg'

type WordmarkProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  size?: Size
  animate?: boolean
}

const letterGroups = [
  { letters: 'ev', color: '#7A4A2C' },
  { letters: 'e', color: '#7A4A2C' },
  { letters: 'nt', color: '#7A4A2C' },
  { letters: 'guru', color: '#7A4A2C' },
]

function lettersFor() {
  return letterGroups.flatMap(({ letters: group, ...colors }) =>
    Array.from(group, (letter) => ({ letter, color: colors.color })),
  )
}

export const Wordmark = forwardRef<HTMLSpanElement, WordmarkProps>(
  ({ size = 'md', animate = false, className = '', ...props }, ref) => (
    <span
      ref={ref}
      className={`eg-wordmark eg-wordmark--${size}${animate ? ' eg-wordmark--animate' : ''}${className ? ` ${className}` : ''}`}
      translate="no"
      {...props}
    >
      <span className="eg-wordmark-tagline" aria-hidden="true">
        <span>E.L.A. WEDDING</span>
        <span>&amp; EVENT DECORS</span>
      </span>
      {' '}
      <span className="eg-wordmark-letters" role="img" aria-label="eventguru">
        {lettersFor().map(({ letter, color }, index) => (
          <span
            key={`${letter}-${index}`}
            className="eg-wordmark-letter"
            aria-hidden="true"
            style={{ color, '--eg-letter-index': index } as CSSProperties}
          >
            {letter}
          </span>
        ))}
      </span>
    </span>
  ),
)

Wordmark.displayName = 'Wordmark'
