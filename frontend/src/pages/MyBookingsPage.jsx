import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import { bookingsApi } from '../api/bookingsApi';
import {
  formatCurrencyINR,
  formatEventDateTime,
  getApiErrorMessage,
  isEventStarted,
} from '../utils/format';
import { broadcastInventoryChange } from '../utils/inventorySync';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await bookingsApi.getMyBookings();
      setBookings(list);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load your bookings.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!bookingToCancel || cancelling) return;
    setCancelling(true);
    setError('');
    try {
      const result = await bookingsApi.cancel(bookingToCancel.id);
      if (typeof result?.event?.seatsAvailable === 'number') {
        broadcastInventoryChange({
          type: 'SEATS_CHANGED',
          eventId: result.event.id ?? bookingToCancel.eventId,
          seatsAvailable: result.event.seatsAvailable,
        });
      }
      setStatusMessage(
        `Cancelled booking for ${bookingToCancel.event.name}. Your seats have been released.`
      );
      setBookingToCancel(null);
      await loadBookings();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to cancel booking.'));
      setBookingToCancel(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-spark-lime">
            Your Passes
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-spark-text">
            My Bookings
          </h1>
        </div>
        <Link to="/#discover">
          <Button variant="outline" size="sm">
            Explore more events
          </Button>
        </Link>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="mb-6 rounded-xl border border-spark-success/40 bg-spark-success/10 px-4 py-3 text-sm text-spark-success"
        >
          {statusMessage}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-spark-error/40 bg-spark-error/10 px-4 py-3 text-sm text-spark-error"
        >
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={loadBookings}>
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-36 rounded-2xl border border-spark-border bg-spark-card animate-pulse"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-spark-border bg-spark-card/70 p-12 text-center">
          <Ticket className="mx-auto h-10 w-10 text-spark-lime/80" />
          <h2 className="mt-4 font-display text-2xl font-bold text-spark-text">
            No bookings yet
          </h2>
          <p className="mt-2 text-sm text-spark-muted">
            When you reserve tickets for upcoming campus events, your passes will appear here.
          </p>
          <Link to="/#discover" className="inline-block mt-6">
            <Button variant="primary">Explore Upcoming Events</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const started = isEventStarted(booking.event.eventDateTime);
            const canCancel = booking.status === 'confirmed' && !started;

            return (
              <article
                key={booking.id}
                className="rounded-2xl border border-spark-border bg-spark-card p-5 flex flex-col md:flex-row gap-5 items-start md:items-center"
              >
                <div className="h-28 w-full md:w-44 rounded-xl overflow-hidden bg-spark-bg shrink-0">
                  {booking.event.imageUrl ? (
                    <img
                      src={booking.event.imageUrl}
                      alt={booking.event.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-spark-deep-purple to-spark-bg">
                      <Ticket className="h-8 w-8 text-spark-lime/70" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={booking.status === 'confirmed' ? 'success' : 'error'}>
                      {booking.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}
                    </Badge>
                    <Badge tone="purple">{booking.event.category}</Badge>
                    {booking.event.deletedAt && (
                      <Badge tone="warning">Event Removed by Organizer</Badge>
                    )}
                  </div>

                  <h2 className="font-display text-xl font-bold text-spark-text">
                    {booking.event.deletedAt ? (
                      booking.event.name
                    ) : (
                      <Link to={`/events/${booking.eventId}`} className="hover:text-spark-lime">
                        {booking.event.name}
                      </Link>
                    )}
                  </h2>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-spark-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-spark-lime" />
                      {formatEventDateTime(booking.event.eventDateTime)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-spark-lime" />
                      {booking.event.venue}
                    </span>
                  </div>

                  <p className="text-xs text-spark-muted">
                    Booked on {formatEventDateTime(booking.bookedAt)}
                    {booking.cancelledAt && ` · Cancelled on ${formatEventDateTime(booking.cancelledAt)}`}
                  </p>
                </div>

                <div className="w-full md:w-auto flex md:flex-col items-center md:items-end justify-between gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-spark-border/60">
                  <div className="text-left md:text-right">
                    <p className="text-xs text-spark-muted">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </p>
                    <p className="font-display text-xl font-bold text-spark-lime">
                      {formatCurrencyINR(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setBookingToCancel(booking)}
                    >
                      <XCircle className="h-4 w-4 text-spark-error" />
                      Cancel Booking
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(bookingToCancel)}
        onClose={() => !cancelling && setBookingToCancel(null)}
        title="Cancel Booking"
      >
        {bookingToCancel && (
          <div className="space-y-4">
            <p className="text-sm text-spark-muted">
              Are you sure you want to cancel your{' '}
              <strong className="text-spark-text">{bookingToCancel.tickets}</strong>{' '}
              {bookingToCancel.tickets === 1 ? 'ticket' : 'tickets'} for{' '}
              <strong className="text-spark-text">{bookingToCancel.event.name}</strong>? Those seats
              will immediately return to general availability.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setBookingToCancel(null)}
                disabled={cancelling}
              >
                Keep Booking
              </Button>
              <Button variant="danger" onClick={handleConfirmCancel} disabled={cancelling}>
                {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
