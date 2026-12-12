import { useState } from 'react';
import { eventsApi } from '../../api/eventsApi';
import { getApiErrorMessage } from '../../utils/format';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';

export function DeleteEventModal({ event, isOpen, onClose, onDeleted }) {
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!event) return null;

  const handleDelete = async () => {
    setSubmitting(true);
    setError('');
    try {
      await eventsApi.remove(event.id);
      onDeleted(event.id);
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not delete event.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={() => !submitting && onClose()} title="Delete Event">
      <div className="space-y-4">
        <p className="text-sm text-spark-muted">
          Are you sure you want to delete{' '}
          <strong className="text-spark-text">{event.name}</strong> ({event.eventCode})? It will
          be hidden from public event discovery while preserving existing booking history.
        </p>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-spark-error/40 bg-spark-error/10 px-4 py-3 text-sm text-spark-error"
          >
            {error}
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="button" variant="danger" onClick={handleDelete} disabled={submitting}>
            {submitting ? 'Deleting...' : 'Delete Event'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
