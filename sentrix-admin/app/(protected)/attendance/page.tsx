"use client";

import { useEffect, useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Clock, LogOut } from "lucide-react";
import { toast } from "sonner";
import type { Attendance, User } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";
import { AttendanceStats } from "@/components/attendance/attendance-stats";
import { AttendanceFilters } from "@/components/attendance/attendance-filters";
import { AttendanceTable } from "@/components/attendance/attendance-table";
import { AttendanceCards } from "@/components/attendance/attendance-cards";
import { AttendancePagination } from "@/components/attendance/attendance-pagination";
import { CheckInDialog } from "@/components/attendance/check-in-dialog";
import { CheckOutDialog } from "@/components/attendance/check-out-dialog";
import { QuickCheckOutDialog } from "@/components/attendance/quick-check-out-dialog";
import { AttendanceDetailDialog } from "@/components/attendance/attendance-detail-dialog";
import { useAuth } from "@/lib/auth-context";

import { logger } from "@/lib/server/logger";
export default function AttendancePage() {
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [userFilter, setUserFilter] = useState("all");
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [checkInDialogOpen, setCheckInDialogOpen] = useState(false);
  const [checkOutDialogOpen, setCheckOutDialogOpen] = useState(false);
  const [quickCheckOutDialogOpen, setQuickCheckOutDialogOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedAttendance, setSelectedAttendance] =
    useState<Attendance | null>(null);
  const [users, setUsers] = useState<User[]>([]);

  const { user: currentUser } = useAuth();


  const isAdmin = currentUser?.role?.toLowerCase() === "admin" ||
                  currentUser?.role?.toLowerCase() === "administrador";

  useEffect(() => {
    fetchAttendances();
  }, [userFilter]);

  useEffect(() => {
    fetchAttendances();
    fetchUsers();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, dateFilter, userFilter, itemsPerPage]);

  const fetchAttendances = async () => {
    setIsLoading(true);
    try {
      let url = "/api/attendances?";


      if (isAdmin && userFilter !== "all") {
        url += `userId=${userFilter}&`;
      }

      if (dateFilter !== "all") {
        const today = new Date();
        let startDate: Date;
        let endDate: Date = today;

        switch (dateFilter) {
          case "today":
            startDate = new Date(today);
            startDate.setHours(0, 0, 0, 0);
            break;
          case "yesterday":
            startDate = new Date(today);
            startDate.setDate(startDate.getDate() - 1);
            startDate.setHours(0, 0, 0, 0);
            endDate = new Date(startDate);
            endDate.setHours(23, 59, 59, 999);
            break;
          case "thisWeek":
            startDate = new Date(today);
            startDate.setDate(today.getDate() - today.getDay());
            startDate.setHours(0, 0, 0, 0);
            break;
          case "thisMonth":
            startDate = new Date(today.getFullYear(), today.getMonth(), 1);
            break;
          case "lastMonth":
            startDate = new Date(
              today.getFullYear(),
              today.getMonth() - 1,
              1
            );
            endDate = new Date(today.getFullYear(), today.getMonth(), 0);
            endDate.setHours(23, 59, 59, 999);
            break;
          case "thisYear":
            startDate = new Date(today.getFullYear(), 0, 1);
            break;
          default:
            startDate = new Date(0);
        }

        url += `startDate=${startDate.toISOString().split("T")[0]}&`;
        url += `endDate=${endDate.toISOString().split("T")[0]}&`;
      }

      if (statusFilter !== "all") {
        url += `status=${statusFilter}&`;
      }

      const data = await apiFetchJson<Attendance[]>(url);
      setAttendances(Array.isArray(data) ? data : []);
    } catch  {
      toast.error("Error al cargar las asistencias");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchUsers = async () => {

    if (!isAdmin) return;

    try {
      const data = await apiFetchJson<User[]>("/api/users");
      setUsers(Array.isArray(data) ? data : []);
    } catch (error) {
      logger.warn("Error loading users:", error);
    }
  };

  const filteredAttendances = useMemo(() => {
    let filtered = [...attendances];

    if (search) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter((attendance) => {
        const userName = attendance.user
          ? `${attendance.user.firstName} ${attendance.user.lastName}`.toLowerCase()
          : "";
        return userName.includes(searchLower);
      });
    }

    return filtered;
  }, [attendances, search]);

  const paginatedAttendances = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return filteredAttendances.slice(start, end);
  }, [filteredAttendances, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(filteredAttendances.length / itemsPerPage);

  const stats = useMemo(() => {
    const total = filteredAttendances.length;
    const present = filteredAttendances.filter(
      (a) => a.status === "present" || a.status === "late"
    ).length;
    const absent = filteredAttendances.filter(
      (a) => a.status === "absent"
    ).length;
    const late = filteredAttendances.filter((a) => a.status === "late").length;
    const permissions = filteredAttendances.filter(
      (a) => a.status === "permission" || a.status === "sick_leave"
    ).length;
    const totalHours = filteredAttendances.reduce(
      (sum, a) => sum + a.hoursWorked,
      0
    );

    return { total, present, absent, late, permissions, totalHours };
  }, [filteredAttendances]);

  const handleCheckIn = () => {
    if (!currentUser) {
      toast.error("Debes estar autenticado");
      return;
    }
    setSelectedAttendance(null);
    setCheckInDialogOpen(true);
  };

  const handleCheckOut = () => {
    if (!currentUser) {
      toast.error("Debes estar autenticado");
      return;
    }
    setSelectedAttendance(null);
    setCheckOutDialogOpen(true);
  };

  const handleQuickCheckOut = (attendance: Attendance) => {
    setSelectedAttendance(attendance);
    setQuickCheckOutDialogOpen(true);
  };

  const handleView = (attendance: Attendance) => {
    setSelectedAttendance(attendance);
    setDetailsOpen(true);
  };




  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Asistencia</h1>
          <p className="text-sm text-muted-foreground">
            {isAdmin
              ? "Gestiona los registros de asistencia de todos los empleados"
              : "Consulta tus registros de asistencia personal"
            }
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto lg:shrink-0">

          {isAdmin && (
            <>
              <Button
                onClick={handleCheckIn}
                className="w-full sm:w-auto bg-primary hover:bg-primary/90 rounded-full"
              >
                <Clock className="mr-2 h-4 w-4" />
                Registrar Entrada
              </Button>
              <Button
                onClick={handleCheckOut}
                variant="outline"
                className="w-full sm:w-auto border-red-200 text-red-600 hover:bg-red-50 rounded-full"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Registrar Salida
              </Button>
            </>
          )}
        </div>
      </div>


      <AttendanceStats {...stats} />


      <AttendanceFilters
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={setItemsPerPage}
        userFilter={userFilter}
        onUserFilterChange={setUserFilter}
        users={users}
        isAdmin={isAdmin}
      />


      {paginatedAttendances.length > 0 && (
        <AttendanceCards
          attendances={paginatedAttendances}
          isLoading={isLoading}
          onEdit={() => {}}
          onDelete={() => {}}
          onView={handleView}
          onQuickCheckOut={handleQuickCheckOut}
          canEdit={false}
          canDelete={false}
          canViewDetails={true}
          canQuickCheckOut={isAdmin}
          showTimeColumns={isAdmin}
        />
      )}


      {paginatedAttendances.length > 0 && (
        <AttendanceTable
          attendances={paginatedAttendances}
          isLoading={isLoading}
          onEdit={() => {}}
          onDelete={() => {}}
          onView={handleView}
          onQuickCheckOut={handleQuickCheckOut}
          canEdit={false}
          canDelete={false}
          canViewDetails={true}
          canToggleStatus={false}
          canQuickCheckOut={isAdmin}
          showTimeColumns={isAdmin}
        />
      )}


      {!isLoading && paginatedAttendances.length === 0 && (
        <div className="text-center py-12">
          <div className="mx-auto w-16 h-16 bg-muted/30 rounded-full flex items-center justify-center mb-4">
            <Clock className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold text-muted-foreground mb-2">
            No hay registros de asistencia
          </h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            {search || statusFilter !== "all" || dateFilter !== "all" || userFilter !== "all"
              ? "No se encontraron registros con los filtros aplicados. Intenta ajustar los filtros para ver más resultados."
              : isAdmin
                ? "No hay registros de asistencia registrados. Comienza registrando entradas y salidas de los empleados."
                : "No tienes registros de asistencia. Los registros aparecerán aquí cuando se registren tus entradas y salidas."
            }
          </p>
        </div>
      )}


      {!isLoading && paginatedAttendances.length > 0 && (
        <AttendancePagination
          totalPages={totalPages}
          currentPage={currentPage}
          onPageChange={setCurrentPage}
        />
      )}

      <CheckInDialog
        open={checkInDialogOpen}
        onOpenChange={setCheckInDialogOpen}
        user={currentUser}
        onSuccess={fetchAttendances}
      />

      <CheckOutDialog
        open={checkOutDialogOpen}
        onOpenChange={setCheckOutDialogOpen}
        user={currentUser}
        onSuccess={fetchAttendances}
      />

      <QuickCheckOutDialog
        open={quickCheckOutDialogOpen}
        onOpenChange={setQuickCheckOutDialogOpen}
        attendance={selectedAttendance}
        user={currentUser}
        onSuccess={fetchAttendances}
      />

      <AttendanceDetailDialog
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        attendance={selectedAttendance}
      />
    </div>
  );
}

