"use client";

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Calendar as CalendarIcon, Clock } from "lucide-react";
import type { InstallationFormHandle } from "./schedule-installation-form-types";

export function ScheduleSection({
  form,
  isRescheduling,
}: {
  form: InstallationFormHandle;
  isRescheduling: boolean;
}) {
  return (
<div className="space-y-3 sm:space-y-4">
  <div className="flex items-center gap-2 pb-2 border-b">
    <CalendarIcon className="h-4 w-4 text-muted-foreground" />
    <h3 className="text-xs sm:text-sm font-semibold text-muted-foreground uppercase tracking-wide">
      {isRescheduling
        ? "Nueva Fecha y Hora"
        : "Información de Programación"}
    </h3>
  </div>

  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
    <FormField
      control={form.control}
      name="date"
      render={({ field }) => (
        <FormItem>
          <FormLabel>
            Fecha <span className="text-red-500">*</span>
          </FormLabel>
          <FormControl>
            <div className="relative">
              <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                type="date"
                className="pl-10 rounded-full w-full"
                {...field}
                value={
                  field.value
                    ? (() => {
                        const year = field.value.getFullYear();
                        const month = String(
                          field.value.getMonth() + 1,
                        ).padStart(2, "0");
                        const day = String(
                          field.value.getDate(),
                        ).padStart(2, "0");
                        return `${year}-${month}-${day}`;
                      })()
                    : ""
                }
                onChange={(e) => {
                  if (e.target.value) {
                    const [year, month, day] = e.target.value
                      .split("-")
                      .map(Number);
                    const date = new Date(
                      year,
                      month - 1,
                      day,
                    );
                    field.onChange(date);
                  } else {
                    field.onChange(null);
                  }
                }}
                min={(() => {
                  const now = new Date();
                  const currentHour = now.getHours();

                  if (currentHour >= 18) {
                    const tomorrow = new Date(now);
                    tomorrow.setDate(tomorrow.getDate() + 1);
                    const year = tomorrow.getFullYear();
                    const month = String(
                      tomorrow.getMonth() + 1,
                    ).padStart(2, "0");
                    const day = String(
                      tomorrow.getDate(),
                    ).padStart(2, "0");
                    return `${year}-${month}-${day}`;
                  }

                  const year = now.getFullYear();
                  const month = String(
                    now.getMonth() + 1,
                  ).padStart(2, "0");
                  const day = String(now.getDate()).padStart(
                    2,
                    "0",
                  );
                  return `${year}-${month}-${day}`;
                })()}
              />
            </div>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />

    <FormField
      control={form.control}
      name="timeStart"
      render={({ field }) => (
        <FormItem>
          <FormLabel>De</FormLabel>
          <FormControl>
            <div className="relative">
              <Clock className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                type="time"
                className="pl-10 rounded-full w-full"
                {...field}
              />
            </div>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />

    <FormField
      control={form.control}
      name="timeEnd"
      render={({ field }) => (
        <FormItem>
          <FormLabel>A</FormLabel>
          <FormControl>
            <div className="relative">
              <Clock className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                type="time"
                className="pl-10 rounded-full w-full"
                {...field}
              />
            </div>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  </div>
</div>
  );
}
