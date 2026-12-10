import Image from "next/image"
import Link from "next/link"
import type { Brand } from "@/lib/types"

interface BrandsCarouselProps {
  brands: Brand[]
}

export function BrandsCarousel({ brands }: BrandsCarouselProps) {
  const activeBrands = brands.filter(
    (brand): brand is Brand & { logo: string } => brand.active && Boolean(brand.logo?.trim()),
  )
  const shouldMarquee = activeBrands.length > 1

  if (activeBrands.length === 0) return null

  const renderBrandGroup = (isClone = false) => (
    <ul
      aria-hidden={isClone}
      className={`store-marquee__group flex w-max shrink-0 justify-between gap-2 pr-2 ${isClone ? "pointer-events-none" : ""}`}
    >
      {activeBrands.map((brand) => (
        <li key={brand.id} className="shrink-0">
          <Link
            href={`/brands/${encodeURIComponent(brand.id)}`}
            aria-label={`Ver productos de ${brand.name}`}
            tabIndex={isClone ? -1 : undefined}
            className="relative block h-14 w-28 shrink-0 overflow-hidden rounded-lg border border-border bg-white transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:h-16 sm:w-32"
          >
            <Image
              src={brand.logo}
              alt={brand.name}
              fill
              sizes="(min-width: 640px) 128px, 112px"
              className="object-cover"
              unoptimized
            />
          </Link>
        </li>
      ))}
    </ul>
  )

  return (
    <section data-tour="brands-carousel" className="mb-4">
      <nav
        aria-label="Marcas disponibles"
        className={`-mx-4 px-4 ${shouldMarquee ? "store-marquee overflow-hidden" : "overflow-x-auto"}`}
      >
        <div className={shouldMarquee ? "store-marquee__track flex w-max" : "flex w-max"}>
          {renderBrandGroup()}
          {shouldMarquee && renderBrandGroup(true)}
        </div>
      </nav>
    </section>
  )
}
