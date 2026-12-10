"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { BadgePercent, Home, ShoppingCart, Tags, Shapes } from "lucide-react"
import { useCartStore } from "@/lib/store/cart-store"

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function MobileBottomNav() {
  const pathname = usePathname()
  const itemCount = useCartStore((state) => state.items.reduce((count, item) => count + item.quantity, 0))

  const links = [
    { href: "/categories", label: "Categorías", icon: Shapes },
    { href: "/brands", label: "Marcas", icon: Tags },
    { href: "/", label: "Inicio", icon: Home },
    { href: "/promotions", label: "Promos", icon: BadgePercent },
    { href: "/cart", label: "Carrito", icon: ShoppingCart, badge: itemCount },
  ]

  return (
    <nav
      className="store-surface fixed inset-x-0 bottom-0 z-[70] border-t border-border/80 bg-background/95 lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Navegación inferior"
    >
      <ul className="mx-auto grid h-16 max-w-3xl grid-cols-5 px-2">
        {links.map((link) => {
          const active = isActive(pathname, link.href)
          const Icon = link.icon

          return (
            <li key={link.href} className="flex items-center justify-center">
              <Link
                href={link.href}
                className={`relative flex w-full flex-col items-center justify-center gap-1 rounded-lg py-2 text-xs font-medium transition ${
                  active ? "text-primary" : "text-muted-foreground"
                }`}
                aria-current={active ? "page" : undefined}
              >
                <Icon className={`h-5 w-5 ${active ? "text-primary" : ""}`} />
                <span>{link.label}</span>

                {"badge" in link && typeof link.badge === "number" && link.badge > 0 ? (
                  <span className="absolute right-2 top-0 min-w-5 rounded-full bg-primary px-1.5 text-center text-xs font-bold text-primary-foreground">
                    {link.badge > 99 ? "99+" : String(link.badge)}
                  </span>
                ) : null}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

