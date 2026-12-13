import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { eventsApi } from '../api/eventsApi';
import { filterPublicEvents, PUBLIC_SHOWCASE_EVENTS } from '../data/publicEvents';
import { useAuth } from '../hooks/useAuth';
import { getApiErrorMessage } from '../utils/format';
import { broadcastInventoryChange, subscribeInventoryChange } from '../utils/inventorySync';
import { AuthPromptModal } from '../components/auth/AuthPromptModal';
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

const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    title: 'Find your scene',
    description:
      'Search by mood, campus, city or date. Your kind of crowd is closer than you think.',
  },
  {
    number: '02',
    title: 'Lock it in',
    description:
      'Pick your tickets, see real-time availability and book without the hassle.',
  },
  {
    number: '03',
    title: 'Show up',
    description:
      'Your pass stays right here. Bring your people, scan in and make it count.',
  },
];

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [events, setEvents] = useState(() => (isAuthenticated ? [] : PUBLIC_SHOWCASE_EVENTS));
  const [carouselEvents, setCarouselEvents] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedEventForBooking, setSelectedEventForBooking] = useState(null);
  const [pendingAuthEvent, setPendingAuthEvent] = useState(null);
  const requestSeqRef = useRef(0);

  const loadUpcoming = useCallback(async () => {
    const seq = ++requestSeqRef.current;

    if (!isAuthenticated) {
      setEvents(PUBLIC_SHOWCASE_EVENTS);
      setCarouselEvents([]);
      setError('');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const list = await eventsApi.getUpcoming();
      if (seq !== requestSeqRef.current) return;
      setEvents(list);
      setCarouselEvents(list);
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      setError(getApiErrorMessage(err, 'Unable to load upcoming events.'));
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadUpcoming();
  }, [loadUpcoming]);

  useEffect(() => {
    const unsubscribe = subscribeInventoryChange((change) => {
      if (change?.type === 'SEATS_CHANGED' && typeof change.seatsAvailable === 'number') {
        const targetId = Number(change.eventId);
        requestSeqRef.current += 1;
        setEvents((prev) =>
          prev.map((evt) =>
            Number(evt.id) === targetId ? { ...evt, seatsAvailable: change.seatsAvailable } : evt
          )
        );
        setSelectedEventForBooking((prev) =>
          prev && Number(prev.id) === targetId
            ? { ...prev, seatsAvailable: change.seatsAvailable }
            : prev
        );
      }
    });

    const handleFocus = () => {
      if (isAuthenticated) {
        loadUpcoming();
      }
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      unsubscribe();
      window.removeEventListener('focus', handleFocus);
    };
  }, [isAuthenticated, loadUpcoming]);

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

  const handleApplyFilters = async (activeFilters = filters) => {
    const query = {
      ...activeFilters,
      startDate: activeFilters.startDate
        ? new Date(`${activeFilters.startDate}T00:00:00`).toISOString()
        : '',
      endDate: activeFilters.endDate
        ? new Date(`${activeFilters.endDate}T23:59:59.999`).toISOString()
        : '',
    };

    if (!isAuthenticated) {
      setEvents(filterPublicEvents(PUBLIC_SHOWCASE_EVENTS, query));
      return;
    }

    const seq = ++requestSeqRef.current;
    setLoading(true);
    setError('');
    try {
      const hasFilters = Object.values(query).some((v) => v !== '');
      const list = hasFilters ? await eventsApi.search(query) : await eventsApi.getUpcoming();
      if (seq !== requestSeqRef.current) return;
      setEvents(list);
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      setError(getApiErrorMessage(err, 'Failed to filter events.'));
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  };

  const handleClearFilters = async () => {
    setFilters(INITIAL_FILTERS);
    await loadUpcoming();
  };

  const handleCarouselSelect = (item) => {
    if (typeof item.id === 'number') {
      navigate(`/events/${item.id}`);
      return;
    }
    const matched = PUBLIC_SHOWCASE_EVENTS.find((evt) =>
      evt.name.toLowerCase().includes(item.name.toLowerCase())
    );
    if (matched) {
      navigate(`/events/${matched.id}`);
      return;
    }
    handleExploreClick();
  };

  const handleBookClick = (evt) => {
    if (!isAuthenticated) {
      setPendingAuthEvent(evt);
      return;
    }
    setSelectedEventForBooking(evt);
  };

  const handleAuthenticatedFromPrompt = async () => {
    const targetEvent = pendingAuthEvent;
    const seq = ++requestSeqRef.current;
    try {
      const latestEvents = await eventsApi.getUpcoming();
      if (seq === requestSeqRef.current) {
        setEvents(latestEvents);
        setCarouselEvents(latestEvents);
      }
      const matched =
        latestEvents.find((e) => Number(e.id) === Number(targetEvent?.id)) ||
        latestEvents.find((e) => e.eventCode === targetEvent?.eventCode) ||
        targetEvent;
      if (matched) {
        setSelectedEventForBooking(matched);
      }
    } catch {
      if (targetEvent) {
        setSelectedEventForBooking(targetEvent);
      }
    }
  };

  const handleBookingSuccess = (result) => {
    const updatedSeats = result?.event?.seatsAvailable;
    const bookedEventId = Number(result?.event?.id);
    if (typeof updatedSeats === 'number' && bookedEventId) {
      requestSeqRef.current += 1;
      setEvents((prev) =>
        prev.map((evt) =>
          Number(evt.id) === bookedEventId ? { ...evt, seatsAvailable: updatedSeats } : evt
        )
      );
      setCarouselEvents((prev) =>
        prev.map((evt) =>
          Number(evt.id) === bookedEventId ? { ...evt, seatsAvailable: updatedSeats } : evt
        )
      );
      setSelectedEventForBooking((prev) =>
        prev && Number(prev.id) === bookedEventId
          ? { ...prev, seatsAvailable: updatedSeats }
          : prev
      );
      broadcastInventoryChange({
        type: 'SEATS_CHANGED',
        eventId: bookedEventId,
        seatsAvailable: updatedSeats,
      });
    }
  };

  const refreshSingleEvent = async (eventId) => {
    try {
      const latest = await eventsApi.getById(eventId);
      setEvents((prev) =>
        prev.map((evt) => (Number(evt.id) === Number(eventId) ? latest : evt))
      );
      setSelectedEventForBooking((prev) =>
        prev && Number(prev.id) === Number(eventId) ? latest : prev
      );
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

      {/* Event Discovery Section (Attachment 1 Header + Expandable Filters + Event Cards) */}
      <section
        id="discover"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 border-t border-spark-border/60"
      >
        <div className="mb-10">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-spark-lime">
            What&apos;s Happening
          </p>
          <div className="mt-2 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight leading-[1.02]">
              <span className="text-spark-text">YOUR NEXT </span>
              <span className="text-outline-lime">CORE MEMORY</span>
              <span className="block text-spark-text mt-1">STARTS HERE.</span>
            </h2>
            <p className="max-w-sm text-sm text-spark-muted leading-relaxed">
              From packed arenas to intimate workshops, there&apos;s always something worth
              stepping out for.
            </p>
          </div>
        </div>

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
                <EventCard key={event.id} event={event} onBook={handleBookClick} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Vibrant Purple ZERO FOMO / How It Works Banner matching Attachment 2 */}
      <section
        id="how-it-works"
        className="relative overflow-hidden bg-gradient-to-br from-[#6D1ED4] via-[#661AC9] to-[#5814B5] py-20 px-4 sm:px-6 lg:px-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-24 h-96 w-96 rounded-full border border-white/15 bg-white/[0.03]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 -right-36 h-[32rem] w-[32rem] rounded-full border border-white/10 bg-white/[0.02]"
        />

        <div className="relative mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-spark-lime">
              Zero Fomo
            </p>
            <h2 className="mt-3 font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight leading-[1.03] text-white">
              FROM &ldquo;WHAT&apos;S
              <br />
              THE PLAN?&rdquo; TO
              <span className="block text-outline-lime mt-1">BOOKED.</span>
            </h2>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-8 pt-2">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <div key={step.number} className="border-t border-white/25 pt-5">
                <p className="text-xs font-bold tracking-widest text-spark-lime">{step.number}</p>
                <h3 className="mt-4 font-display text-lg font-bold text-white">{step.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-white/80">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <AuthPromptModal
        isOpen={Boolean(pendingAuthEvent)}
        onClose={() => setPendingAuthEvent(null)}
        event={pendingAuthEvent}
        onAuthenticated={handleAuthenticatedFromPrompt}
      />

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
