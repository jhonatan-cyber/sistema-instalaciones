"use client";

import { Search, X, Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { useState } from "react";
import { format, getDaysInMonth, startOfMonth } from "date-fns";
import { es } from "date-fns/locale";

interface CustomDateRangeCalendarProps {
    selectedDates: Date[];
    dragStart: Date | null;
    dragEnd: Date | null;
    onDateMouseDown: (date: Date) => void;
    onDateMouseEnter: (date: Date) => void;
    onDateMouseUp: () => void;
    onDateClick: (date: Date) => void;
}

function CustomDateRangeCalendar({
    selectedDates,
    dragStart,
    dragEnd,
    onDateMouseDown,
    onDateMouseEnter,
    onDateMouseUp,
    onDateClick,
}: CustomDateRangeCalendarProps) {
    const today = new Date();
    const currentMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const daysInMonth = getDaysInMonth(currentMonth);
    const firstDayOfWeek = currentMonth.getDay();
    
    const selectedSet = new Set(selectedDates.map(d => format(d, "yyyy-MM-dd")));
    
    let rangeStart: Date | null = null;
    let rangeEnd: Date | null = null;
    if (dragStart && dragEnd) {
        rangeStart = dragStart < dragEnd ? dragStart : dragEnd;
        rangeEnd = dragStart < dragEnd ? dragEnd : dragStart;
    }

    const isDateInDragRange = (date: Date) => {
        if (!rangeStart || !rangeEnd) return false;
        return date >= rangeStart && date <= rangeEnd;
    };

    const days = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
        days.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
        days.push(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day));
    }

    return (
        <div className="select-none">
            <div className="mb-4">
                <h3 className="text-center font-semibold">
                    {format(currentMonth, "MMMM yyyy", { locale: es })}
                </h3>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium mb-2">
                {["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"].map(day => (
                    <div key={day} className="h-8 flex items-center justify-center">
                        {day}
                    </div>
                ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
                {days.map((date, idx) => {
                    if (!date) {
                        return <div key={`empty-${idx}`} className="h-8" />;
                    }
                    
                    const dateStr = format(date, "yyyy-MM-dd");
                    const isSelected = selectedSet.has(dateStr);
                    const isInDragRange = isDateInDragRange(date);
                    
                    return (
                        <button
                            key={dateStr}
                            onMouseDown={() => onDateMouseDown(date)}
                            onMouseEnter={() => onDateMouseEnter(date)}
                            onMouseUp={onDateMouseUp}
                            onClick={(e) => {
                                e.preventDefault();
                                onDateClick(date);
                            }}
                            className={`h-8 rounded text-xs flex items-center justify-center cursor-pointer transition-colors ${
                                isSelected
                                    ? "bg-primary text-primary-foreground font-semibold"
                                    : isInDragRange
                                    ? "bg-primary/40 text-foreground"
                                    : "hover:bg-muted"
                            }`}
                        >
                            {date.getDate()}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

interface CashFiltersProps {
    search: string;
    onSearchChange: (value: string) => void;
    selectedDates: Date[];
    onDatesChange: (dates: Date[]) => void;
    itemsPerPage: number;
    onItemsPerPageChange: (value: number) => void;
    branchFilter: string;
    onBranchFilterChange: (value: string) => void;
    monthFilter: string;
    onMonthFilterChange: (value: string) => void;
    branches?: Array<{ id: string; name: string }>;
}

export function CashFilters({
    search,
    onSearchChange,
    selectedDates,
    onDatesChange,
    itemsPerPage,
    onItemsPerPageChange,
    branchFilter,
    onBranchFilterChange,
    monthFilter,
    onMonthFilterChange,
    branches = [],
}: CashFiltersProps) {
    const [isCalendarOpen, setIsCalendarOpen] = useState(false);
    const [dragStart, setDragStart] = useState<Date | null>(null);
    const [dragEnd, setDragEnd] = useState<Date | null>(null);
    const [isDragging, setIsDragging] = useState(false);

    const handleDateMouseDown = (date: Date) => {
        setDragStart(date);
        setDragEnd(date);
        setIsDragging(false);
    };

    const handleDateMouseEnter = (date: Date) => {
        if (dragStart) {
            setDragEnd(date);
            // Si el usuario se mueve a una fecha diferente, es un drag
            if (format(date, "yyyy-MM-dd") !== format(dragStart, "yyyy-MM-dd")) {
                setIsDragging(true);
            }
        }
    };

    const handleDateMouseUp = () => {
        // Si no fue un drag (solo un clic), no hacer nada aquí
        // El handleDateSelect se encargará
        if (isDragging && dragStart && dragEnd) {
            const start = dragStart < dragEnd ? dragStart : dragEnd;
            const end = dragStart < dragEnd ? dragEnd : dragStart;
            
            const newDates: Date[] = [];
            const current = new Date(start);
            
            while (current <= end) {
                newDates.push(new Date(current));
                current.setDate(current.getDate() + 1);
            }
            
            // Combinar con fechas ya seleccionadas
            const selectedSet = new Set(selectedDates.map(d => format(d, "yyyy-MM-dd")));
            newDates.forEach(d => selectedSet.add(format(d, "yyyy-MM-dd")));
            
            const uniqueDates = Array.from(selectedSet).map(dateStr => {
                const [year, month, day] = dateStr.split('-').map(Number);
                return new Date(year, month - 1, day);
            });
            
            onDatesChange(uniqueDates);
        }
        
        setDragStart(null);
        setDragEnd(null);
        setIsDragging(false);
    };

    const handleDateSelect = (date: Date) => {
        const dateStr = format(date, "yyyy-MM-dd");
        const selectedStr = selectedDates.map(d => format(d, "yyyy-MM-dd"));
        
        if (selectedStr.includes(dateStr)) {
            // Remover fecha si ya está seleccionada
            onDatesChange(selectedDates.filter(d => format(d, "yyyy-MM-dd") !== dateStr));
        } else {
            // Agregar fecha
            onDatesChange([...selectedDates, date]);
        }
    };

    const clearDates = () => {
        onDatesChange([]);
    };

    const isDateInRange = (date: Date) => {
        if (!dragStart || !dragEnd || !isDragging) return false;
        const start = dragStart < dragEnd ? dragStart : dragEnd;
        const end = dragStart < dragEnd ? dragEnd : dragStart;
        return date >= start && date <= end;
    };
    return (
        <Card>
            <CardContent className="p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(240px,1fr)_repeat(4,minmax(130px,auto))] xl:items-end">
                    {/* Búsqueda principal */}
                    <div className="relative w-full sm:col-span-2 xl:col-span-1">
                        <label htmlFor="cash-search-input" className="text-xs font-medium text-muted-foreground">Buscar:</label>
                        <div className="relative mt-1">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                id="cash-search-input"
                                value={search}
                                onChange={(e) => onSearchChange(e.target.value)}
                                placeholder="Buscar por ID, responsable, notas..."
                                className="pl-10 pr-10 rounded-full w-full"
                            />
                            {search && (
                                <button
                                    onClick={() => onSearchChange("")}
                                    className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                                    aria-label="Limpiar búsqueda"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Filtros en una sola fila */}
                    <div className="contents">
                        <div className="flex min-w-0 flex-col gap-1">
                            <label className="text-xs font-medium text-muted-foreground">Fechas:</label>
                            <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                                <PopoverTrigger asChild>
                                    <Button 
                                        variant="outline" 
                                        className="rounded-full w-full justify-center text-center font-normal "
                                    >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {selectedDates.length > 0 
                                            ? `${selectedDates.length} fecha(s)` 
                                            : "Seleccionar fechas"}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[calc(100vw-2rem)] max-w-sm p-0 rounded-xl" align="start">
                                    <div className="p-4" onMouseLeave={handleDateMouseUp}>
                                        <CustomDateRangeCalendar
                                            selectedDates={selectedDates}
                                            dragStart={dragStart}
                                            dragEnd={dragEnd}
                                            onDateMouseDown={handleDateMouseDown}
                                            onDateMouseEnter={handleDateMouseEnter}
                                            onDateMouseUp={handleDateMouseUp}
                                            onDateClick={handleDateSelect}
                                        />
                                        {selectedDates.length > 0 && (
                                            <div className="mt-4 pt-4 border-t">
                                                <div className="flex flex-wrap gap-2 mb-2 rounded-full">
                                                    {selectedDates
                                                        .sort((a, b) => a.getTime() - b.getTime())
                                                        .map((date) => (
                                                            <div
                                                                key={format(date, "yyyy-MM-dd")}
                                                                className="bg-primary/10 px-2 py-1 rounded text-xs"
                                                            >
                                                                {format(date, "dd/MM/yyyy", { locale: es })}
                                                            </div>
                                                        ))}
                                                </div>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={clearDates}
                                                    className="w-full text-xs rounded-full"
                                                >
                                                    Limpiar fechas
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </PopoverContent>
                            </Popover>
                        </div>

                        <div className="flex min-w-0 flex-col gap-1">
                            <label htmlFor="cash-month-filter" className="text-xs font-medium text-muted-foreground">Mes:</label>
                            <Select value={monthFilter} onValueChange={onMonthFilterChange}>
                                <SelectTrigger id="cash-month-filter" className="rounded-full w-full">
                                    <SelectValue placeholder="Todos" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todos</SelectItem>
                                    {Array.from({ length: 12 }, (_, i) => {
                                        const date = new Date(new Date().getFullYear(), new Date().getMonth() - i, 1)
                                        const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
                                        return (
                                            <SelectItem key={value} value={value}>
                                                {format(date, "MMMM yyyy", { locale: es })}
                                            </SelectItem>
                                        )
                                    })}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex min-w-0 flex-col gap-1">
                            <label htmlFor="cash-branch-filter" className="text-xs font-medium text-muted-foreground">Sucursal:</label>
                            <Select value={branchFilter} onValueChange={onBranchFilterChange}>
                                <SelectTrigger id="cash-branch-filter" className="rounded-full w-full">
                                    <SelectValue placeholder="Todas" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todas</SelectItem>
                                    <SelectItem value="none">Sin sucursal</SelectItem>
                                    {branches.map((branch) => (
                                        <SelectItem key={branch.id} value={branch.id}>
                                            {branch.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex min-w-0 flex-col gap-1">
                            <label htmlFor="cash-items-per-page" className="text-xs font-medium text-muted-foreground">Registros:</label>
                            <Select
                                value={itemsPerPage.toString()}
                                onValueChange={(value) => onItemsPerPageChange(Number(value))}
                            >
                                <SelectTrigger id="cash-items-per-page" className="rounded-full w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="5">5 por página</SelectItem>
                                    <SelectItem value="10">10 por página</SelectItem>
                                    <SelectItem value="20">20 por página</SelectItem>
                                    <SelectItem value="50">50 por página</SelectItem>
                                    <SelectItem value="100">100 por página</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
