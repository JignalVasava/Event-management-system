class EventsController {
  constructor(eventsService) {
    this.eventsService = eventsService;
  }

  create = (req, res, next) => {
    try {
      const event = this.eventsService.createEvent(req.body);
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  };

  listUpcoming = (_req, res, next) => {
    try {
      const events = this.eventsService.listUpcomingEvents();
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  listAdmin = (req, res, next) => {
    try {
      const includeDeleted = req.query.includeDeleted === 'true';
      const events = this.eventsService.listAdminEvents({ includeDeleted });
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  search = (req, res, next) => {
    try {
      const events = this.eventsService.searchEvents(req.query);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  getById = (req, res, next) => {
    try {
      const event = this.eventsService.getEventById(req.params.id);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  update = (req, res, next) => {
    try {
      const event = this.eventsService.updateEvent(req.params.id, req.body);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  remove = (req, res, next) => {
    try {
      const result = this.eventsService.deleteEvent(req.params.id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };
}

module.exports = { EventsController };
