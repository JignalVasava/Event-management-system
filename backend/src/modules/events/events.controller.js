const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { BadRequestError } = require('../../utils/AppError');

const MIME_EXTENSIONS = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

class EventsController {
  constructor(eventsService, uploadsDir = path.resolve(process.cwd(), 'uploads')) {
    this.eventsService = eventsService;
    this.uploadsDir = uploadsDir;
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

  uploadImage = (req, res, next) => {
    try {
      const { mimeType, dataBase64 } = req.body;
      const ext = MIME_EXTENSIONS[mimeType];
      if (!ext) {
        throw new BadRequestError('Unsupported image format');
      }

      const buffer = Buffer.from(dataBase64, 'base64');
      if (!buffer.length || buffer.length > MAX_IMAGE_BYTES) {
        throw new BadRequestError('Image must be non-empty and at most 3 MB');
      }

      fs.mkdirSync(this.uploadsDir, { recursive: true });
      const storedFileName = `${crypto.randomUUID()}.${ext}`;
      fs.writeFileSync(path.join(this.uploadsDir, storedFileName), buffer);

      const imageUrl = `${req.protocol}://${req.get('host')}/uploads/${storedFileName}`;
      res.status(201).json({ imageUrl });
    } catch (err) {
      next(err);
    }
  };
}

module.exports = { EventsController };
