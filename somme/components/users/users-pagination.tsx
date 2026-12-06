"use client";

import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface UsersPaginationProps {
  currentPage: number;
  totalPages: number;
  setCurrentPage: (page: number) => void;
}

export function UsersPagination({
  currentPage,
  totalPages,
  setCurrentPage,
}: UsersPaginationProps) {
  const getVisiblePages = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, "...", totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages);
      }
    }

    return pages;
  };

  return (
    <div className="flex flex-col items-center justify-center w-full gap-1">
      <div className="text-sm text-muted-foreground mb-1">
        Página {currentPage} de {totalPages}
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            setCurrentPage(Math.max(1, currentPage - 1))
          }
          disabled={currentPage === 1}
          className="rounded-full"
        >
          Anterior
        </Button>

        <div className="flex items-center gap-1">
          {getVisiblePages().map((pageNum, index) => (
            <Button
              key={index}
              variant={currentPage === pageNum ? "default" : "outline"}
              size="sm"
              onClick={() =>
                typeof pageNum === "number" ? setCurrentPage(pageNum) : null
              }
              disabled={typeof pageNum !== "number"}
              className={`w-8 h-8 p-0 ${
                currentPage === pageNum ? "rounded-full" : "rounded-full"
              }`}
            >
              {pageNum}
            </Button>
          ))}
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            setCurrentPage(Math.min(totalPages, currentPage + 1))
          }
          disabled={currentPage === totalPages}
          className="rounded-full"
        >
          Siguiente
        </Button>
      </div>
    </div>
  );
}
