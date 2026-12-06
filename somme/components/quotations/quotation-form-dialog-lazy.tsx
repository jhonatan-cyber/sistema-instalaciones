"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

const QuotationFormDialog = dynamic(
  () => import("./quotation-form-dialog").then((mod) => mod.QuotationFormDialog),
  {
    loading: () => (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    ),
    ssr: false,
  }
);

export { QuotationFormDialog };
