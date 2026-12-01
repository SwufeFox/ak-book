import { AkHero } from '@swufefox/ak-ui-react'
import type { ReactNode } from 'react'

export interface BookHeroProps {
  title: ReactNode
  subtitle?: ReactNode
  description: ReactNode
  eyebrow?: ReactNode
  edition?: ReactNode
  authors?: readonly string[]
  coverImage?: string
  coverAlt?: string
  actions?: ReactNode
  meta?: ReactNode
  titleAs?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  className?: string
}

export function BookHero({
  title,
  subtitle,
  description,
  eyebrow,
  edition,
  authors,
  coverImage,
  coverAlt,
  actions,
  meta,
  titleAs = 'h1',
  className,
}: BookHeroProps) {
  const eyebrowNode = (
    <span className="book-hero__eyebrow">
      {eyebrow ? <span>{eyebrow}</span> : null}
      {edition ? <span className="book-hero__edition">{edition}</span> : null}
    </span>
  )

  return (
    <div className={className ? `book-hero ${className}` : 'book-hero'}>
      <AkHero
        className="book-hero__card"
        eyebrow={eyebrowNode}
        title={title}
        titleAs={titleAs}
        description={
          <>
            {subtitle ? <span className="book-hero__subtitle">{subtitle}</span> : null}
            <span className="book-hero__blurb">{description}</span>
            {authors && authors.length > 0 ? (
              <span className="book-hero__authors">{authors.join(' · ')}</span>
            ) : null}
            {actions ? <span className="book-hero__actions">{actions}</span> : null}
            {meta ? <span className="book-hero__meta">{meta}</span> : null}
          </>
        }
        side={false}
        bar={false}
      />
      {coverImage ? (
        <figure className="book-hero__cover">
          <img src={coverImage} alt={coverAlt ?? ''} />
        </figure>
      ) : null}
    </div>
  )
}
