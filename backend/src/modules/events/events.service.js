const { ConflictError, NotFoundError } = require('../../utils/AppError');
const { systemClock } = require('../../utils/clock');
const { paiseToRupees, rupeesToPaise } = require('../../utils/money');

function serializeEvent(row) {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    description: row.description,
    venue: row.venue,
    category: row.category,
    eventDateTime: row.event_datetime,
    ticketPrice: paiseToRupees(row.ticket_price),
    seatsAvailable: row.seats_available,
    imageUrl: row.image_url,
    deletedAt: row.deleted_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

class EventsService {
  constructor(eventsRepository, clock = systemClock) {
    this.eventsRepository = eventsRepository;
    this.clock = clock;
  }

  createEvent(input) {
    const existing = this.eventsRepository.findByCode(input.eventCode);
    if (existing) {
      throw new ConflictError('An event with this event code already exists', 'EVENT_CODE_EXISTS');
    }

    const nowIso = this.clock.now().toISOString();
    try {
      const created = this.eventsRepository.create({
        eventCode: input.eventCode,
        name: input.name,
        description: input.description ?? '',
        venue: input.venue,
        category: input.category,
        eventDateTime: input.eventDateTime,
        ticketPricePaise: rupeesToPaise(input.ticketPrice),
        seatsAvailable: input.seatsAvailable,
        imageUrl: input.imageUrl ?? '',
        timestamp: nowIso,
      });

      return serializeEvent(created);
    } catch (err) {
      if (err && err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new ConflictError('An event with this event code already exists', 'EVENT_CODE_EXISTS');
      }
      throw err;
    }
  }

  listUpcomingEvents() {
    const nowIso = this.clock.now().toISOString();
    return this.eventsRepository.findUpcoming(nowIso).map(serializeEvent);
  }

  listAdminEvents({ includeDeleted = false } = {}) {
    return this.eventsRepository.findAllForAdmin({ includeDeleted }).map(serializeEvent);
  }

  searchEvents(filters) {
    const nowIso = this.clock.now().toISOString();
    const mappedFilters = {
      name: filters.name || undefined,
      venue: filters.venue || undefined,
      category: filters.category || undefined,
      startDate: filters.startDate,
      endDate: filters.endDate,
      minPricePaise:
        filters.minPrice !== undefined ? rupeesToPaise(filters.minPrice) : undefined,
      maxPricePaise:
        filters.maxPrice !== undefined ? rupeesToPaise(filters.maxPrice) : undefined,
    };

    return this.eventsRepository.searchUpcoming(mappedFilters, nowIso).map(serializeEvent);
  }

  getEventById(id) {
    const event = this.eventsRepository.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
    return serializeEvent(event);
  }

  updateEvent(id, input) {
    const current = this.eventsRepository.findById(id);
    if (!current) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    const codeOwner = this.eventsRepository.findByCode(input.eventCode);
    if (codeOwner && codeOwner.id !== id) {
      throw new ConflictError('An event with this event code already exists', 'EVENT_CODE_EXISTS');
    }

    const nowIso = this.clock.now().toISOString();
    try {
      const updated = this.eventsRepository.update(id, {
        eventCode: input.eventCode,
        name: input.name,
        description: input.description ?? '',
        venue: input.venue,
        category: input.category,
        eventDateTime: input.eventDateTime,
        ticketPricePaise: rupeesToPaise(input.ticketPrice),
        imageUrl: input.imageUrl ?? '',
        timestamp: nowIso,
      });

      if (!updated) {
        throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
      }

      return serializeEvent(updated);
    } catch (err) {
      if (err && err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new ConflictError('An event with this event code already exists', 'EVENT_CODE_EXISTS');
      }
      throw err;
    }
  }

  deleteEvent(id) {
    const nowIso = this.clock.now().toISOString();
    const deleted = this.eventsRepository.softDelete(id, nowIso);
    if (!deleted) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
    return { message: 'Event deleted successfully', eventId: id };
  }
}

module.exports = { EventsService, serializeEvent };
