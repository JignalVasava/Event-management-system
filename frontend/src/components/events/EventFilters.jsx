import { useState } from 'react';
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

const QUICK_CATEGORY_PILLS = [
  { label: 'All events', value: '' },
  { label: 'Concert', value: 'Concert' },
  { label: 'Garba', value: 'Garba Night' },
  { label: 'College Fest', value: 'College Festival' },
  { label: 'Sports', value: 'Sports' },
  { label: 'Hackathon', value: 'Hackathon' },
  { label: 'Workshop', value: 'Workshop' },
];

export function EventFilters({ filters, onChange, onSubmit, onClear }) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleField = (key) => (e) => {
    onChange({ ...filters, [key]: e.target.value });
  };

  const handleCategoryPillClick = (categoryValue) => {
    const nextFilters = { ...filters, category: categoryValue };
    onChange(nextFilters);
    onSubmit(nextFilters);
  };

  const advancedFilterCount = [
    filters.venue,
    filters.startDate,
    filters.endDate,
    filters.minPrice,
    filters.maxPrice,
  ].filter((v) => v !== '' && v !== undefined).length;

  const hasAnyFilters = Object.values(filters).some((v) => v !== '' && v !== undefined);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(filters);
      }}
      className="space-y-4"
      aria-label="Search and filter upcoming events"
    >
      {/* Primary search + category pills + Filters toggle bar matching Attachment 1 */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative w-full sm:w-64 shrink-0">
            <label htmlFor="filter-name" className="sr-only">
              Search events
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-spark-muted" />
            <input
              id="filter-name"
              type="text"
              placeholder="Search events, venues, cities.."
              value={filters.name}
              onChange={handleField('name')}
              className="w-full rounded-xl border border-spark-border bg-spark-card/75 pl-10 pr-3.5 py-2.5 text-sm text-spark-text placeholder:text-spark-muted/65 focus:outline-none focus:ring-2 focus:ring-spark-lime"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Event categories">
            {QUICK_CATEGORY_PILLS.map((pill) => {
              const active = filters.category === pill.value;
              return (
                <button
                  key={pill.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleCategoryPillClick(pill.value)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-spark-lime ${
                    active
                      ? 'bg-spark-lime text-spark-bg shadow-sm'
                      : 'border border-spark-border bg-transparent text-spark-muted hover:border-spark-muted hover:text-spark-text'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            aria-expanded={showAdvanced}
            onClick={() => setShowAdvanced((prev) => !prev)}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-spark-lime ${
              showAdvanced || advancedFilterCount > 0
                ? 'border-spark-lime/80 bg-spark-card text-spark-lime'
                : 'border-spark-border bg-spark-card/70 text-spark-muted hover:border-spark-muted hover:text-spark-text'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filters</span>
            {advancedFilterCount > 0 && (
              <span className="inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-spark-lime px-1 text-[10px] font-bold text-spark-bg">
                {advancedFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Expandable advanced filters drawer shown when user clicks Filters */}
      {showAdvanced && (
        <div className="rounded-2xl border border-spark-border bg-spark-card/85 p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
            <div className="lg:col-span-2">
              <label htmlFor="filter-venue" className="block text-xs text-spark-muted mb-1">
                Venue
              </label>
              <input
                id="filter-venue"
                type="text"
                placeholder="Filter by venue (e.g. Amphitheatre)"
                value={filters.venue}
                onChange={handleField('venue')}
                className="w-full rounded-xl border border-spark-border bg-spark-bg/80 px-3.5 py-2 text-sm text-spark-text placeholder:text-spark-muted/60 focus:outline-none focus:ring-2 focus:ring-spark-lime"
              />
            </div>

            <div>
              <label htmlFor="filter-category" className="block text-xs text-spark-muted mb-1">
                Category
              </label>
              <select
                id="filter-category"
                value={filters.category}
                onChange={handleField('category')}
                className="w-full rounded-xl border border-spark-border bg-spark-bg/80 px-3 py-2 text-sm text-spark-text focus:outline-none focus:ring-2 focus:ring-spark-lime"
              >
                <option value="">All Categories</option>
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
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

            <div>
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

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="filter-min-price" className="block text-xs text-spark-muted mb-1">
                  Min (₹)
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
              <div>
                <label htmlFor="filter-max-price" className="block text-xs text-spark-muted mb-1">
                  Max (₹)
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
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            {hasAnyFilters && (
              <Button type="button" variant="ghost" size="sm" onClick={onClear}>
                <X className="h-4 w-4" />
                Clear filters
              </Button>
            )}
            <Button type="submit" variant="primary" size="sm">
              Apply filters
            </Button>
          </div>
        </div>
      )}
    </form>
  );
}
