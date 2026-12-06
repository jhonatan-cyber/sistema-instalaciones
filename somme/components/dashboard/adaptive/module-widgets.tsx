/* eslint-disable no-case-declarations */
import { 
  DollarSign, 
  Package, 
  Receipt, 
  Users, 
  TrendingUp, 
  Wrench, 
  FileText, 
  Wallet,
  UserCheck,
  Truck,
  Inbox,
} from "lucide-react";
import { StatWidget } from "./stat-widget";
import { ModuleStats } from "@/hooks/use-adaptive-dashboard";
import { Card, CardContent } from "@/components/ui/card";

interface ModuleWidgetsProps {
  module: string;
  data: ModuleStats;
  isRefreshing?: boolean;
}

/** Generic empty-state card shown when a module has no meaningful data. */
function EmptyModuleCard({ title, module }: { title: string; module: string }) {
  const MODULE_EMPTY_MESSAGES: Record<string, string> = {
    sales: "Sin ventas registradas hoy",
    inventory: "Sin datos de inventario",
    expenses: "Sin gastos este mes",
    attendance: "Sin registros de asistencia",
    commissions: "Sin comisiones pendientes",
    installations: "Sin instalaciones programadas",
    quotations: "Sin cotizaciones activas",
    cash: "Ninguna caja abierta",
    clients: "Sin clientes registrados",
    suppliers: "Sin datos de proveedores",
    vehiculos: "Sin vehículos asignados",
  };

  return (
    <Card className="border-dashed border-border/60">
      <CardContent className="flex flex-col items-center justify-center py-6 text-center">
        <Inbox className="h-6 w-6 text-muted-foreground/50 mb-2" />
        <p className="text-xs font-medium text-muted-foreground">{title}</p>
        <p className="text-[10px] text-muted-foreground/70 mt-0.5">
          {MODULE_EMPTY_MESSAGES[module] || "Sin datos disponibles"}
        </p>
      </CardContent>
    </Card>
  );
}

/**
 * Returns true when all numeric values in a module's data object are 0.
 */
function isAllZeros(data: Record<string, unknown>): boolean {
  return Object.values(data).every((v) => typeof v !== "number" || v === 0);
}

export function ModuleWidgets({ module, data, isRefreshing }: ModuleWidgetsProps) {
  const moduleData = data[module as keyof ModuleStats];
  
  if (!moduleData) {
    return (
      <EmptyModuleCard
        title={module.charAt(0).toUpperCase() + module.slice(1)}
        module={module}
      />
    );
  }

  // Show empty state when all values are zero
  if (isAllZeros(moduleData as Record<string, unknown>)) {
    return (
      <EmptyModuleCard
        title={module.charAt(0).toUpperCase() + module.slice(1)}
        module={module}
      />
    );
  }

  switch (module) {
    case 'sales':
      const salesData = moduleData as NonNullable<ModuleStats['sales']>;
      const salesTrend = salesData.previousMonthTotal > 0
        ? { value: Math.round(((salesData.monthTotal - salesData.previousMonthTotal) / salesData.previousMonthTotal) * 100), isPositive: salesData.monthTotal >= salesData.previousMonthTotal }
        : undefined;
      return (
        <>
          <StatWidget
            title="Ventas de Hoy"
            value={salesData.todayTotal}
            isRefreshing={isRefreshing}
            subtitle={`${salesData.todayCount} ${salesData.todayCount === 1 ? 'venta' : 'ventas'}`}
            icon={DollarSign}
            color="text-green-600"
            bgColor="bg-green-50"
          />
          <StatWidget
            title="Ventas del Mes"
            value={salesData.monthTotal}
            isRefreshing={isRefreshing}
            subtitle={`${salesData.monthCount} ${salesData.monthCount === 1 ? 'venta' : 'ventas'}`}
            icon={TrendingUp}
            color="text-blue-600"
            bgColor="bg-blue-50"
            trend={salesTrend}
          />
        </>
      );

    case 'inventory':
      const inventoryData = moduleData as NonNullable<ModuleStats['inventory']>;
      return (
        <>
          <StatWidget
            title="Productos en Stock"
            value={inventoryData.totalProducts}
            isRefreshing={isRefreshing}
            subtitle={`${inventoryData.categories} categorías`}
            icon={Package}
            color="text-blue-600"
            bgColor="bg-blue-50"
          />
          <StatWidget
            title="Stock Bajo"
            value={inventoryData.lowStockCount}
            isRefreshing={isRefreshing}
            subtitle={inventoryData.lowStockCount > 0 ? "requieren atención" : "todo en orden"}
            icon={Package}
            color={inventoryData.lowStockCount > 0 ? "text-orange-600" : "text-gray-400"}
            bgColor={inventoryData.lowStockCount > 0 ? "bg-orange-50" : "bg-gray-50"}
          />
        </>
      );

    case 'expenses':
      const expensesData = moduleData as NonNullable<ModuleStats['expenses']>;
      const expensesTrend = expensesData.previousMonthTotal > 0
        ? { value: Math.round(((expensesData.monthTotal - expensesData.previousMonthTotal) / expensesData.previousMonthTotal) * 100), isPositive: expensesData.monthTotal <= expensesData.previousMonthTotal }
        : undefined;
      return (
        <StatWidget
          title="Gastos del Mes"
          value={expensesData.monthTotal}
          isRefreshing={isRefreshing}
          subtitle={`${expensesData.monthCount} gastos en ${expensesData.categories} categorías`}
          icon={Receipt}
          color="text-red-600"
          bgColor="bg-red-50"
          trend={expensesTrend}
        />
      );

    case 'attendance':
      const attendanceData = moduleData as NonNullable<ModuleStats['attendance']>;
      return (
        <>
          <StatWidget
            title="Asistencia Hoy"
            value={`${attendanceData.todayPresent}/${attendanceData.todayTotal}`}
            isRefreshing={isRefreshing}
            subtitle={`${attendanceData.activeEmployees} empleados activos`}
            icon={Users}
            color="text-purple-600"
            bgColor="bg-purple-50"
          />
          <StatWidget
            title="Horas del Mes"
            value={attendanceData.monthHours}
            isRefreshing={isRefreshing}
            subtitle="horas trabajadas"
            icon={Users}
            color="text-indigo-600"
            bgColor="bg-indigo-50"
          />
        </>
      );

    case 'commissions':
      const commissionsData = moduleData as NonNullable<ModuleStats['commissions']>;
      return (
        <>
          <StatWidget
            title="Comisiones Pendientes"
            value={commissionsData.pendingTotal}
            isRefreshing={isRefreshing}
            subtitle={`${commissionsData.pendingCount} ${commissionsData.pendingCount === 1 ? 'comisión' : 'comisiones'}`}
            icon={TrendingUp}
            color="text-purple-600"
            bgColor="bg-purple-50"
          />
          <StatWidget
            title="Pagadas este Mes"
            value={commissionsData.monthPaid}
            isRefreshing={isRefreshing}
            subtitle={`${commissionsData.monthCount} comisiones`}
            icon={TrendingUp}
            color="text-green-600"
            bgColor="bg-green-50"
          />
        </>
      );

    case 'installations':
      const installationsData = moduleData as NonNullable<ModuleStats['installations']>;
      const widgets = [
        <StatWidget
          key="pending"
          title="Instalaciones Pendientes"
          value={installationsData.pendingCount}
          isRefreshing={isRefreshing}
          subtitle={`${installationsData.todayScheduled} programadas hoy`}
          icon={Wrench}
          color="text-orange-600"
          bgColor="bg-orange-50"
        />,
        <StatWidget
          key="completed"
          title="Completadas este Mes"
          value={installationsData.monthCompleted}
          isRefreshing={isRefreshing}
          subtitle={`${installationsData.avgDuration}h promedio`}
          icon={Wrench}
          color="text-green-600"
          bgColor="bg-green-50"
        />
      ];

      // Si hay instalaciones específicas del usuario (técnico), mostrar widget adicional
      if (installationsData.myPendingCount !== undefined && installationsData.myPendingCount > 0) {
        widgets.unshift(
          <StatWidget
            key="my-pending"
            title="Mis Instalaciones"
            value={installationsData.myPendingCount}
            isRefreshing={isRefreshing}
            subtitle="asignadas a mí"
            icon={UserCheck}
            color="text-purple-600"
            bgColor="bg-purple-50"
          />
        );
      }

      return <>{widgets}</>;

    case 'quotations':
      const quotationsData = moduleData as NonNullable<ModuleStats['quotations']>;
      return (
        <>
          <StatWidget
            title="Cotizaciones Activas"
            value={quotationsData.activeCount}
            isRefreshing={isRefreshing}
            subtitle={`${quotationsData.expiringSoon} próximas a vencer`}
            icon={FileText}
            color="text-blue-600"
            bgColor="bg-blue-50"
          />
          <StatWidget
            title="Conversión del Mes"
            value={`${quotationsData.conversionRate.toFixed(1)}%`}
            isRefreshing={isRefreshing}
            subtitle={`${quotationsData.monthConverted} convertidas`}
            icon={FileText}
            color="text-green-600"
            bgColor="bg-green-50"
          />
        </>
      );

    case 'cash':
      const cashData = moduleData as NonNullable<ModuleStats['cash']>;
      return (
        <>
          <StatWidget
            title="Cajas Abiertas"
            value={cashData.openBoxes}
            isRefreshing={isRefreshing}
            subtitle="sucursales operando"
            icon={Wallet}
            color="text-blue-600"
            bgColor="bg-blue-50"
          />
          <StatWidget
            title="Balance del Día"
            value={cashData.balance}
            isRefreshing={isRefreshing}
            subtitle={`Ingresos: ${cashData.todayIncome} - Gastos: ${cashData.todayExpenses}`}
            icon={Wallet}
            color={cashData.balance >= 0 ? "text-green-600" : "text-red-600"}
            bgColor={cashData.balance >= 0 ? "bg-green-50" : "bg-red-50"}
          />
        </>
      );

    case 'clients':
      const clientsData = moduleData as NonNullable<ModuleStats['clients']>;
      return (
        <>
          <StatWidget
            title="Clientes Activos"
            value={clientsData.totalActive}
            isRefreshing={isRefreshing}
            subtitle={`${clientsData.newThisMonth} nuevos este mes`}
            icon={UserCheck}
            color="text-blue-600"
            bgColor="bg-blue-50"
          />
          <StatWidget
            title="Compra Promedio"
            value={clientsData.avgPurchase}
            isRefreshing={isRefreshing}
            subtitle={`${clientsData.topSpenders} clientes VIP`}
            icon={UserCheck}
            color="text-green-600"
            bgColor="bg-green-50"
          />
        </>
      );

    case 'suppliers':
      const suppliersData = moduleData as NonNullable<ModuleStats['suppliers']>;
      return (
        <>
          <StatWidget
            title="Proveedores Activos"
            value={suppliersData.totalActive}
            isRefreshing={isRefreshing}
            subtitle={`${suppliersData.topSuppliers} principales`}
            icon={Truck}
            color="text-blue-600"
            bgColor="bg-blue-50"
          />
          <StatWidget
            title="Compras del Mes"
            value={suppliersData.monthPurchases}
            isRefreshing={isRefreshing}
            subtitle={`${suppliersData.pendingOrders} órdenes pendientes`}
            icon={Truck}
            color="text-green-600"
            bgColor="bg-green-50"
          />
        </>
      );

    case 'vehiculos':
      const vehiculosData = moduleData as NonNullable<ModuleStats['vehiculos']>;
      const vehicleWidgets = [
        <StatWidget
          key="active"
          title="Vehículos Activos"
          value={vehiculosData.totalActive}
          isRefreshing={isRefreshing}
          subtitle={`${vehiculosData.withProducts} con productos`}
          icon={Truck}
          color="text-blue-600"
          bgColor="bg-blue-50"
        />,
        <StatWidget
          key="products"
          title="Productos en Vehículos"
          value={vehiculosData.totalProducts}
          isRefreshing={isRefreshing}
          subtitle="unidades en stock móvil"
          icon={Package}
          color="text-green-600"
          bgColor="bg-green-50"
        />
      ];

      // Si hay vehículos específicos del usuario (técnico), mostrar widget adicional
      if (vehiculosData.myVehicles !== undefined && vehiculosData.myVehicles > 0) {
        vehicleWidgets.unshift(
          <StatWidget
            key="my-vehicles"
            title="Mis Vehículos"
            value={vehiculosData.myVehicles}
            isRefreshing={isRefreshing}
            subtitle="asignados a mí"
            icon={UserCheck}
            color="text-purple-600"
            bgColor="bg-purple-50"
          />
        );
      }

      return <>{vehicleWidgets}</>;

    default:
      return null;
  }
}