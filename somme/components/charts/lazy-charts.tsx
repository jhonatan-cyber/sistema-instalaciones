"use client"

import dynamic from "next/dynamic"
import { Suspense, type ComponentProps } from "react"
import { BarChart as BarChartCmp, LineChart as LineChartCmp, PieChart as PieChartCmp, AreaChart as AreaChartCmp } from "recharts"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

// Chart components with lazy loading
const BarChart = dynamic(
  () => import("recharts").then((mod) => mod.BarChart),
  { 
    loading: () => <Skeleton className="h-64 w-full" />,
    ssr: false 
  }
)

const LineChart = dynamic(
  () => import("recharts").then((mod) => mod.LineChart),
  { 
    loading: () => <Skeleton className="h-64 w-full" />,
    ssr: false 
  }
)

const PieChart = dynamic(
  () => import("recharts").then((mod) => mod.PieChart),
  { 
    loading: () => <Skeleton className="h-64 w-full" />,
    ssr: false 
  }
)

const AreaChart = dynamic(
  () => import("recharts").then((mod) => mod.AreaChart),
  { 
    loading: () => <Skeleton className="h-64 w-full" />,
    ssr: false 
  }
)

// Individual chart components
export const LazyBarChart = ({ children, ...props }: ComponentProps<typeof BarChartCmp>) => (
  <Suspense fallback={<Skeleton className="h-64 w-full" />}>
    <BarChart {...props}>{children}</BarChart>
  </Suspense>
)

export const LazyLineChart = ({ children, ...props }: ComponentProps<typeof LineChartCmp>) => (
  <Suspense fallback={<Skeleton className="h-64 w-full" />}>
    <LineChart {...props}>{children}</LineChart>
  </Suspense>
)

export const LazyPieChart = ({ children, ...props }: ComponentProps<typeof PieChartCmp>) => (
  <Suspense fallback={<Skeleton className="h-64 w-full" />}>
    <PieChart {...props}>{children}</PieChart>
  </Suspense>
)

export const LazyAreaChart = ({ children, ...props }: ComponentProps<typeof AreaChartCmp>) => (
  <Suspense fallback={<Skeleton className="h-64 w-full" />}>
    <AreaChart {...props}>{children}</AreaChart>
  </Suspense>
)

// Re-export other recharts components
export {
  Bar,
  Line,
  Pie,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  ComposedChart,
} from "recharts"
