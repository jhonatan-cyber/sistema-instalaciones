"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  ArrowLeftRight,
  BarChart3,
  BadgePercent,
  Boxes,
  Briefcase,
  Building,
  Calendar,
  
  
  ClipboardList,
  CreditCard,
  DollarSign,
  FileBarChart,
  FileText,
  Landmark,
  LayoutDashboard,
  Megaphone,
  Package,
  QrCode,
  Receipt,
  Settings2,
  Shield,
  ShoppingCart,
  Search,
  Tags,
  Truck,
  UserCog,
  Users,
  Wallet,
  Wrench,
  X,
  Star,
  type LucideIcon,
} from "lucide-react";
import {
  APPEARANCE_SETTINGS_EVENT,
  DEFAULT_APPEARANCE_SETTINGS,
  loadAppearanceSettings,
  type AppearanceSettings,
} from "@/lib/appearance-settings";

interface NavigationItem {
  title: string;
  href: string;
  icon: LucideIcon;
  module?: string;
}

interface NavigationSection {
  title: string;
  icon: LucideIcon;
  items: NavigationItem[];
}

const navigationSections: NavigationSection[] = [
  {
    title: "General",
    icon: LayoutDashboard,
    items: [
      {
        title: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
        module: "dashboard",
      },
    ],
  },
  {
    title: "Comercial",
    icon: Briefcase,
    items: [
      {
        title: "Ventas",
        href: "/sales",
        icon: DollarSign,
        module: "sales",
      },
      {
        title: "Cotizaciones",
        href: "/quotations",
        icon: FileText,
        module: "quotations",
      },
      {
        title: "Pedidos web",
        href: "/store-orders",
        icon: QrCode,
        module: "sales",
      },
      {
        title: "Comisiones",
        href: "/commissions",
        icon: Receipt,
        module: "commissions",
      },
    ],
  },
  {
    title: "Operaciones",
    icon: ClipboardList,
    items: [
      {
        title: "Instalaciones",
        href: "/installations",
        icon: Wrench,
        module: "installations",
      },
      {
        title: "Kits de instalación",
        href: "/installation-kits",
        icon: Package,
        module: "installation_kits",
      },
      {
        title: "Vehículos",
        href: "/vehicles",
        icon: Truck,
        module: "vehiculos",
      },
    ],
  },
  {
    title: "Inventario",
    icon: Boxes,
    items: [
      {
        title: "Compras",
        href: "/purchases",
        icon: ShoppingCart,
        module: "purchases",
      },
      {
        title: "Inventario",
        href: "/inventory",
        icon: Package,
        module: "inventory",
      },
      {
        title: "Transferencias",
        href: "/inventory/transfers",
        icon: ArrowLeftRight,
        module: "inventory",
      },
      {
        title: "Promociones",
        href: "/promotions",
        icon: BadgePercent,
        module: "inventory",
      },
      {
        title: "Publicidad",
        href: "/ads",
        icon: Megaphone,
        module: "inventory",
      },
      {
        title: "Retiros de Productos",
        href: "/withdrawals",
        icon: FileText,
        module: "withdrawals",
      },
      {
        title: "Categorías",
        href: "/categories",
        icon: Tags,
        module: "categories",
      },
      {
        title: "Marcas",
        href: "/brands",
        icon: Shield,
        module: "brands",
      },
    ],
  },
  {
    title: "Finanzas",
    icon: Landmark,
    items: [
      {
        title: "Caja Diaria",
        href: "/cash",
        icon: Wallet,
        module: "cash",
      },
      {
        title: "Gastos",
        href: "/expenses",
        icon: CreditCard,
        module: "expenses",
      },
    ],
  },
  {
    title: "Personas",
    icon: Users,
    items: [
      {
        title: "Asistencia",
        href: "/attendance",
        icon: Calendar,
        module: "attendance",
      },
      {
        title: "Planillas",
        href: "/payrolls",
        icon: FileBarChart,
        module: "payrolls",
      },
      {
        title: "Clientes",
        href: "/clients",
        icon: Users,
        module: "clients",
      },
      {
        title: "Proveedores",
        href: "/suppliers",
        icon: Truck,
        module: "suppliers",
      },
    ],
  },
  {
    title: "Configuración",
    icon: Settings2,
    items: [
      {
        title: "Sucursales",
        href: "/branches",
        icon: Building,
        module: "branches",
      },
      {
        title: "Usuarios",
        href: "/users",
        icon: UserCog,
        module: "users",
      },
      {
        title: "Roles",
        href: "/roles",
        icon: Shield,
        module: "roles",
      },
      {
        title: "Permisos",
        href: "/permissions",
        icon: UserCog,
        module: "permissions",
      },
    ],
  },
  {
    title: "Reportes",
    icon: BarChart3,
    items: [
      {
        title: "Reportes",
        href: "/reports",
        icon: BarChart3,
        module: "reports",
      },
    ],
  },
];

const TASK_GROUPS: Array<{ title: string; icon: LucideIcon; paths: string[] }> = [
  {
    title: "Inicio",
    icon: LayoutDashboard,
    paths: ["/dashboard"],
  },
  {
    title: "Comercial",
    icon: Briefcase,
    paths: ["/sales", "/quotations", "/store-orders", "/commissions"],
  },
  {
    title: "Operaciones",
    icon: ClipboardList,
    paths: ["/installations", "/installation-kits", "/vehicles"],
  },
  {
    title: "Contactos",
    icon: Users,
    paths: ["/clients", "/suppliers"],
  },
  {
    title: "Inventario",
    icon: Boxes,
    paths: ["/inventory", "/purchases", "/inventory/transfers", "/categories", "/brands", "/promotions", "/ads", "/withdrawals"],
  },
  {
    title: "Finanzas",
    icon: Landmark,
    paths: ["/cash", "/expenses"],
  },
  {
    title: "Personal",
    icon: Calendar,
    paths: ["/attendance", "/payrolls"],
  },
  {
    title: "Análisis",
    icon: BarChart3,
    paths: ["/reports"],
  },
  {
    title: "Administración",
    icon: Settings2,
    paths: ["/branches", "/users", "/roles", "/permissions"],
  },
];

const allNavigationItems = navigationSections.flatMap((section) => section.items);
const taskNavigationSections: NavigationSection[] = TASK_GROUPS.map((group) => ({
  title: group.title,
  icon: group.icon,
  items: group.paths.flatMap((path) =>
    allNavigationItems.filter((item) => item.href === path),
  ),
}));

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  collapsed?: boolean;
  setCollapsed?: (v: boolean) => void;
}

export function Sidebar({ isOpen, setIsOpen, collapsed: collapsedProp, setCollapsed: setCollapsedProp }: SidebarProps) {
  const pathname = usePathname();
  const { hasPermission } = useAuth();
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const collapsed = typeof collapsedProp === "boolean" ? collapsedProp : internalCollapsed;
  const setCollapsed = setCollapsedProp ?? setInternalCollapsed;
  const [moduleSearch, setModuleSearch] = useState("");
  const [favoritePaths, setFavoritePaths] = useState<string[]>([]);

  useEffect(() => {
    try {
      setFavoritePaths(JSON.parse(localStorage.getItem("somme:navigation-favorites") || "[]"));
    } catch {
      setFavoritePaths([]);
    }
  }, []);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCollapsed(false);
        setIsOpen(true);
        requestAnimationFrame(() => document.getElementById("module-search")?.focus());
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [setCollapsed, setIsOpen]);

  const toggleFavorite = (href: string) => {
    setFavoritePaths((current) => {
      const next = current.includes(href)
        ? current.filter((path) => path !== href)
        : [...current, href];
      localStorage.setItem("somme:navigation-favorites", JSON.stringify(next));
      return next;
    });
  };

  useEffect(() => {
    const applyCollapsedState = (settings: AppearanceSettings) => {
      setCollapsed(settings.sidebarCollapsed)
    }

    applyCollapsedState(loadAppearanceSettings())

    const handleAppearanceUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<AppearanceSettings>
      applyCollapsedState(customEvent.detail ?? DEFAULT_APPEARANCE_SETTINGS)
    }

    window.addEventListener(APPEARANCE_SETTINGS_EVENT, handleAppearanceUpdate)
    return () => {
      window.removeEventListener(APPEARANCE_SETTINGS_EVENT, handleAppearanceUpdate)
    }
  }, [])

  const visibleSections = taskNavigationSections
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (item) => !item.module || hasPermission(item.module, "view"),
      ),
    }))
    .filter((section) => section.items.length > 0);

  const favoriteItems = visibleSections
    .flatMap((section) => section.items)
    .filter((item, index, items) =>
      favoritePaths.includes(item.href) &&
      items.findIndex((candidate) => candidate.href === item.href) === index,
    );
  const sectionsWithFavorites = favoriteItems.length > 0
    ? [{ title: "Favoritos", icon: Star, items: favoriteItems }, ...visibleSections]
    : visibleSections;

  const normalizedSearch = moduleSearch.trim().toLowerCase();
  const filteredSections = sectionsWithFavorites
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => {
        if (!normalizedSearch) return true;
        return (
          item.title.toLowerCase().includes(normalizedSearch) ||
          section.title.toLowerCase().includes(normalizedSearch)
        );
      }),
    }))
    .filter((section) => section.items.length > 0);

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Cerrar menú"
          className="fixed inset-0 z-45 bg-black/60 backdrop-blur-sm md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside
        className={cn(
          "fixed z-50 transform border border-border/60 bg-card/95 shadow-2xl backdrop-blur transition-[width,transform] duration-300 ease-out supports-[backdrop-filter]:bg-card/90 md:sticky md:inset-y-4 md:left-4 md:z-40 md:h-[calc(100vh-2rem)] md:rounded-3xl motion-reduce:transition-none",
          isOpen
            ? "inset-y-0 left-0 w-[82vw] max-w-[320px] rounded-r-3xl"
            : "-translate-x-full",
          "md:translate-x-0",
          collapsed ? "md:w-[88px]" : "md:w-[292px]",
        )}
      >
        <div className="flex h-full flex-col md:h-[calc(100vh-2rem)]">
          <div className="border-b border-border/70 px-4 py-4">
            <div
              className={cn(
                "flex items-center justify-between gap-3",
                collapsed && "justify-center",
              )}
            >
              <div
                className={cn(
                  "flex min-w-0 items-center gap-3",
                  collapsed && "justify-center",
                )}
              >
                <Image
                  src="/img/logo.webp"
                  alt="Logo SENTRIX"
                  width={44}
                  height={44}
                  className="h-11 w-11 shrink-0 rounded-2xl bg-black object-contain shadow-sm"
                />
                {!collapsed && (
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      SENTRIX
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      Panel operativo
                    </p>
                  </div>
                )}
              </div>

              {!collapsed && (
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-xl md:hidden"
                    onClick={() => setIsOpen(false)}
                    aria-label="Cerrar menú"
                  >
                    <X size={20} aria-hidden="true" />
                  </Button>
                </div>
              )}
            </div>

            {/* Collapse/expand controlled from AppHeader */}
          </div>

          <div className="flex flex-1 min-h-0 flex-col overflow-hidden">
            {!collapsed && (
              <div className="px-3 pb-4 pt-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="module-search"
                    name="module-search"
                    aria-label="Buscar módulo"
                    autoComplete="off"
                    type="search"
                    value={moduleSearch}
                    onChange={(event) => setModuleSearch(event.target.value)}
                    placeholder="Buscar módulo…"
                    className="h-10 rounded-2xl border-border/70 bg-background/80 pl-9"
                  />
                </div>
              </div>
            )}

            <ScrollArea className={cn("flex-1 min-h-0", !collapsed && "pb-4")}>
              <TooltipProvider delayDuration={0}>
                <nav className="space-y-5 px-3">
                  {filteredSections.map((section) => {
                    const SectionIcon = section.icon;

                    return (
                      <div key={section.title}>
                        {!collapsed ? (
                          <div className="px-2 pb-2">
                            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                              <SectionIcon size={14} />
                              <span>{section.title}</span>
                            </div>
                          </div>
                        ) : (
                          <div className="flex justify-center pb-2 text-muted-foreground">
                            <SectionIcon size={16} />
                          </div>
                        )}

                        <div className={cn("space-y-1", collapsed && "space-y-2")}>
                          {section.items.map((item) => {
                            const isActive =
                              pathname === item.href ||
                              (item.href !== "/dashboard" &&
                                pathname.startsWith(`${item.href}/`));
                            const Icon = item.icon;

                            const button = (
                              <div key={item.href} className="group relative flex items-center">
                              <Button
                                asChild
                                variant="ghost"
                                className={cn(
                                  "relative h-10 w-full rounded-2xl transition-[background-color,color,box-shadow] duration-200 motion-reduce:transition-none",
                                  collapsed
                                    ? "justify-center px-0"
                                    : "justify-start gap-3 px-3",
                                  isActive
                                    ? "bg-primary/10 font-medium text-primary shadow-sm hover:bg-primary/10"
                                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                                )}
                              >
                                <Link href={item.href} onClick={() => setIsOpen(false)}>
                                {isActive && !collapsed && (
                                  <span className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-primary" />
                                )}
                                <Icon size={18} />
                                {!collapsed && (
                                  <span className="truncate text-sm">
                                    {item.title}
                                  </span>
                                )}
                                </Link>
                              </Button>
                              {!collapsed && (
                                <button
                                  type="button"
                                  aria-label={favoritePaths.includes(item.href) ? `Quitar ${item.title} de favoritos` : `Agregar ${item.title} a favoritos`}
                                  aria-pressed={favoritePaths.includes(item.href)}
                                  onClick={() => toggleFavorite(item.href)}
                                  className="absolute right-2 rounded-lg p-1 text-muted-foreground opacity-0 transition-opacity hover:text-amber-500 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100"
                                >
                                  <Star className={cn("h-4 w-4", favoritePaths.includes(item.href) && "fill-amber-400 text-amber-500 opacity-100")} aria-hidden="true" />
                                </button>
                              )}
                              </div>
                            );

                            if (collapsed) {
                              return (
                                <Tooltip key={item.href}>
                                  <TooltipTrigger asChild>{button}</TooltipTrigger>
                                  <TooltipContent side="right">
                                    <p>{item.title}</p>
                                  </TooltipContent>
                                </Tooltip>
                              );
                            }

                            return button;
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {filteredSections.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-border/70 bg-muted/30 px-4 py-6 text-center">
                      <p className="text-sm font-medium text-foreground">
                        No se encontraron modulos
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Prueba con otro nombre de modulo.
                      </p>
                    </div>
                  )}
                </nav>
              </TooltipProvider>
            </ScrollArea>
          </div>
        </div>
      </aside>
    </>
  );
}
