import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, IndianRupee, MapPin, Ticket, Users } from 'lucide-react';
import { eventsApi } from '../api/eventsApi';
import { PUBLIC_SHOWCASE_EVENTS } from '../data/publicEvents';
import { useAuth } from '../hooks/useAuth';
import {
  formatCurrencyINR,
  formatEventDateTime,
  getApiErrorMessage,
  isEventStarted,
} from '../utils/format';
import { broadcastInventoryChange, subscribeInventoryChange } from '../utils/inventorySync';
import { AuthPromptModal } from '../components/auth/AuthPromptModal';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { BookingModal } from '../components/events/BookingModal';

export function EventDetailsPage() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingOpen, setBookingOpen] = useState(false);
  const [authPromptOpen, setAuthPromptOpen] = useState(false);

  const loadEvent = useCallback(async () => {
    setLoading(true);
    setError('');

    if (!isAuthenticated) {
      const numericId = Number(id);
      const showcase = PUBLIC_SHOWCASE_EVENTS.find((evt) => evt.id === numericId);
      if (showcase) {
        setEvent(showcase);
      } else {
        setEvent(null);
        setError('Please sign in to view this event.');
      }
      setLoading(false);
      return;
    }

    try {
      const data = await eventsApi.getById(id);
      setEvent(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load event details.'));
    } finally {
      setLoading(false);
    }
  }, [id, isAuthenticated]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  useEffect(() => {
    const unsubscribe = subscribeInventoryChange((change) => {
      if (
        change?.type === 'SEATS_CHANGED' &&
        Number(change.eventId) === Number(id) &&
        typeof change.seatsAvailable === 'number'
      ) {
        setEvent((prev) =>
          prev ? { ...prev, seatsAvailable: change.seatsAvailable } : prev
        );
      }
    });

    const handleFocus = () => {
      if (isAuthenticated) {
        loadEvent();
      }
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      unsubscribe();
      window.removeEventListener('focus', handleFocus);
    };
  }, [id, isAuthenticated, loadEvent]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 animate-pulse">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6 space-y-4">
            <div className="h-5 w-28 rounded bg-spark-card" />
            <div className="h-12 w-4/5 rounded bg-spark-card" />
            <div className="h-28 w-full rounded bg-spark-card" />
          </div>
          <div className="lg:col-span-6 h-80 rounded-2xl bg-spark-card" />
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-spark-text">Event unavailable</h1>
        <p className="mt-2 text-sm text-spark-error">{error || 'Event not found.'}</p>
        <div className="mt-6 flex justify-center gap-3">
          {!isAuthenticated && (
            <Link to="/login" state={{ from: { pathname: `/events/${id}` } }}>
              <Button variant="primary">Sign In</Button>
            </Link>
          )}
          <Link to="/#discover">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" />
              Back to Events
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const started = isEventStarted(event.eventDateTime);
  const soldOut = event.seatsAvailable <= 0;
  const bookingDisabled = started || soldOut;

  const handleBookClick = () => {
    if (!isAuthenticated) {
      setAuthPromptOpen(true);
      return;
    }
    setBookingOpen(true);
  };

  return (
    <div className="relative overflow-hidden">
      <div className="spark-ambient-glow pointer-events-none absolute inset-0" />

      {/* Cinematic Split-Screen Hero */}
      <section className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6 space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <Badge tone="purple">{event.category}</Badge>
              <span className="text-xs font-mono uppercase tracking-wider text-spark-muted">
                {event.eventCode}
              </span>
              {soldOut && <Badge tone="error">Sold Out</Badge>}
              {!soldOut && started && <Badge tone="warning">Event Started</Badge>}
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-spark-text leading-[1.05]">
              {event.name}
            </h1>

            <p className="text-base sm:text-lg text-spark-muted leading-relaxed min-h-[5.5rem]">
              {event.description ||
                'Join students across campus for an unforgettable live experience. Reserve your pass early before seats run out.'}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Button
                variant="primary"
                size="lg"
                disabled={bookingDisabled}
                onClick={handleBookClick}
              >
                <Ticket className="h-4 w-4" />
                {soldOut ? 'Sold Out' : started ? 'Event Started' : 'Book Tickets'}
              </Button>
              <Link to="/#discover">
                <Button variant="outline" size="lg">
                  <ArrowLeft className="h-4 w-4" />
                  Back to Events
                </Button>
              </Link>
            </div>
          </div>

          {/* Right Column: Borderless Immersive Blended Visual */}
          <div className="lg:col-span-6 relative h-[300px] sm:h-[380px] lg:h-[440px]">
            <div className="absolute -inset-6 rounded-full bg-spark-purple/20 blur-3xl pointer-events-none" />
            <div className="relative h-full w-full overflow-hidden rounded-3xl lg:rounded-l-[2.5rem] lg:rounded-r-2xl">
              {event.imageUrl ? (
                <img
                  src={event.imageUrl}
                  alt={event.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full bg-gradient-to-br from-spark-purple/50 via-spark-deep-purple to-spark-bg flex items-center justify-center">
                  <Ticket className="h-20 w-20 text-spark-lime/50" />
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-spark-bg via-spark-bg/25 to-transparent" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-spark-bg via-transparent to-spark-bg/20" />
            </div>
          </div>
        </div>

        {/* Horizontal Information Panel */}
        <div className="mt-10 rounded-2xl border border-spark-border bg-spark-card/85 backdrop-blur grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-spark-border">
          <div className="p-6 flex items-start gap-4">
            <MapPin className="h-5 w-5 text-spark-lime shrink-0 mt-0.5" />
            <div>
              <p className="text-xs uppercase tracking-wider text-spark-muted">Venue & Location</p>
              <p className="mt-1 font-display text-base font-semibold text-spark-text">
                {event.venue}
              </p>
            </div>
          </div>

          <div className="p-6 flex items-start gap-4">
            <Calendar className="h-5 w-5 text-spark-lime shrink-0 mt-0.5" />
            <div>
              <p className="text-xs uppercase tracking-wider text-spark-muted">Date & Time</p>
              <p className="mt-1 font-display text-base font-semibold text-spark-text">
                {formatEventDateTime(event.eventDateTime)}
              </p>
            </div>
          </div>

          <div className="p-6 flex items-start gap-4">
            <IndianRupee className="h-5 w-5 text-spark-lime shrink-0 mt-0.5" />
            <div>
              <p className="text-xs uppercase tracking-wider text-spark-muted">
                Ticket Price / Person
              </p>
              <p className="mt-1 font-display text-base font-semibold text-spark-text">
                {formatCurrencyINR(event.ticketPrice)}
              </p>
            </div>
          </div>

          <div className="p-6 flex items-start gap-4">
            <Users className="h-5 w-5 text-spark-lime shrink-0 mt-0.5" />
            <div>
              <p className="text-xs uppercase tracking-wider text-spark-muted">Available Seats</p>
              <p className="mt-1 font-display text-base font-semibold text-spark-text">
                {soldOut ? 'Sold Out (0)' : `${event.seatsAvailable} seats left`}
              </p>
            </div>
          </div>
        </div>
      </section>

      <AuthPromptModal
        isOpen={authPromptOpen}
        onClose={() => setAuthPromptOpen(false)}
        event={event}
        onAuthenticated={async () => {
          try {
            const latest = await eventsApi.getById(id);
            setEvent(latest);
          } catch {
            // keep showcase data if not matched
          }
          setBookingOpen(true);
        }}
      />

      <BookingModal
        event={event}
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        onBookingSuccess={(result) => {
          if (typeof result?.event?.seatsAvailable === 'number') {
            setEvent((prev) =>
              prev ? { ...prev, seatsAvailable: result.event.seatsAvailable } : prev
            );
            broadcastInventoryChange({
              type: 'SEATS_CHANGED',
              eventId: result.event.id ?? Number(id),
              seatsAvailable: result.event.seatsAvailable,
            });
          }
        }}
        onRefreshEvent={loadEvent}
      />
    </div>
  );
}
