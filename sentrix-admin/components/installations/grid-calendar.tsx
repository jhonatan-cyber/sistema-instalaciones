"use client";

import { useState, useMemo, useEffect } from "react";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
} from "date-fns";
import { es } from "date-fns/locale";

import { Button } from "@/components/ui/button";
import { CalendarLegend } from "./calendar-legend";
import {
  normalizeInstallationStatus,
  getInstallationStatusColor,
  isInstallationTerminal,
} from "./installation-status";
import type { Sale } from "@/lib/types";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Wrench,
} from "lucide-react";

interface GridCalendarProps {
  sales: Sale[];
  isLoading?: boolean;
  onViewDetails?: (sale: Sale) => void;
  onSchedule?: (saleId: string) => void;
  onDateSelect?: (date: Date) => void;
}

export function GridCalendar({
  sales,
  isLoading,


  onDateSelect,
}: GridCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [currentTime, setCurrentTime] = useState(new Date());


  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    return () => clearInterval(timer);
  }, []);


  const monthDays = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    const startDate = startOfWeek(start, { weekStartsOn: 1 });
    const endDate = endOfWeek(end, { weekStartsOn: 1 });

    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [currentMonth]);


  const salesByDay = useMemo(() => {
    const grouped: { [key: string]: Sale[] } = {};

    sales.forEach((sale) => {
      if (sale.installationScheduledAt) {
        const date = new Date(sale.installationScheduledAt);
        const dateKey = format(date, "yyyy-MM-dd");
        if (!grouped[dateKey]) {
          grouped[dateKey] = [];
        }
        grouped[dateKey].push(sale);
      }
    });

    return grouped;
  }, [sales]);


  const getSalesForDay = (day: Date) => {
    const dateKey = format(day, "yyyy-MM-dd");
    return salesByDay[dateKey] || [];
  };


  const getStatusColor = (sale: Sale) => {
    const status = normalizeInstallationStatus(sale.installationStatus);


    if (sale.installationScheduledAt && !isInstallationTerminal(status)) {
      const scheduledDate = new Date(sale.installationScheduledAt);


      if (sale.serviceType === "technical_visit" && sale.shift) {
        const today = new Date();
        const isToday = scheduledDate.toDateString() === today.toDateString();

        if (isToday) {
          const currentHour = currentTime.getHours();


          if (sale.shift === "morning" && currentHour >= 12) {
            return "bg-red-50 text-red-800 border-red-200 font-medium";
          }


          if (sale.shift === "afternoon" && currentHour >= 18) {
            return "bg-red-50 text-red-800 border-red-200 font-medium";
          }
        } else if (scheduledDate < currentTime) {

          return "bg-red-50 text-red-800 border-red-200 font-medium";
        }
      } else {

        if (scheduledDate < currentTime) {
          return "bg-red-50 text-red-800 border-red-200 font-medium";
        }
      }
    }

    return getInstallationStatusColor(status);
  };


  const navigateMonth = (direction: "prev" | "next") => {
    setCurrentMonth((prev) =>
      direction === "prev" ? subMonths(prev, 1) : addMonths(prev, 1)
    );
  };


  const handleDayClick = (day: Date) => {
    if (onDateSelect) {
      onDateSelect(day);
    }
  };

  if (isLoading) {
    return (
      <div className="-mx-4 sm:mx-0">
        <div className="animate-pulse p-4">
          <div className="h-8 bg-muted rounded w-1/2 mb-4"></div>
          <div className="grid grid-cols-7 gap-1 mb-4">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="h-10 bg-gray-200 rounded"></div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: 35 }).map((_, i) => (
              <div key={i} className="h-20 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      <div className="-mx-4 sm:mx-0">
        <div className="px-4 sm:px-6 py-3 sm:py-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="flex items-center gap-2 text-base sm:text-lg font-semibold">
                <CalendarIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="truncate">Calendario de Instalaciones</span>
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Haz clic en las fechas para ver las instalaciones programadas
              </p>
            </div>
            <div className="flex items-center justify-center gap-1 sm:gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigateMonth("prev")}
                className="h-8 w-8 p-0"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="font-semibold text-sm sm:text-lg min-w-[120px] sm:min-w-[150px] text-center capitalize px-2">
                {format(currentMonth, "MMMM yyyy", { locale: es })}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigateMonth("next")}
                className="h-8 w-8 p-0"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className="px-3 sm:px-6 pb-4 sm:pb-6">

          <div className="grid grid-cols-7 gap-0.5 sm:gap-1 mb-2">
            {["L", "M", "X", "J", "V", "S", "D"].map((day, index) => (
              <div
                key={day}
                className="h-8 sm:h-10 flex items-center justify-center font-semibold text-xs sm:text-sm text-gray-600 bg-gray-50 rounded"
              >
                <span className="hidden sm:inline">{["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"][index]}</span>
                <span className="sm:hidden">{day}</span>
              </div>
            ))}
          </div>


          <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
            {monthDays.map((day, index) => {
              const daySales = getSalesForDay(day);
              const isCurrentMonth = isSameMonth(day, currentMonth);
              const isToday = isSameDay(day, new Date());
              const hasEvents = daySales.length > 0;

              return (
                <div
                  key={index}
                  onClick={() => handleDayClick(day)}
                  className={`
                    min-h-[60px] sm:min-h-[80px] p-1 sm:p-2 border sm:border-2 rounded-lg cursor-pointer transition-all duration-200 relative
                    ${isCurrentMonth
                      ? "bg-white border-gray-200 hover:border-blue-400 hover:bg-blue-50"
                      : "bg-gray-50 border-gray-100 hover:border-gray-300 hover:bg-gray-100"
                    }
                    ${isToday
                      ? "border-blue-600 bg-blue-100 ring-1 sm:ring-2 ring-blue-200 shadow-md"
                      : ""
                    }
                    ${hasEvents ? "border-blue-300 shadow-sm" : ""}
                    hover:shadow-md active:scale-95 sm:hover:scale-[1.02]
                  `}
                >

                  <div
                    className={`
                    text-xs sm:text-sm font-bold mb-1
                    ${isCurrentMonth ? "text-gray-900" : "text-gray-400"}
                    ${isToday ? "text-blue-700 text-sm sm:text-lg" : ""}
                  `}
                  >
                    {format(day, "d")}
                  </div>


                  {isToday && (
                    <div className="absolute top-1 right-1">
                      <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-blue-600 rounded-full animate-pulse"></div>
                    </div>
                  )}


                  {hasEvents && (
                    <div className="space-y-0.5 sm:space-y-1">

                      <div className="sm:hidden">
                        <div className="flex items-center justify-center">
                          <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                            <span className="text-[9px] text-white font-bold">{daySales.length}</span>
                          </div>
                        </div>

                        <div className="flex justify-center mt-1">
                          <div className="flex gap-0.5">
                            {daySales.slice(0, 3).map((sale, saleIndex) => (
                              <div
                                key={saleIndex}
                                className={`w-1.5 h-1.5 rounded-full ${sale.serviceType === "technical_visit"
                                    ? "bg-blue-400"
                                    : "bg-purple-400"
                                  }`}
                              />
                            ))}
                            {daySales.length > 3 && (
                              <div className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                            )}
                          </div>
                        </div>
                      </div>


                      <div className="hidden sm:block">
                        <div className="flex items-center gap-1 mb-1">
                          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                          <span className="text-xs text-gray-600">
                            {daySales.length}{" "}
                            {daySales.length === 1 ? "evento" : "eventos"}
                          </span>
                        </div>


                        {daySales.slice(0, 2).map((sale, saleIndex) => (
                          <div
                            key={saleIndex}
                            className={`
                              text-xs p-1 rounded border truncate mb-1
                              ${getStatusColor(sale)}
                            `}
                          >
                            <div className="font-medium truncate">
                              {sale.clientName || "Cliente"}
                            </div>


                            <div className="text-[10px] font-medium truncate">
                              {sale.serviceType === "technical_visit" ? "Servicio Técnico" : "Instalación"}
                            </div>


                            <div className="text-[10px] truncate">
                              {(() => {

                                if (sale.serviceType === "technical_visit") {
                                  if (sale.shift) {
                                    return sale.shift === "morning" ? "08:00-12:00" : "14:00-18:00";
                                  }
                                }


                                if (sale.timeStart && sale.timeEnd) {
                                  return `${sale.timeStart}-${sale.timeEnd}`;
                                }


                                if (sale.installationScheduledAt) {
                                  return new Date(sale.installationScheduledAt).toLocaleTimeString("es-ES", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  });
                                }

                                return "";
                              })()}
                            </div>

                            {sale.installerName && (
                              <div className="flex items-center gap-1 truncate">
                                <Wrench className="h-2 w-2" />
                                <span className="truncate">
                                  {sale.installerName}
                                </span>
                              </div>
                            )}
                          </div>
                        ))}


                        {daySales.length > 2 && (
                          <div className="text-xs text-gray-500 font-medium">
                            +{daySales.length - 2} más
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>


      <div className="hidden md:block">
        <CalendarLegend sales={sales} />
      </div>
    </div>
  );
}
