import { Button } from "@/components/ui/button";

interface PaginationSimpleProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  itemsPerPage: number;
  totalItems: number;
}

const PaginationSimple = ({
  currentPage,
  totalPages,
  onPageChange,
  itemsPerPage,
  totalItems,
}: PaginationSimpleProps) => {
  const startItem = totalItems > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const effectivePages = Math.max(1, totalPages);

    if (effectivePages <= 5) {
      for (let i = 1; i <= effectivePages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, "...", effectivePages);
      } else if (currentPage >= effectivePages - 2) {
        pages.push(1, "...", effectivePages - 3, effectivePages - 2, effectivePages - 1, effectivePages);
      } else {
        pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", effectivePages);
      }
    }

    return pages;
  };

  if (totalItems === 0) return null;

  const effectiveTotalPages = Math.max(1, totalPages);

  return (
    <div className="w-full bg-white dark:bg-card border border-gray-200 dark:border-zinc-700 rounded-2xl p-4 mt-4 shadow-sm">
      <div className="flex flex-col items-center">
        <p className="text-sm font-semibold text-foreground mb-3">
          দেখাচ্ছে {startItem}-{endItem} / {totalItems}টি
        </p>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            className="h-9 px-3 text-xs sm:h-10 sm:px-4 sm:text-sm font-semibold border-2 border-gray-300 dark:border-zinc-600 text-foreground hover:bg-muted disabled:opacity-40"
          >
            ← আগে
          </Button>

          <div className="flex items-center gap-1">
            {getPageNumbers().map((page, index) => (
              <Button
                key={index}
                variant={page === currentPage ? "default" : "outline"}
                size="sm"
                onClick={() => typeof page === "number" && onPageChange(page)}
                disabled={typeof page !== "number"}
                className={`h-8 min-w-8 px-2 text-xs sm:h-10 sm:min-w-10 sm:px-3 sm:text-sm font-semibold rounded-xl ${
                  page === currentPage
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "bg-white dark:bg-card border border-gray-200 dark:border-zinc-600 text-foreground hover:bg-muted shadow-sm"
                } ${typeof page !== "number" ? "cursor-default hover:bg-white dark:hover:bg-card border-0" : ""}`}
              >
                {page}
              </Button>
            ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= effectiveTotalPages}
            className="h-9 px-3 text-xs sm:h-10 sm:px-4 sm:text-sm font-semibold border-2 border-gray-300 dark:border-zinc-600 text-foreground hover:bg-muted disabled:opacity-40"
          >
            পরে →
          </Button>
        </div>
      </div>
    </div>
  );
};

export default PaginationSimple;
