import { useEffect, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { eventsApi } from '../../api/eventsApi';
import { getApiErrorMessage, toLocalDateTimeInputValue } from '../../utils/format';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { EVENT_CATEGORIES } from '../events/EventFilters';

const EMPTY_FORM = {
  eventCode: '',
  name: '',
  description: '',
  venue: '',
  category: 'Concert',
  eventDateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
  imageUrl: '',
};

const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

export function EventFormModal({ isOpen, onClose, initialEvent, onSaved }) {
  const isEditing = Boolean(initialEvent);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setFieldErrors({});
    setServerError('');
    setSubmitting(false);
    setUploadingImage(false);
    if (initialEvent) {
      setForm({
        eventCode: initialEvent.eventCode || '',
        name: initialEvent.name || '',
        description: initialEvent.description || '',
        venue: initialEvent.venue || '',
        category: initialEvent.category || 'Concert',
        eventDateTime: toLocalDateTimeInputValue(initialEvent.eventDateTime),
        ticketPrice: String(initialEvent.ticketPrice ?? 0),
        seatsAvailable: String(initialEvent.seatsAvailable ?? 0),
        imageUrl: initialEvent.imageUrl || '',
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [isOpen, initialEvent]);

  const setField = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const handleImageFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      setFieldErrors((prev) => ({
        ...prev,
        imageUrl: 'Please choose a PNG, JPEG, WebP, or GIF image.',
      }));
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      setFieldErrors((prev) => ({
        ...prev,
        imageUrl: 'Image size must be 3 MB or smaller.',
      }));
      return;
    }

    setFieldErrors((prev) => ({ ...prev, imageUrl: undefined }));
    setUploadingImage(true);
    try {
      const uploadedUrl = await eventsApi.uploadImage(file);
      setForm((prev) => ({ ...prev, imageUrl: uploadedUrl }));
    } catch (err) {
      setFieldErrors((prev) => ({
        ...prev,
        imageUrl: getApiErrorMessage(err, 'Failed to upload image.'),
      }));
    } finally {
      setUploadingImage(false);
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!form.eventCode.trim() || form.eventCode.trim().length < 2) {
      errors.eventCode = 'Event code must be at least 2 characters';
    }
    if (!form.name.trim() || form.name.trim().length < 2) {
      errors.name = 'Event name must be at least 2 characters';
    }
    if (!form.venue.trim() || form.venue.trim().length < 2) {
      errors.venue = 'Venue is required';
    }
    if (!form.category.trim()) {
      errors.category = 'Category is required';
    }
    if (!form.eventDateTime || Number.isNaN(Date.parse(form.eventDateTime))) {
      errors.eventDateTime = 'Valid date and time is required';
    }

    const priceNum = Number(form.ticketPrice);
    if (form.ticketPrice === '' || !Number.isFinite(priceNum) || priceNum < 0) {
      errors.ticketPrice = 'Ticket price must be 0 or greater';
    }

    if (!isEditing) {
      const seatsNum = Number(form.seatsAvailable);
      if (form.seatsAvailable === '' || !Number.isInteger(seatsNum) || seatsNum < 0) {
        errors.seatsAvailable = 'Available seats must be a non-negative whole number';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validateForm() || submitting || uploadingImage) return;

    setSubmitting(true);
    try {
      const basePayload = {
        eventCode: form.eventCode.trim(),
        name: form.name.trim(),
        description: form.description.trim(),
        venue: form.venue.trim(),
        category: form.category.trim(),
        eventDateTime: new Date(form.eventDateTime).toISOString(),
        ticketPrice: Number(form.ticketPrice),
        imageUrl: form.imageUrl.trim(),
      };

      const saved = isEditing
        ? await eventsApi.update(initialEvent.id, basePayload)
        : await eventsApi.create({
            ...basePayload,
            seatsAvailable: Number.parseInt(form.seatsAvailable, 10),
          });

      onSaved(saved, isEditing);
      onClose();
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Failed to save event.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !submitting && !uploadingImage && onClose()}
      title={isEditing ? 'Edit Event' : 'Create New Event'}
      maxWidth="max-w-2xl"
    >
      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-spark-error/40 bg-spark-error/10 px-4 py-3 text-sm text-spark-error"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Event Code"
            name="eventCode"
            placeholder="SPK-NEON-01"
            value={form.eventCode}
            onChange={setField('eventCode')}
            error={fieldErrors.eventCode}
            required
          />

          <div className="space-y-1.5">
            <label htmlFor="admin-event-category" className="block text-sm font-medium text-spark-text">
              Category
            </label>
            <select
              id="admin-event-category"
              value={form.category}
              onChange={setField('category')}
              className="w-full rounded-xl bg-spark-bg/80 border border-spark-border px-3.5 py-2.5 text-sm text-spark-text focus:outline-none focus:ring-2 focus:ring-spark-lime/80"
            >
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {fieldErrors.category && (
              <p role="alert" className="text-xs text-spark-error">
                {fieldErrors.category}
              </p>
            )}
          </div>
        </div>

        <Input
          label="Event Name"
          name="name"
          placeholder="Neon Pulse Live Concert"
          value={form.name}
          onChange={setField('name')}
          error={fieldErrors.name}
          required
        />

        <div className="space-y-1.5">
          <label htmlFor="admin-event-description" className="block text-sm font-medium text-spark-text">
            Description
          </label>
          <textarea
            id="admin-event-description"
            rows={3}
            placeholder="Describe the lineup, highlights, and what attendees should expect..."
            value={form.description}
            onChange={setField('description')}
            className="w-full rounded-xl bg-spark-bg/80 border border-spark-border px-3.5 py-2.5 text-sm text-spark-text placeholder:text-spark-muted/60 focus:outline-none focus:ring-2 focus:ring-spark-lime/80"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Venue"
            name="venue"
            placeholder="Main Amphitheatre"
            value={form.venue}
            onChange={setField('venue')}
            error={fieldErrors.venue}
            required
          />

          <Input
            label="Date & Time (Local)"
            name="eventDateTime"
            type="datetime-local"
            value={form.eventDateTime}
            onChange={setField('eventDateTime')}
            error={fieldErrors.eventDateTime}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Ticket Price (₹)"
            name="ticketPrice"
            type="number"
            min="0"
            step="0.01"
            placeholder="499"
            value={form.ticketPrice}
            onChange={setField('ticketPrice')}
            error={fieldErrors.ticketPrice}
            required
          />

          {!isEditing ? (
            <Input
              label="Available Seats"
              name="seatsAvailable"
              type="number"
              min="0"
              step="1"
              placeholder="150"
              value={form.seatsAvailable}
              onChange={setField('seatsAvailable')}
              error={fieldErrors.seatsAvailable}
              required
            />
          ) : (
            <Input
              label="Available Seats"
              name="seatsReadOnly"
              value={`${initialEvent.seatsAvailable} (use Add Seats to increase)`}
              disabled
              hint="Seat increases use the dedicated Add Seats action to prevent booking race conditions."
            />
          )}
        </div>

        {/* Image URL with Upload Image option beside it */}
        <div className="space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1">
              <Input
                label="Image URL or Upload Image"
                name="imageUrl"
                type="url"
                placeholder="https://images.unsplash.com/..."
                value={form.imageUrl}
                onChange={setField('imageUrl')}
                error={fieldErrors.imageUrl}
              />
            </div>
            <div className="shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                aria-label="Upload event image file"
                onChange={handleImageFileSelect}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="md"
                disabled={uploadingImage || submitting}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4" />
                {uploadingImage ? 'Uploading...' : 'Upload Image'}
              </Button>
            </div>
          </div>

          {form.imageUrl && (
            <div className="flex items-center gap-3 rounded-xl border border-spark-border bg-spark-bg/50 p-2.5">
              <img
                src={form.imageUrl}
                alt="Event preview"
                className="h-12 w-20 rounded-lg object-cover shrink-0 border border-spark-border"
              />
              <p className="text-xs text-spark-muted truncate">{form.imageUrl}</p>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-spark-border">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={submitting || uploadingImage}
          >
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={submitting || uploadingImage}>
            {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Event'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
