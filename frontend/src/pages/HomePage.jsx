import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarCheck2, Lock, Sparkles, Ticket } from 'lucide-react';
import { eventsApi } from '../api/eventsApi';
import { useAuth } from '../hooks/useAuth';
import { getApiErrorMessage } from '../utils/format';
import { ConcaveEventCarousel } from '../components/carousel/ConcaveEventCarousel';
import { Button } from '../components/common/Button';
import { EventCardSkeleton } from '../components/common/Skeleton';
import { BookingModal } from '../components/events/BookingModal';
import { EventCard } from '../components/events/EventCard';
import { EventFilters } from '../components/events/EventFilters';

const INITIAL_FILTERS = {
  name: '',
  category: '',
  venue: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [events, setEvents] = useState([]);
  const [carouselEvents, setCarouselEvents] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedEventForBooking, setSelectedEventForBooking] = useState(null);

  const loadUpcoming = useCallback(async () => {
    if (!isAuthenticated) {
      setEvents([]);
      setCarouselEvents([]);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const list = await eventsApi.getUpcoming();
      setEvents(list);
      setCarouselEvents(list);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load upcoming events.'));
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadUpcoming();
  }, [loadUpcoming]);

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.slice(1);
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [location.hash]);

  const handleExploreClick = () => {
    const el = document.getElementById('discover');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleApplyFilters = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError('');
    try {
      const query = {
        ...filters,
        startDate: filters.startDate ? new Date(`${filters.startDate}T00:00:00`).toISOString() : '',
        endDate: filters.endDate ? new Date(`${filters.endDate}T23:59:59.999`).toISOString() : '',
      };
      const hasFilters = Object.values(query).some((v) => v !== '');
      const list = hasFilters ? await eventsApi.search(query) : await eventsApi.getUpcoming();
      setEvents(list);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to filter events.'));
    } finally {
      setLoading(false);
    }
  };

  const handleClearFilters = async () => {
    setFilters(INITIAL_FILTERS);
    await loadUpcoming();
  };

  const handleCarouselSelect = (item) => {
    if (isAuthenticated && typeof item.id === 'number') {
      navigate(`/events/${item.id}`);
      return;
    }
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/', hash: '#discover' } } });
      return;
    }
    handleExploreClick();
  };

  const handleBookingSuccess = (result) => {
    const updatedSeats = result?.event?.seatsAvailable;
    const bookedEventId = result?.event?.id;
    if (typeof updatedSeats === 'number' && bookedEventId) {
      setEvents((prev) =>
        prev.map((evt) => (evt.id === bookedEventId ? { ...evt, seatsAvailable: updatedSeats } : evt))
      );
      setSelectedEventForBooking((prev) =>
        prev && prev.id === bookedEventId ? { ...prev, seatsAvailable: updatedSeats } : prev
      );
    }
  };

  const refreshSingleEvent = async (eventId) => {
    try {
      const latest = await eventsApi.getById(eventId);
      setEvents((prev) => prev.map((evt) => (evt.id === eventId ? latest : evt)));
      setSelectedEventForBooking((prev) => (prev && prev.id === eventId ? latest : prev));
    } catch {
      // Ignore secondary refresh error
    }
  };

  return (
    <div>
      {/* Hero section matching Figma node 10:3 */}
      <section className="relative overflow-hidden pt-10 pb-12 sm:pt-12 sm:pb-14 px-4 sm:px-6 lg:px-8">
        <div className="spark-ambient-glow pointer-events-none absolute inset-0" />

        <div className="relative mx-auto max-w-6xl text-center">
          <div className="inline-flex items-center justify-center gap-2.5 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-spark-muted">
            <span className="h-[2px] w-5 bg-spark-lime shrink-0" aria-hidden="true" />
            <span>Your campus. Your crowd. Your moment.</span>
          </div>

          <h1 className="mt-5 font-display text-5xl sm:text-7xl lg:text-[5.25rem] font-bold uppercase leading-[0.95] tracking-tight">
            <span className="block text-spark-text">DON&apos;T JUST</span>
            <span className="block text-outline-lime mt-1">HEAR ABOUT IT.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-sm sm:text-base text-spark-muted leading-relaxed">
            Find the nights, matches, ideas and moments worth showing up for — all in one place.
          </p>

          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={handleExploreClick}
              className="group inline-flex items-center gap-3 rounded-full bg-spark-lime pl-6 pr-2 py-2 text-sm sm:text-base font-bold text-spark-bg shadow-lg shadow-spark-lime/15 transition-transform hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-spark-lime focus-visible:ring-offset-2 focus-visible:ring-offset-spark-bg"
            >
              <span>Explore events</span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-spark-bg text-spark-lime transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" />
              </span>
            </button>
          </div>
        </div>

        <div className="relative mt-10">
          <ConcaveEventCarousel events={carouselEvents} onSelectEvent={handleCarouselSelect} />
        </div>

        {/* Vertical scroll indicator from Figma */}
        <div
          aria-hidden="true"
          className="hidden xl:flex flex-col items-center gap-3 absolute right-8 bottom-8 text-[10px] font-semibold tracking-[0.28em] text-spark-muted/80"
        >
          <span className="[writing-mode:vertical-rl]">SCROLL TO DISCOVER</span>
          <span className="h-10 w-[1.5px] bg-spark-lime/80" />
        </div>
      </section>

      {/* Event Discovery Section */}
      <section
        id="discover"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 border-t border-spark-border/60"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-spark-lime">
              Live Lineup
            </p>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-spark-text">
              Upcoming Events
            </h2>
          </div>
          {isAuthenticated && (
            <p className="text-sm text-spark-muted">
              Showing {events.length} upcoming {events.length === 1 ? 'event' : 'events'}
            </p>
          )}
        </div>

        {!isAuthenticated ? (
          <div className="rounded-2xl border border-spark-border bg-spark-card/80 p-8 sm:p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-spark-purple/25 text-spark-lime border border-spark-purple/50">
              <Lock className="h-6 w-6" />
            </div>
            <h3 className="mt-5 font-display text-2xl font-bold text-spark-text">
              Sign in to explore live campus events
            </h3>
            <p className="mx-auto mt-2 max-w-lg text-sm text-spark-muted">
              Live ticket availability, search filters, and instant seat booking are available for
              registered SPARK members.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link to="/login" state={{ from: { pathname: '/', hash: '#discover' } }}>
                <Button variant="primary" size="lg">
                  Sign in to Explore
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/register" state={{ from: { pathname: '/', hash: '#discover' } }}>
                <Button variant="outline" size="lg">
                  Create Account
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            <EventFilters
              filters={filters}
              onChange={setFilters}
              onSubmit={handleApplyFilters}
              onClear={handleClearFilters}
            />

            {error && (
              <div
                role="alert"
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-spark-error/40 bg-spark-error/10 p-5 text-sm text-spark-error"
              >
                <span>{error}</span>
                <Button variant="outline" size="sm" onClick={loadUpcoming}>
                  Retry
                </Button>
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((n) => (
                  <EventCardSkeleton key={n} />
                ))}
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-2xl border border-spark-border bg-spark-card/60 p-12 text-center">
                <p className="font-display text-xl font-bold text-spark-text">
                  No matching upcoming events found
                </p>
                <p className="mt-2 text-sm text-spark-muted">
                  Try widening your date, price, or category filters to see what is coming up.
                </p>
                <Button variant="outline" className="mt-5" onClick={handleClearFilters}>
                  Reset filters
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {events.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    onBook={(evt) => setSelectedEventForBooking(evt)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 border-t border-spark-border/60"
      >
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-spark-lime">
            How It Works
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold text-spark-text">
            From discovery to entry in seconds
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-spark-border bg-spark-card/70 p-6">
            <Sparkles className="h-6 w-6 text-spark-lime" />
            <h3 className="mt-4 font-display text-lg font-bold">1. Discover Live Drops</h3>
            <p className="mt-2 text-sm text-spark-muted">
              Browse concerts, Garba nights, hackathons, and fests filtered by date, venue, and
              budget.
            </p>
          </div>
          <div className="rounded-2xl border border-spark-border bg-spark-card/70 p-6">
            <Ticket className="h-6 w-6 text-spark-lime" />
            <h3 className="mt-4 font-display text-lg font-bold">2. Lock Your Seats</h3>
            <p className="mt-2 text-sm text-spark-muted">
              Atomic seat reservation guarantees real-time availability with locked booking prices.
            </p>
          </div>
          <div className="rounded-2xl border border-spark-border bg-spark-card/70 p-6">
            <CalendarCheck2 className="h-6 w-6 text-spark-lime" />
            <h3 className="mt-4 font-display text-lg font-bold">3. Manage Passes Anytime</h3>
            <p className="mt-2 text-sm text-spark-muted">
              Track confirmed tickets in My Bookings and cancel eligible passes before start time.
            </p>
          </div>
        </div>
      </section>

      <BookingModal
        event={selectedEventForBooking}
        isOpen={Boolean(selectedEventForBooking)}
        onClose={() => setSelectedEventForBooking(null)}
        onBookingSuccess={handleBookingSuccess}
        onRefreshEvent={refreshSingleEvent}
      />
    </div>
  );
}
