import { useCallback, useEffect, useMemo, useState } from 'react';
import { Edit3, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { eventsApi } from '../api/eventsApi';
import {
  formatCurrencyINR,
  formatEventDateShort,
  getApiErrorMessage,
  isEventStarted,
} from '../utils/format';
import { broadcastInventoryChange, subscribeInventoryChange } from '../utils/inventorySync';
import { AddSeatsModal } from '../components/admin/AddSeatsModal';
import { DeleteEventModal } from '../components/admin/DeleteEventModal';
import { EventFormModal } from '../components/admin/EventFormModal';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { EVENT_CATEGORIES } from '../components/events/EventFilters';

export function getEventScheduleBucket(eventDateTime, now = new Date()) {
  const eventDate = new Date(eventDateTime);
  const eventMs = eventDate.getTime();
  const nowMs = now.getTime();
  if (Number.isNaN(eventMs) || nowMs >= eventMs) {
    return 'past';
  }

  const isSameLocalDay =
    eventDate.getFullYear() === now.getFullYear() &&
    eventDate.getMonth() === now.getMonth() &&
    eventDate.getDate() === now.getDate();

  return isSameLocalDay ? 'current' : 'upcoming';
}

const BUCKET_RANK = { current: 0, upcoming: 1, past: 2 };

export function sortAdminEvents(list, now = new Date()) {
  return [...list].sort((a, b) => {
    const bucketA = getEventScheduleBucket(a.eventDateTime, now);
    const bucketB = getEventScheduleBucket(b.eventDateTime, now);
    const rankDiff = BUCKET_RANK[bucketA] - BUCKET_RANK[bucketB];
    if (rankDiff !== 0) return rankDiff;

    const aMs = Date.parse(a.eventDateTime);
    const bMs = Date.parse(b.eventDateTime);
    if (bucketA === 'past') {
      return bMs - aMs; // Most recent past events first
    }
    return aMs - bMs; // Earliest current/upcoming events first
  });
}

export function AdminEventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [seatsTarget, setSeatsTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await eventsApi.getAllAdmin(true);
      setEvents(list);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load admin events.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    const unsubscribe = subscribeInventoryChange((change) => {
      if (change?.type === 'SEATS_CHANGED' && typeof change.seatsAvailable === 'number') {
        const targetId = Number(change.eventId);
        setEvents((prev) =>
          prev.map((evt) =>
            Number(evt.id) === targetId ? { ...evt, seatsAvailable: change.seatsAvailable } : evt
          )
        );
      }
    });

    const handleFocus = () => {
      loadEvents();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      unsubscribe();
      window.removeEventListener('focus', handleFocus);
    };
  }, [loadEvents]);

  const filterValidationError = useMemo(() => {
    if (startDate && endDate && Date.parse(`${startDate}T00:00:00`) > Date.parse(`${endDate}T23:59:59`)) {
      return 'From date cannot be later than To date.';
    }
    if (minPrice !== '' && maxPrice !== '' && Number(minPrice) > Number(maxPrice)) {
      return 'Min price cannot be greater than Max price.';
    }
    return '';
  }, [startDate, endDate, minPrice, maxPrice]);

  const hasActiveFilters = Boolean(
    searchTerm || categoryFilter || statusFilter !== 'all' || startDate || endDate || minPrice !== '' || maxPrice !== ''
  );

  const handleClearFilters = () => {
    setSearchTerm('');
    setCategoryFilter('');
    setStatusFilter('all');
    setStartDate('');
    setEndDate('');
    setMinPrice('');
    setMaxPrice('');
  };

  const filteredEvents = useMemo(() => {
    if (filterValidationError) return [];

    const now = new Date();
    const startMs = startDate ? new Date(`${startDate}T00:00:00`).getTime() : null;
    const endMs = endDate ? new Date(`${endDate}T23:59:59.999`).getTime() : null;
    const minPriceNum = minPrice !== '' ? Number(minPrice) : null;
    const maxPriceNum = maxPrice !== '' ? Number(maxPrice) : null;

    const filtered = events.filter((evt) => {
      const q = searchTerm.trim().toLowerCase();
      const matchesQuery =
        !q ||
        evt.name.toLowerCase().includes(q) ||
        evt.eventCode.toLowerCase().includes(q) ||
        evt.venue.toLowerCase().includes(q);
      const matchesCategory = !categoryFilter || evt.category === categoryFilter;
      const isCancelled = Boolean(evt.deletedAt);
      const started = isEventStarted(evt.eventDateTime, now);

      let matchesStatus = false;
      if (statusFilter === 'cancelled') {
        matchesStatus = isCancelled;
      } else if (statusFilter === 'all') {
        matchesStatus = !isCancelled;
      } else if (statusFilter === 'upcoming') {
        matchesStatus = !isCancelled && !started;
      } else if (statusFilter === 'past') {
        matchesStatus = !isCancelled && started;
      }

      const eventMs = Date.parse(evt.eventDateTime);
      const matchesStartDate = startMs === null || (!Number.isNaN(eventMs) && eventMs >= startMs);
      const matchesEndDate = endMs === null || (!Number.isNaN(eventMs) && eventMs <= endMs);

      const price = Number(evt.ticketPrice);
      const matchesMinPrice = minPriceNum === null || price >= minPriceNum;
      const matchesMaxPrice = maxPriceNum === null || price <= maxPriceNum;

      return (
        matchesQuery &&
        matchesCategory &&
        matchesStatus &&
        matchesStartDate &&
        matchesEndDate &&
        matchesMinPrice &&
        matchesMaxPrice
      );
    });

    return sortAdminEvents(filtered, now);
  }, [
    events,
    searchTerm,
    categoryFilter,
    statusFilter,
    startDate,
    endDate,
    minPrice,
    maxPrice,
    filterValidationError,
  ]);

  const handleSaved = (savedEvent, wasEditing) => {
    setFeedback(
      wasEditing
        ? `Updated "${savedEvent.name}".`
        : `Created event "${savedEvent.name}" (${savedEvent.eventCode}).`
    );
    loadEvents();
  };

  const handleSeatsAdded = (updatedEvent) => {
    setEvents((prev) => prev.map((e) => (e.id === updatedEvent.id ? updatedEvent : e)));
    broadcastInventoryChange({
      type: 'SEATS_CHANGED',
      eventId: updatedEvent.id,
      seatsAvailable: updatedEvent.seatsAvailable,
    });
    setFeedback(
      `Updated seat inventory for "${updatedEvent.name}" (${updatedEvent.seatsAvailable} available).`
    );
  };

  const handleDeleted = (deletedId) => {
    const deletedAt = new Date().toISOString();
    setEvents((prev) => prev.map((e) => (e.id === deletedId ? { ...e, deletedAt } : e)));
    setFeedback('Event cancelled and moved to Cancelled Events; booking history preserved.');
  };

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-spark-border pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-spark-lime">
            Admin Console
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-spark-text">
            Event Management
          </h1>
          <p className="mt-1 text-sm text-spark-muted">
            Create events, update details, manage seat capacity, and review past or cancelled drops.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => {
            setEditingEvent(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Create Event
        </Button>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-xl border border-spark-success/40 bg-spark-success/10 px-4 py-3 text-sm text-spark-success"
        >
          {feedback}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-4 rounded-xl border border-spark-error/40 bg-spark-error/10 px-4 py-3 text-sm text-spark-error"
        >
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={loadEvents}>
            Retry
          </Button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="rounded-2xl border border-spark-border bg-spark-card p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <label htmlFor="admin-search" className="sr-only">
              Search events
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-spark-muted" />
            <input
              id="admin-search"
              type="text"
              placeholder="Search by event name, code, or venue..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-spark-border bg-spark-bg pl-10 pr-3.5 py-2 text-sm text-spark-text placeholder:text-spark-muted/60 focus:outline-none focus:ring-2 focus:ring-spark-lime"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="admin-category-filter" className="sr-only">
              Filter by category
            </label>
            <select
              id="admin-category-filter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-xl border border-spark-border bg-spark-bg px-3 py-2 text-sm text-spark-text focus:outline-none focus:ring-2 focus:ring-spark-lime"
            >
              <option value="">All Categories</option>
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="admin-status-filter" className="sr-only">
              Filter by schedule status
            </label>
            <select
              id="admin-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-xl border border-spark-border bg-spark-bg px-3 py-2 text-sm text-spark-text focus:outline-none focus:ring-2 focus:ring-spark-lime"
            >
              <option value="all">All Schedules</option>
              <option value="upcoming">Upcoming Only</option>
              <option value="past">Past Only</option>
              <option value="cancelled">Cancelled Events</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-2">
            <label htmlFor="admin-start-date" className="block text-xs text-spark-muted mb-1">
              From date
            </label>
            <input
              id="admin-start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-xl border border-spark-border bg-spark-bg px-3 py-2 text-sm text-spark-text focus:outline-none focus:ring-2 focus:ring-spark-lime"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="admin-end-date" className="block text-xs text-spark-muted mb-1">
              To date
            </label>
            <input
              id="admin-end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-xl border border-spark-border bg-spark-bg px-3 py-2 text-sm text-spark-text focus:outline-none focus:ring-2 focus:ring-spark-lime"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="admin-min-price" className="block text-xs text-spark-muted mb-1">
              Min price (₹)
            </label>
            <input
              id="admin-min-price"
              type="number"
              min="0"
              placeholder="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="w-full rounded-xl border border-spark-border bg-spark-bg px-3 py-2 text-sm text-spark-text placeholder:text-spark-muted/60 focus:outline-none focus:ring-2 focus:ring-spark-lime"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="admin-max-price" className="block text-xs text-spark-muted mb-1">
              Max price (₹)
            </label>
            <input
              id="admin-max-price"
              type="number"
              min="0"
              placeholder="2000"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-full rounded-xl border border-spark-border bg-spark-bg px-3 py-2 text-sm text-spark-text placeholder:text-spark-muted/60 focus:outline-none focus:ring-2 focus:ring-spark-lime"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-end gap-2">
            {hasActiveFilters && (
              <Button type="button" variant="ghost" size="sm" onClick={handleClearFilters}>
                <X className="h-4 w-4" />
                Clear filters
              </Button>
            )}
          </div>
        </div>

        {filterValidationError && (
          <p role="alert" className="text-xs text-spark-error">
            {filterValidationError}
          </p>
        )}
      </div>

      {/* Events Table */}
      <div className="overflow-x-auto rounded-2xl border border-spark-border bg-spark-card">
        {loading ? (
          <div className="p-8 text-center text-sm text-spark-muted">Loading events...</div>
        ) : filteredEvents.length === 0 ? (
          <div className="p-10 text-center text-sm text-spark-muted">
            {statusFilter === 'cancelled'
              ? 'No cancelled events found.'
              : 'No events match the current filters.'}
          </div>
        ) : (
          <table className="min-w-full divide-y divide-spark-border text-left text-sm">
            <thead className="bg-spark-bg/60 text-xs uppercase tracking-wider text-spark-muted">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Event</th>
                <th className="px-5 py-3.5 font-semibold">Category</th>
                <th className="px-5 py-3.5 font-semibold">Schedule & Venue</th>
                <th className="px-5 py-3.5 font-semibold">Price</th>
                <th className="px-5 py-3.5 font-semibold">Seats</th>
                <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-spark-border/60">
              {filteredEvents.map((evt) => {
                const isCancelled = Boolean(evt.deletedAt);
                const bucket = getEventScheduleBucket(evt.eventDateTime);
                return (
                  <tr key={evt.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-spark-text">{evt.name}</p>
                      <p className="text-xs font-mono text-spark-muted">{evt.eventCode}</p>
                    </td>
                    <td className="px-5 py-4">
                      <Badge tone="purple">{evt.category}</Badge>
                    </td>
                    <td className="px-5 py-4 text-xs text-spark-muted space-y-1">
                      <p className="text-spark-text">{formatEventDateShort(evt.eventDateTime)}</p>
                      <p>{evt.venue}</p>
                    </td>
                    <td className="px-5 py-4 font-semibold text-spark-text">
                      {formatCurrencyINR(evt.ticketPrice)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-spark-text">{evt.seatsAvailable}</span>
                        {isCancelled ? (
                          <Badge tone="error">Cancelled</Badge>
                        ) : bucket === 'past' ? (
                          <Badge tone="warning">Past</Badge>
                        ) : evt.seatsAvailable === 0 ? (
                          <Badge tone="error">Sold Out</Badge>
                        ) : bucket === 'current' ? (
                          <Badge tone="lime">Current</Badge>
                        ) : (
                          <Badge tone="success">Open</Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {isCancelled ? (
                        <span className="text-xs text-spark-muted">
                          Cancelled {formatEventDateShort(evt.deletedAt)}
                        </span>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSeatsTarget(evt)}
                            aria-label={`Add seats for ${evt.name}`}
                          >
                            <Users className="h-3.5 w-3.5" />
                            Add Seats
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setEditingEvent(evt);
                              setFormOpen(true);
                            }}
                            aria-label={`Edit ${evt.name}`}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(evt)}
                            aria-label={`Delete ${evt.name}`}
                            className="text-spark-error hover:text-spark-error"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <EventFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        initialEvent={editingEvent}
        onSaved={handleSaved}
      />

      <AddSeatsModal
        event={seatsTarget}
        isOpen={Boolean(seatsTarget)}
        onClose={() => setSeatsTarget(null)}
        onSeatsAdded={handleSeatsAdded}
      />

      <DeleteEventModal
        event={deleteTarget}
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onDeleted={handleDeleted}
      />
    </section>
  );
}
