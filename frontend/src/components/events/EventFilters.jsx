import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '../common/Button';

export const EVENT_CATEGORIES = [
  'Concert',
  'Garba Night',
  'College Festival',
  'Hackathon',
  'Workshop',
  'Sports',
  'Conference',
  'Other',
];

export function EventFilters({ filters, onChange, onSubmit, onClear }) {
  const handleField = (key) => (e) => {
    onChange({ ...filters, [key]: e.target.value });
  };

  const hasActiveFilters = Object.values(filters).some((v) => v !== '' && v !== undefined);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="rounded-2xl border border-spark-border bg-spark-card/75 p-5 space-y-4"
      aria-label="Search and filter upcoming events"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <label htmlFor="filter-name" className="sr-only">
            Search events by name
          </label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-spark-muted" />
          <input
            id="filter-name"
            type="text"
            placeholder="Search concerts, hackathons, workshops..."
            value={filters.name}
            onChange={handleField('name')}
            className="w-full rounded-xl border border-spark-border bg-spark-bg/80 pl-10 pr-3.5 py-2.5 text-sm text-spark-text placeholder:text-spark-muted/60 focus:outline-none focus:ring-2 focus:ring-spark-lime"
          />
        </div>

        <div className="md:col-span-3">
          <label htmlFor="filter-category" className="sr-only">
            Filter by category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={handleField('category')}
            className="w-full rounded-xl border border-spark-border bg-spark-bg/80 px-3.5 py-2.5 text-sm text-spark-text focus:outline-none focus:ring-2 focus:ring-spark-lime"
          >
            <option value="">All Categories</option>
            {EVENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-4">
          <label htmlFor="filter-venue" className="sr-only">
            Filter by venue
          </label>
          <input
            id="filter-venue"
            type="text"
            placeholder="Filter by venue (e.g. Amphitheatre)"
            value={filters.venue}
            onChange={handleField('venue')}
            className="w-full rounded-xl border border-spark-border bg-spark-bg/80 px-3.5 py-2.5 text-sm text-spark-text placeholder:text-spark-muted/60 focus:outline-none focus:ring-2 focus:ring-spark-lime"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        <div className="lg:col-span-2">
          <label htmlFor="filter-start-date" className="block text-xs text-spark-muted mb-1">
            From date
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={filters.startDate}
            onChange={handleField('startDate')}
            className="w-full rounded-xl border border-spark-border bg-spark-bg/80 px-3 py-2 text-sm text-spark-text focus:outline-none focus:ring-2 focus:ring-spark-lime"
          />
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="filter-end-date" className="block text-xs text-spark-muted mb-1">
            To date
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={filters.endDate}
            onChange={handleField('endDate')}
            className="w-full rounded-xl border border-spark-border bg-spark-bg/80 px-3 py-2 text-sm text-spark-text focus:outline-none focus:ring-2 focus:ring-spark-lime"
          />
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="filter-min-price" className="block text-xs text-spark-muted mb-1">
            Min price (₹)
          </label>
          <input
            id="filter-min-price"
            type="number"
            min="0"
            placeholder="0"
            value={filters.minPrice}
            onChange={handleField('minPrice')}
            className="w-full rounded-xl border border-spark-border bg-spark-bg/80 px-3 py-2 text-sm text-spark-text focus:outline-none focus:ring-2 focus:ring-spark-lime"
          />
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="filter-max-price" className="block text-xs text-spark-muted mb-1">
            Max price (₹)
          </label>
          <input
            id="filter-max-price"
            type="number"
            min="0"
            placeholder="2000"
            value={filters.maxPrice}
            onChange={handleField('maxPrice')}
            className="w-full rounded-xl border border-spark-border bg-spark-bg/80 px-3 py-2 text-sm text-spark-text focus:outline-none focus:ring-2 focus:ring-spark-lime"
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-end gap-2 pt-2 lg:pt-0">
          {hasActiveFilters && (
            <Button type="button" variant="ghost" size="md" onClick={onClear}>
              <X className="h-4 w-4" />
              Clear filters
            </Button>
          )}
          <Button type="submit" variant="primary" size="md">
            <SlidersHorizontal className="h-4 w-4" />
            Apply filters
          </Button>
        </div>
      </div>
    </form>
  );
}
