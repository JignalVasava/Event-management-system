import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { bookingsApi } from '../src/api/bookingsApi.js';
import { eventsApi } from '../src/api/eventsApi.js';
import { AdminEventsPage } from '../src/pages/AdminEventsPage.jsx';
import { MyBookingsPage } from '../src/pages/MyBookingsPage.jsx';

vi.mock('../src/api/bookingsApi.js', () => ({
  bookingsApi: {
    getMyBookings: vi.fn(),
    cancel: vi.fn(),
  },
}));

vi.mock('../src/api/eventsApi.js', () => ({
  eventsApi: {
    getAllAdmin: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    addSeats: vi.fn(),
  },
}));

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

describe('MyBookingsPage & AdminEventsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders cancellation button only for confirmed upcoming bookings and cancels after confirmation', async () => {
    const user = userEvent.setup();
    bookingsApi.getMyBookings
      .mockResolvedValueOnce([
        {
          id: 1,
          eventId: 10,
          tickets: 2,
          totalPrice: 800,
          status: 'confirmed',
          bookedAt: new Date().toISOString(),
          cancelledAt: null,
          event: {
            id: 10,
            name: 'Future Concert',
            venue: 'Main Arena',
            category: 'Concert',
            eventDateTime: futureDate,
            imageUrl: '',
            deletedAt: null,
          },
        },
        {
          id: 2,
          eventId: 11,
          tickets: 1,
          totalPrice: 300,
          status: 'confirmed',
          bookedAt: new Date().toISOString(),
          cancelledAt: null,
          event: {
            id: 11,
            name: 'Already Started Fest',
            venue: 'Lawn',
            category: 'College Festival',
            eventDateTime: pastDate,
            imageUrl: '',
            deletedAt: null,
          },
        },
        {
          id: 3,
          eventId: 12,
          tickets: 1,
          totalPrice: 200,
          status: 'cancelled',
          bookedAt: new Date().toISOString(),
          cancelledAt: new Date().toISOString(),
          event: {
            id: 12,
            name: 'Cancelled Pass',
            venue: 'Hall B',
            category: 'Workshop',
            eventDateTime: futureDate,
            imageUrl: '',
            deletedAt: null,
          },
        },
      ])
      .mockResolvedValueOnce([]);

    bookingsApi.cancel.mockResolvedValueOnce({
      booking: { id: 1, status: 'cancelled' },
      event: { id: 10, seatsAvailable: 50 },
    });

    render(
      <MemoryRouter>
        <MyBookingsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Future Concert')).toBeInTheDocument();
    });

    const cancelButtons = screen.getAllByRole('button', { name: /Cancel Booking/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Confirm Cancellation/i }));

    await waitFor(() => {
      expect(bookingsApi.cancel).toHaveBeenCalledWith(1);
    });
  });

  it('allows AdminEventsPage to create an event and add seats', async () => {
    const user = userEvent.setup();
    const initialEvent = {
      id: 1,
      eventCode: 'SPK-ADM-1',
      name: 'HackSpark',
      description: '24h Hackathon',
      venue: 'Innovation Lab',
      category: 'Hackathon',
      eventDateTime: futureDate,
      ticketPrice: 0,
      seatsAvailable: 40,
      imageUrl: '',
    };

    eventsApi.getAllAdmin.mockResolvedValue([initialEvent]);
    eventsApi.create.mockResolvedValue({
      ...initialEvent,
      id: 2,
      eventCode: 'SPK-ADM-2',
      name: 'Rangtaali Night',
    });
    eventsApi.addSeats.mockResolvedValue({ ...initialEvent, seatsAvailable: 65 });

    render(
      <MemoryRouter>
        <AdminEventsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('HackSpark')).toBeInTheDocument();
    });

    // Open Create Event modal
    await user.click(screen.getByRole('button', { name: /Create Event/i }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(/Event Code/i), 'SPK-ADM-2');
    await user.type(within(dialog).getByLabelText(/Event Name/i), 'Rangtaali Night');
    await user.type(within(dialog).getByLabelText(/Venue/i), 'Central Ground');
    await user.type(within(dialog).getByLabelText(/Date & Time/i), '2026-12-25T18:30');
    await user.type(within(dialog).getByLabelText(/Ticket Price/i), '300');
    await user.type(within(dialog).getByLabelText(/Available Seats/i), '100');
    await user.click(within(dialog).getByRole('button', { name: /^Create Event$/i }));

    await waitFor(() => {
      expect(eventsApi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          eventCode: 'SPK-ADM-2',
          name: 'Rangtaali Night',
          venue: 'Central Ground',
          ticketPrice: 300,
          seatsAvailable: 100,
        })
      );
    });

    // Open Add Seats modal
    await user.click(screen.getByRole('button', { name: /Add seats for HackSpark/i }));
    await user.click(screen.getByRole('button', { name: /^Add Seats$/i }));

    await waitFor(() => {
      expect(eventsApi.addSeats).toHaveBeenCalledWith(1, 25);
    });
  });
});
