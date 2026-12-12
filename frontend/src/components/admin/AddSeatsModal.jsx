import { useEffect, useState } from 'react';
import { eventsApi } from '../../api/eventsApi';
import { getApiErrorMessage } from '../../utils/format';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';

export function AddSeatsModal({ event, isOpen, onClose, onSeatsAdded }) {
  const [seats, setSeats] = useState('25');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSeats('25');
      setError('');
      setSubmitting(false);
    }
  }, [isOpen, event?.id]);

  if (!event) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const num = Number(seats);
    if (!Number.isInteger(num) || num < 1) {
      setError('Please enter a positive whole number of seats.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const updated = await eventsApi.addSeats(event.id, num);
      onSeatsAdded(updated);
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to add seats.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={() => !submitting && onClose()} title="Add Event Seats">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl border border-spark-border bg-spark-bg/70 p-4 text-sm">
          <p className="font-display font-bold text-spark-text">{event.name}</p>
          <p className="mt-1 text-spark-muted">
            Current availability: <strong className="text-spark-lime">{event.seatsAvailable}</strong> seats
          </p>
        </div>

        <Input
          label="Additional seats to add"
          name="seats"
          type="number"
          min="1"
          step="1"
          value={seats}
          onChange={(e) => setSeats(e.target.value)}
          error={error}
          required
        />

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? 'Adding...' : 'Add Seats'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
