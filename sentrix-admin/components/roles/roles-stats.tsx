"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, Users, Activity, PowerOff } from "lucide-react";
import { formatNumber } from "@/lib/format-utils";
import type { RoleWithCount } from "@/types/roles";

interface RolesStatsProps {
  roles: RoleWithCount[];
}

export function RolesStats({ roles }: RolesStatsProps) {
  const stats = calculateStats(roles);

  return (
    <div className="hidden md:grid grid-cols-2 gap-4 md:grid-cols-4">
      <StatCard
        title="Total Roles"
        value={stats.total}
        subtitle="roles en el sistema"
        icon={<Shield className="h-4 w-4" />}
        color="primary"
      />
      
      <StatCard
        title="Roles Activos"
        value={stats.active}
        subtitle={`${stats.activePercent}% del total`}
        icon={<Activity className="h-4 w-4" />}
        color="success"
      />
      
      <StatCard
        title="Roles Inactivos"
        value={stats.inactive}
        subtitle={`${stats.inactivePercent}% del total`}
        icon={<PowerOff className="h-4 w-4" />}
        color="warning"
      />
      
      <StatCard
        title="Usuarios Totales"
        value={stats.totalUsers}
        subtitle="usuarios asignados"
        icon={<Users className="h-4 w-4" />}
        color="info"
      />
    </div>
  );
}

function calculateStats(roles: RoleWithCount[]) {
  const total = roles.length;
  const active = roles.filter(role => (role.status || "active") === "active").length;
  const inactive = roles.filter(role => (role.status || "active") === "inactive").length;
  const totalUsers = roles.reduce((sum, role) => sum + (role.userCount || 0), 0);

  return {
    total,
    active,
    inactive,
    totalUsers,
    activePercent: total > 0 ? Math.round((active / total) * 100) : 0,
    inactivePercent: total > 0 ? Math.round((inactive / total) * 100) : 0,
  };
}

interface StatCardProps {
  title: string;
  value: number;
  subtitle: string;
  icon: React.ReactNode;
  color: "primary" | "success" | "warning" | "info";
}

function StatCard({ title, value, subtitle, icon, color }: StatCardProps) {
  const colorClasses = {
    primary: "border-primary/20 bg-primary/5 hover:border-primary/40 hover:shadow-primary/10",
    success: "border-green-500/20 bg-green-500/5 hover:border-green-500/40 hover:shadow-green-500/10",
    warning: "border-yellow-500/20 bg-yellow-500/5 hover:border-yellow-500/40 hover:shadow-yellow-500/10",
    info: "border-blue-500/20 bg-blue-500/5 hover:border-blue-500/40 hover:shadow-blue-500/10",
  };

  const iconColorClasses = {
    primary: "text-primary",
    success: "text-green-500",
    warning: "text-yellow-500",
    info: "text-blue-500",
  };

  return (
    <Card className={`transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 ${colorClasses[color]}`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 md:pb-2">
        <CardTitle className="text-xs md:text-sm font-medium">{title}</CardTitle>
        <div className={`p-1 md:p-2 rounded-full bg-muted ${iconColorClasses[color]}`}>
          {icon}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="text-lg md:text-2xl font-bold">{formatNumber(value)}</div>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </CardContent>
    </Card>
  );
}
