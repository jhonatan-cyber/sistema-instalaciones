import {
  mobileModules,
  type MobileModuleId,
} from "../features/modules/module-view-model";

const menuSections = [
  {
    label: "INICIO",
    items: [
      {
        href: "/dashboard",
        label: "Resumen",
        icon: {
          ios: "square.grid.2x2.fill",
          android: "dashboard",
          web: "dashboard",
        },
      },
    ],
  },
  {
    label: "RECURSOS TÉCNICOS",
    items: [
      {
        href: "/learning",
        label: "Guías y glosario",
        icon: {
          ios: "book.closed.fill",
          android: "menu_book",
          web: "menu_book",
        },
      },
    ],
  },
  {
    label: "VENTAS Y CLIENTES",
    items: [
      {
        href: "/sales",
        label: "Ventas",
        icon: { ios: "chart.bar.fill", android: "bar_chart", web: "bar_chart" },
      },
      {
        href: "/quotations",
        label: "Cotizaciones",
        icon: {
          ios: "doc.text.fill",
          android: "request_quote",
          web: "request_quote",
        },
      },
      {
        href: "/clients",
        label: "Clientes",
        icon: { ios: "person.2.fill", android: "groups", web: "groups" },
      },
    ],
  },
  {
    label: "INVENTARIO Y CATÁLOGO",
    items: [
      {
        href: "/inventory",
        label: "Inventario",
        icon: {
          ios: "archivebox.fill",
          android: "warehouse",
          web: "warehouse",
        },
      },
      {
        href: "/categories",
        label: "Categorías",
        icon: {
          ios: "square.grid.3x3.fill",
          android: "category",
          web: "category",
        },
      },
      {
        href: "/brands",
        label: "Marcas",
        icon: { ios: "tag.fill", android: "sell", web: "sell" },
      },
      {
        href: "/purchases",
        label: "Compras",
        icon: {
          ios: "cart.fill",
          android: "shopping_cart",
          web: "shopping_cart",
        },
      },
      {
        href: "/suppliers",
        label: "Proveedores",
        icon: {
          ios: "shippingbox.fill",
          android: "local_shipping",
          web: "local_shipping",
        },
      },
    ],
  },
  {
    label: "FINANZAS",
    items: [
      {
        href: "/cash",
        label: "Caja",
        icon: {
          ios: "banknote.fill",
          android: "point_of_sale",
          web: "point_of_sale",
        },
      },
      {
        href: "/expenses",
        label: "Gastos",
        icon: {
          ios: "doc.text.fill",
          android: "receipt_long",
          web: "receipt_long",
        },
      },
    ],
  },
  {
    label: "ORGANIZACIÓN",
    items: [
      {
        href: "/branches",
        label: "Sucursales",
        icon: { ios: "building.2.fill", android: "store", web: "store" },
      },
      {
        href: "/team",
        label: "Usuarios",
        icon: { ios: "person.2.fill", android: "groups", web: "groups" },
      },
      {
        href: "/attendance",
        label: "Asistencia",
        icon: { ios: "clock.fill", android: "schedule", web: "schedule" },
      },
    ],
  },
  {
    label: "SEGURIDAD Y ACCESOS",
    items: [
      {
        href: "/roles",
        label: "Roles",
        icon: {
          ios: "person.badge.key.fill",
          android: "admin_panel_settings",
          web: "admin_panel_settings",
        },
      },
      {
        href: "/permissions",
        label: "Permisos",
        icon: { ios: "lock.shield.fill", android: "shield", web: "shield" },
      },
    ],
  },
  {
    label: "SISTEMA",
    items: [
      {
        href: "/notifications",
        label: "Notificaciones",
        icon: {
          ios: "bell.badge.fill",
          android: "notifications",
          web: "notifications",
        },
      },
      {
        href: "/sync",
        label: "Sincronización",
        icon: {
          ios: "arrow.triangle.2.circlepath",
          android: "sync",
          web: "sync",
        },
      },
    ],
  },
] as const;

export type MenuHref = (typeof menuSections)[number]["items"][number]["href"];

const drawerSectionOrder = [
  "INICIO",
  "RECURSOS TÉCNICOS",
  "VENTAS Y CLIENTES",
  "COMERCIO",
  "INVENTARIO Y CATÁLOGO",
  "INVENTARIO AVANZADO",
  "OPERACIONES Y FLOTA",
  "FINANZAS",
  "ANÁLISIS",
  "ORGANIZACIÓN",
  "PERSONAS",
  "SEGURIDAD Y ACCESOS",
  "SISTEMA",
] as const;

const moduleIcons = {
  commissions: { ios: "percent", android: "percent", web: "percent" },
  "store-orders": {
    ios: "bag.fill",
    android: "shopping_bag",
    web: "shopping_bag",
  },
  "store-quote-requests": {
    ios: "doc.text.fill",
    android: "request_quote",
    web: "request_quote",
  },
  installations: {
    ios: "wrench.and.screwdriver.fill",
    android: "home_repair_service",
    web: "home_repair_service",
  },
  "installation-kits": {
    ios: "shippingbox.fill",
    android: "inventory_2",
    web: "inventory_2",
  },
  vehicles: {
    ios: "car.fill",
    android: "directions_car",
    web: "directions_car",
  },
  "products-vehicles": {
    ios: "shippingbox.fill",
    android: "inventory_2",
    web: "inventory_2",
  },
  "inventory-transfers": {
    ios: "arrow.left.arrow.right",
    android: "swap_horiz",
    web: "swap_horiz",
  },
  "inventory-traceability": {
    ios: "barcode.viewfinder",
    android: "qr_code_scanner",
    web: "qr_code_scanner",
  },
  promotions: { ios: "tag.fill", android: "sell", web: "sell" },
  ads: { ios: "megaphone.fill", android: "campaign", web: "campaign" },
  withdrawals: {
    ios: "tray.and.arrow.down.fill",
    android: "outbox",
    web: "outbox",
  },
  "attendance-management": {
    ios: "clock.fill",
    android: "schedule",
    web: "schedule",
  },
  payrolls: {
    ios: "dollarsign.circle.fill",
    android: "payments",
    web: "payments",
  },
  reports: {
    ios: "chart.xyaxis.line",
    android: "query_stats",
    web: "query_stats",
  },
  reconciliation: {
    ios: "arrow.left.arrow.right",
    android: "compare_arrows",
    web: "compare_arrows",
  },
  "audit-events": {
    ios: "list.bullet.rectangle.fill",
    android: "history",
    web: "history",
  },
  "payroll-settings": {
    ios: "slider.horizontal.3",
    android: "tune",
    web: "tune",
  },
  "system-health": {
    ios: "heart.text.square.fill",
    android: "monitor_heart",
    web: "monitor_heart",
  },
  "operational-events": {
    ios: "waveform.path.ecg.rectangle.fill",
    android: "monitoring",
    web: "monitoring",
  },
} as const satisfies Record<
  MobileModuleId,
  { ios: string; android: string; web: string }
>;

const moduleMenuSections = Array.from(
  new Set(mobileModules.map((module) => module.group)),
).map((group) => ({
  label: group.toLocaleUpperCase(),
  items: mobileModules
    .filter((module) => module.group === group)
    .map((module) => ({
      href: `/modules/${module.id}`,
      label: module.title,
      icon: moduleIcons[module.id],
      moduleId: module.id,
    })),
}));
const sectionOrder = new Map(
  drawerSectionOrder.map((label, index) => [label, index]),
);
export const drawerSections = [...menuSections, ...moduleMenuSections].sort(
  (first, second) =>
    (sectionOrder.get(first.label as (typeof drawerSectionOrder)[number]) ??
      Infinity) -
    (sectionOrder.get(second.label as (typeof drawerSectionOrder)[number]) ??
      Infinity),
);
