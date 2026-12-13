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
  Tags,
  Truck,
  UserCog,
  Users,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export interface NavigationItem {
  title: string;
  href: string;
  icon: LucideIcon;
  module?: string;
}

export interface NavigationSection {
  title: string;
  icon: LucideIcon;
  items: NavigationItem[];
}

export const navigationSections: NavigationSection[] = [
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
      { title: "Ventas", href: "/sales", icon: DollarSign, module: "sales" },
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

const taskGroups: Array<{ title: string; icon: LucideIcon; paths: string[] }> =
  [
    { title: "Inicio", icon: LayoutDashboard, paths: ["/dashboard"] },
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
    { title: "Contactos", icon: Users, paths: ["/clients", "/suppliers"] },
    {
      title: "Inventario",
      icon: Boxes,
      paths: [
        "/inventory",
        "/purchases",
        "/inventory/transfers",
        "/categories",
        "/brands",
        "/promotions",
        "/ads",
        "/withdrawals",
      ],
    },
    { title: "Finanzas", icon: Landmark, paths: ["/cash", "/expenses"] },
    { title: "Personal", icon: Calendar, paths: ["/attendance", "/payrolls"] },
    { title: "Análisis", icon: BarChart3, paths: ["/reports"] },
    {
      title: "Administración",
      icon: Settings2,
      paths: ["/branches", "/users", "/roles", "/permissions"],
    },
  ];

const allNavigationItems = navigationSections.flatMap(
  (section) => section.items,
);

export const taskNavigationSections: NavigationSection[] = taskGroups.map(
  (group) => ({
    title: group.title,
    icon: group.icon,
    items: group.paths.flatMap((path) =>
      allNavigationItems.filter((item) => item.href === path),
    ),
  }),
);
