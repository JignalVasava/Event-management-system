import { Calendar, MapPin, Ticket, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { formatCurrencyINR, formatEventDateShort, isEventStarted } from '../../utils/format';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

export function EventCard({ event, onBook }) {
  const navigate = useNavigate();
  const started = isEventStarted(event.eventDateTime);
  const soldOut = event.seatsAvailable <= 0;
  const bookingDisabled = started || soldOut;

  const openDetails = () => {
    navigate(`/events/${event.id}`);
  };

  return (
    <article className="group flex flex-col rounded-2xl border border-spark-border bg-spark-card overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:border-spark-purple/80 hover:shadow-xl hover:shadow-spark-deep-purple/30">
      <button
        type="button"
        onClick={openDetails}
        className="relative h-48 w-full overflow-hidden text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-spark-lime"
      >
        {event.imageUrl ? (
          <img
            src={event.imageUrl}
            alt={event.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-spark-deep-purple via-spark-purple/40 to-spark-bg flex items-center justify-center">
            <Ticket className="h-10 w-10 text-spark-lime/70" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-spark-card via-transparent to-black/20" />
        <div className="absolute top-3 left-3">
          <Badge tone="purple">{event.category}</Badge>
        </div>
        {soldOut && (
          <div className="absolute top-3 right-3">
            <Badge tone="error">Sold Out</Badge>
          </div>
        )}
        {!soldOut && started && (
          <div className="absolute top-3 right-3">
            <Badge tone="warning">Event Started</Badge>
          </div>
        )}
      </button>

      <div className="flex flex-1 flex-col p-5">
        <button
          type="button"
          onClick={openDetails}
          className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-spark-lime rounded"
        >
          <p className="text-[11px] font-medium uppercase tracking-wider text-spark-muted">
            {event.eventCode}
          </p>
          <h3 className="mt-1 font-display text-xl font-bold text-spark-text group-hover:text-spark-lime transition-colors line-clamp-1">
            {event.name}
          </h3>
        </button>

        <div className="mt-3 space-y-1.5 text-xs text-spark-muted">
          <p className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 text-spark-lime shrink-0" />
            <span>{formatEventDateShort(event.eventDateTime)}</span>
          </p>
          <p className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-spark-lime shrink-0" />
            <span className="line-clamp-1">{event.venue}</span>
          </p>
          <p className="flex items-center gap-2">
            <Users className="h-3.5 w-3.5 text-spark-lime shrink-0" />
            <span>
              {soldOut ? '0 seats left' : `${event.seatsAvailable} seats available`}
            </span>
          </p>
        </div>

        <div className="mt-auto pt-5 flex items-center justify-between gap-3 border-t border-spark-border/60">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-spark-muted">Price</p>
            <p className="font-display text-lg font-bold text-spark-text">
              {formatCurrencyINR(event.ticketPrice)}
            </p>
          </div>

          <Button
            variant="primary"
            size="sm"
            disabled={bookingDisabled}
            onClick={() => onBook(event)}
          >
            {soldOut ? 'Sold Out' : started ? 'Closed' : 'Book Tickets'}
          </Button>
        </div>
      </div>
    </article>
  );
}
