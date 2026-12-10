"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

const HERO_IMAGES = [
  "/img/hero/1.webp",
  "/img/hero/1.1.webp",
  "/img/hero/2.webp",
  "/img/hero/2.2.webp",
  "/img/hero/3.webp",
  "/img/hero/3.3.webp",
  "/img/hero/4.webp",
  "/img/hero/4.4.webp",
  "/img/hero/5.webp",
  "/img/hero/5.5.webp",
  "/img/hero/6.webp",
] as const

const SLIDE_DURATION = 6000
const TRANSITION_DURATION = 1000
const HERO_TITLE = "Encuentra equipos para tu instalación"
const HERO_DESCRIPTION = "Cámaras, grabadores, kits de seguridad y accesorios para videovigilancia."

function AnimatedText({
  text,
  delayStep,
  delayOffset = 0,
}: {
  text: string
  delayStep: number
  delayOffset?: number
}) {
  return (
    <span aria-hidden="true">
      {Array.from(text).map((character, index) =>
        character === " " ? (
          " "
        ) : (
          <span
            key={`${index}-${character}`}
            className="hero-letter"
            style={{ animationDelay: `${delayOffset + index * delayStep}ms` }}
          >
            {character}
          </span>
        ),
      )}
    </span>
  )
}

export function VideoHero({ catalogHref = "/catalog" }: { catalogHref?: string }) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [nextIndex, setNextIndex] = useState(1)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const transitionTimeoutRef = useRef<number | null>(null)

  useEffect(() => {
    const interval = window.setInterval(() => {
      setIsTransitioning(true)
      transitionTimeoutRef.current = window.setTimeout(() => {
        setCurrentIndex((c) => (c + 1) % HERO_IMAGES.length)
        setNextIndex((n) => (n + 1) % HERO_IMAGES.length)
        setIsTransitioning(false)
        transitionTimeoutRef.current = null
      }, TRANSITION_DURATION)
    }, SLIDE_DURATION)

    return () => window.clearInterval(interval)
  }, [])

  useEffect(
    () => () => {
      if (transitionTimeoutRef.current !== null) {
        window.clearTimeout(transitionTimeoutRef.current)
      }
    },
    [],
  )

  const currentImage = HERO_IMAGES[currentIndex] ?? "/img/hero/1.webp"
  const nextImage = HERO_IMAGES[nextIndex] ?? "/img/hero/1.webp"

  return (
    <section
      aria-label="Imágenes destacadas"
      className="relative isolate h-[320px] w-full overflow-hidden bg-muted sm:h-[380px] lg:h-[440px]"
    >
      <div id="home-hero-slideshow" aria-hidden="true" className="absolute inset-0">
        <Image
          key={`current-${currentIndex}`}
          data-hero-layer="current"
          data-hero-image-index={currentIndex}
          src={currentImage}
          alt=""
          fill
          loading="eager"
          sizes="100vw"
          className={`object-cover object-center transition-opacity duration-1000 ease-in-out motion-reduce:transition-none ${
            isTransitioning ? "opacity-0" : "opacity-100"
          }`}
        />
        <Image
          key={`next-${nextIndex}`}
          data-hero-layer="next"
          data-hero-image-index={nextIndex}
          src={nextImage}
          alt=""
          fill
          loading="eager"
          sizes="100vw"
          className={`object-cover object-center transition-opacity duration-1000 ease-in-out motion-reduce:transition-none ${
            isTransitioning ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>

      <div className="pointer-events-none absolute inset-0 z-[1] flex items-center bg-black/55 px-5 py-7 text-white sm:px-8 lg:px-16">
        <div className="pointer-events-auto max-w-3xl">
          <h1 className="font-display text-4xl font-semibold leading-[0.98] tracking-[-0.02em] text-white sm:text-5xl lg:text-6xl">
            <AnimatedText text={HERO_TITLE} delayStep={14} />
            <span className="sr-only">{HERO_TITLE}</span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-white/90 sm:text-base">
            <AnimatedText
              text={HERO_DESCRIPTION}
              delayStep={7}
              delayOffset={(HERO_TITLE.length - 1) * 14 + 220}
            />
            <span className="sr-only">{HERO_DESCRIPTION}</span>
          </p>
          <Link
            href={catalogHref}
            className="mt-5 inline-flex w-fit items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-bold text-primary-foreground transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Ver catálogo completo
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  )
}
