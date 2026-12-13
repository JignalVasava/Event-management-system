import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Minus, Plus, Ticket } from 'lucide-react';
import { bookingsApi } from '../../api/bookingsApi';
import { formatCurrencyINR, getApiErrorMessage } from '../../utils/format';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';

export function BookingModal({ event, isOpen, onClose, onBookingSuccess, onRefreshEvent }) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setTickets(1);
      setError('');
      setConfirmedBooking(null);
      setSubmitting(false);
    }
  }, [isOpen, event?.id]);

  if (!event) return null;

  const maxSeats = Math.max(0, event.seatsAvailable);
  const isQuantityValid =
    Number.isInteger(tickets) && tickets >= 1 && tickets <= maxSeats && maxSeats > 0;
  const totalAmount = Number((event.ticketPrice * (Number.isFinite(tickets) ? tickets : 0)).toFixed(2));

  const handleDecrement = () => {
    setTickets((prev) => Math.max(1, prev - 1));
  };

  const handleIncrement = () => {
    setTickets((prev) => Math.min(maxSeats, prev + 1));
  };

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!isQuantityValid || submitting) return;

    setSubmitting(true);
    setError('');
    try {
      const result = await bookingsApi.book(event.id, tickets);
      setConfirmedBooking(result.booking);
      if (onBookingSuccess) {
        onBookingSuccess(result);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not complete booking.'));
      if (onRefreshEvent) {
        onRefreshEvent(event.id);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={confirmedBooking ? 'Booking Confirmed!' : 'Book Event Tickets'}
    >
      {confirmedBooking ? (
        <div className="space-y-5 text-center py-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-spark-success/15 text-spark-success">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div>
            <h3 className="font-display text-xl font-bold text-spark-text">{event.name}</h3>
            <p className="mt-1 text-sm text-spark-muted">
              {confirmedBooking.tickets} {confirmedBooking.tickets === 1 ? 'ticket' : 'tickets'} locked in for{' '}
              <span className="font-semibold text-spark-lime">
                {formatCurrencyINR(confirmedBooking.totalPrice)}
              </span>
            </p>
            <p className="mt-2 text-xs text-spark-muted">
              Remaining seats for this event:{' '}
              <span className="font-semibold text-spark-text">{event.seatsAvailable}</span>
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link to="/bookings" onClick={onClose}>
              <Button variant="primary" className="w-full sm:w-auto">
                <Ticket className="h-4 w-4" />
                View My Bookings
              </Button>
            </Link>
            <Button variant="outline" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleConfirm} className="space-y-5">
          <div className="rounded-xl border border-spark-border bg-spark-bg/70 p-4 space-y-2">
            <p className="text-xs uppercase tracking-wider text-spark-lime font-semibold">
              {event.category}
            </p>
            <h3 className="font-display text-lg font-bold text-spark-text">{event.name}</h3>
            <div className="flex items-center justify-between text-sm text-spark-muted pt-1">
              <span>Price per ticket: {formatCurrencyINR(event.ticketPrice)}</span>
              <span>{event.seatsAvailable} seats left</span>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-spark-error/40 bg-spark-error/10 px-4 py-3 text-sm text-spark-error"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="ticket-quantity" className="block text-sm font-medium text-spark-text mb-2">
              Number of tickets
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleDecrement}
                disabled={tickets <= 1 || submitting}
                aria-label="Decrease ticket quantity"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-spark-border bg-spark-bg text-spark-text hover:border-spark-lime disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>

              <input
                id="ticket-quantity"
                type="number"
                min={1}
                max={Math.max(1, maxSeats)}
                step={1}
                value={tickets}
                onChange={(e) => {
                  const val = Number.parseInt(e.target.value, 10);
                  setTickets(Number.isNaN(val) ? 0 : val);
                }}
                className="w-24 rounded-xl border border-spark-border bg-spark-bg px-3 py-2 text-center font-display text-lg font-bold text-spark-text focus:outline-none focus:ring-2 focus:ring-spark-lime"
              />

              <button
                type="button"
                onClick={handleIncrement}
                disabled={tickets >= maxSeats || submitting}
                aria-label="Increase ticket quantity"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-spark-border bg-spark-bg text-spark-text hover:border-spark-lime disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            {!isQuantityValid && (
              <p className="mt-1.5 text-xs text-spark-error" role="alert">
                {maxSeats === 0
                  ? 'This event is sold out.'
                  : `Enter a whole number between 1 and ${maxSeats}.`}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-spark-border bg-spark-bg/50 px-4 py-3">
            <span className="text-sm text-spark-muted">Total price</span>
            <span data-testid="booking-total-price" className="font-display text-xl font-bold text-spark-lime">
              {formatCurrencyINR(totalAmount)}
            </span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={!isQuantityValid || submitting}>
              {submitting ? 'Confirming...' : 'Confirm Booking'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
