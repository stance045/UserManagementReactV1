import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from './Button'
import { Select } from './Select'

export interface PaginationProps {
  pageNumber: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasPreviousPage: boolean
  hasNextPage: boolean
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  disabled?: boolean
}

const PAGE_SIZES = [10, 25, 50, 100]

/** Windowed page numbers with ellipses, e.g. 1 … 4 5 6 … 20. */
function pageWindow(current: number, total: number): (number | 'gap')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)

  const pages: (number | 'gap')[] = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)

  if (start > 2) pages.push('gap')
  for (let page = start; page <= end; page += 1) pages.push(page)
  if (end < total - 1) pages.push('gap')

  pages.push(total)
  return pages
}

export function Pagination({
  pageNumber,
  pageSize,
  totalCount,
  totalPages,
  hasPreviousPage,
  hasNextPage,
  onPageChange,
  onPageSizeChange,
  disabled = false,
}: PaginationProps) {
  const firstItem = totalCount === 0 ? 0 : (pageNumber - 1) * pageSize + 1
  const lastItem = Math.min(pageNumber * pageSize, totalCount)

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {totalCount === 0
          ? 'No results'
          : `Showing ${firstItem}–${lastItem} of ${totalCount} user${totalCount === 1 ? '' : 's'}`}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="page-size" className="text-sm text-muted-foreground">
          Rows
        </label>
        <Select
          id="page-size"
          className="h-8 w-20"
          value={pageSize}
          disabled={disabled}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
        >
          {PAGE_SIZES.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </Select>

        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          aria-label="Previous page"
          disabled={disabled || !hasPreviousPage}
          onClick={() => onPageChange(pageNumber - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        {pageWindow(pageNumber, Math.max(totalPages, 1)).map((page, index) =>
          page === 'gap' ? (
            <span key={`gap-${index}`} className="px-1 text-sm text-muted-foreground" aria-hidden>
              …
            </span>
          ) : (
            <Button
              key={page}
              variant={page === pageNumber ? 'primary' : 'outline'}
              size="icon"
              className="h-8 w-8 text-xs"
              aria-label={`Page ${page}`}
              aria-current={page === pageNumber ? 'page' : undefined}
              disabled={disabled}
              onClick={() => onPageChange(page)}
            >
              {page}
            </Button>
          ),
        )}

        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          aria-label="Next page"
          disabled={disabled || !hasNextPage}
          onClick={() => onPageChange(pageNumber + 1)}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </nav>
  )
}
