import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, TrendingDown, Minus, LucideIcon } from "lucide-react"
import { formatCurrency } from "@/lib/format-utils"

interface KPICardProps {
  title: string
  value: string | number
  icon: LucideIcon
  description?: string
  trend?: {
    value: number
    isPositive: boolean
    comparison: string
  }
  format?: "currency" | "number" | "percent"
  loading?: boolean
}

export function KPICard({
  title,
  value,
  icon: Icon,
  description,
  trend,
  format = "number",
  loading = false,
}: KPICardProps) {
  const formatValue = (val: string | number) => {
    if (typeof val === "string") return val
    
    switch (format) {
      case "currency":
        return formatCurrency(val)
      case "percent":
        return `${val.toFixed(1)}%`
      default:
        return val.toLocaleString("es-BO")
    }
  }

  const getTrendIcon = () => {
    if (!trend) return null
    if (trend.value === 0) return <Minus className="h-3 w-3" />
    return trend.isPositive ? (
      <TrendingUp className="h-3 w-3" />
    ) : (
      <TrendingDown className="h-3 w-3" />
    )
  }

  const getTrendColor = () => {
    if (!trend) return ""
    if (trend.value === 0) return "text-muted-foreground"
    return trend.isPositive ? "text-green-600" : "text-red-600"
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{formatValue(value)}</div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
        {trend && (
          <div className={`flex items-center gap-1 mt-2 text-xs font-medium ${getTrendColor()}`}>
            {getTrendIcon()}
            <span>{Math.abs(trend.value).toFixed(1)}%</span>
            <span className="text-muted-foreground ml-1">{trend.comparison}</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
