import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { bookingsApi } from '../src/api/bookingsApi.js';
import { eventsApi } from '../src/api/eventsApi.js';
import { AdminEventsPage, sortAdminEvents } from '../src/pages/AdminEventsPage.jsx';
import { MyBookingsPage } from '../src/pages/MyBookingsPage.jsx';
import { broadcastInventoryChange } from '../src/utils/inventorySync.js';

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
    uploadImage: vi.fn(),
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

  it('orders admin events as Current first, Upcoming second, and Past last', async () => {
    const fixedNow = new Date('2026-12-13T10:00:00.000Z');
    const sorted = sortAdminEvents(
      [
        { id: 1, name: 'Older Past', eventDateTime: '2026-12-01T10:00:00.000Z' },
        { id: 2, name: 'Far Upcoming', eventDateTime: '2026-12-25T10:00:00.000Z' },
        { id: 3, name: 'Today Current', eventDateTime: '2026-12-13T15:00:00.000Z' },
        { id: 4, name: 'Recent Past', eventDateTime: '2026-12-10T10:00:00.000Z' },
        { id: 5, name: 'Soon Upcoming', eventDateTime: '2026-12-16T10:00:00.000Z' },
      ],
      fixedNow
    );

    expect(sorted.map((e) => e.name)).toEqual([
      'Today Current',
      'Soon Upcoming',
      'Far Upcoming',
      'Recent Past',
      'Older Past',
    ]);
  });

  it('allows AdminEventsPage to create an event, upload an image, filter past/cancelled events, and add seats', async () => {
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
      deletedAt: null,
    };
    const pastEvent = {
      id: 3,
      eventCode: 'SPK-PAST-1',
      name: 'Past Indie Night',
      description: 'Previous gig',
      venue: 'Courtyard',
      category: 'Concert',
      eventDateTime: pastDate,
      ticketPrice: 199,
      seatsAvailable: 12,
      imageUrl: '',
      deletedAt: null,
    };
    const cancelledEvent = {
      id: 4,
      eventCode: 'SPK-CANC-1',
      name: 'Cancelled Meetup',
      description: 'Cancelled',
      venue: 'Room 101',
      category: 'Workshop',
      eventDateTime: futureDate,
      ticketPrice: 100,
      seatsAvailable: 30,
      imageUrl: '',
      deletedAt: '2026-12-10T10:00:00.000Z',
    };

    eventsApi.getAllAdmin.mockResolvedValue([initialEvent, pastEvent, cancelledEvent]);
    eventsApi.uploadImage.mockResolvedValue('http://localhost:5000/uploads/poster.png');
    eventsApi.create.mockResolvedValue({
      ...initialEvent,
      id: 2,
      eventCode: 'SPK-ADM-2',
      name: 'Rangtaali Night',
      imageUrl: 'http://localhost:5000/uploads/poster.png',
    });
    eventsApi.addSeats.mockResolvedValue({ ...initialEvent, seatsAvailable: 65 });

    render(
      <MemoryRouter>
        <AdminEventsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(eventsApi.getAllAdmin).toHaveBeenCalledWith(true);
      expect(screen.getByText('HackSpark')).toBeInTheDocument();
      expect(screen.getByText('Past Indie Night')).toBeInTheDocument();
    });

    // All Schedules shows upcoming and past events, NOT cancelled events
    expect(screen.queryByText('Cancelled Meetup')).not.toBeInTheDocument();

    // Cancelled Events dropdown shows only cancelled events
    await user.selectOptions(screen.getByLabelText(/Filter by schedule status/i), 'cancelled');
    expect(screen.getByText('Cancelled Meetup')).toBeInTheDocument();
    expect(screen.queryByText('HackSpark')).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/Filter by schedule status/i), 'all');

    // Open Create Event modal and test image upload beside URL
    await user.click(screen.getByRole('button', { name: /Create Event/i }));
    const dialog = screen.getByRole('dialog');
    const file = new File(['png-bytes'], 'poster.png', { type: 'image/png' });
    await user.upload(within(dialog).getByLabelText(/Upload event image file/i), file);

    await waitFor(() => {
      expect(eventsApi.uploadImage).toHaveBeenCalledWith(file);
      expect(within(dialog).getByLabelText(/Image URL or Upload Image/i)).toHaveValue(
        'http://localhost:5000/uploads/poster.png'
      );
    });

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
          imageUrl: 'http://localhost:5000/uploads/poster.png',
        })
      );
    });

    // Open Add Seats modal
    await user.click(screen.getByRole('button', { name: /Add seats for HackSpark/i }));
    await user.click(screen.getByRole('button', { name: /^Add Seats$/i }));

    await waitFor(() => {
      expect(eventsApi.addSeats).toHaveBeenCalledWith(1, 25);
    });
  }, 15000);

  it('filters AdminEventsPage by date range and price range, validates ranges, and clears filters', async () => {
    const user = userEvent.setup();
    const events = [
      {
        id: 10,
        eventCode: 'SPK-RNG-1',
        name: 'Winter Acoustic Set',
        description: 'Acoustic music',
        venue: 'Lawn A',
        category: 'Concert',
        eventDateTime: '2026-12-20T10:00:00.000Z',
        ticketPrice: 150,
        seatsAvailable: 50,
        imageUrl: '',
        deletedAt: null,
      },
      {
        id: 11,
        eventCode: 'SPK-RNG-2',
        name: 'Year-End Tech Summit',
        description: 'Tech talks',
        venue: 'Auditorium',
        category: 'Conference',
        eventDateTime: '2026-12-26T10:00:00.000Z',
        ticketPrice: 500,
        seatsAvailable: 80,
        imageUrl: '',
        deletedAt: null,
      },
      {
        id: 12,
        eventCode: 'SPK-RNG-3',
        name: 'New Year Gala',
        description: 'Grand gala',
        venue: 'Main Arena',
        category: 'Concert',
        eventDateTime: '2027-01-05T10:00:00.000Z',
        ticketPrice: 1200,
        seatsAvailable: 120,
        imageUrl: '',
        deletedAt: null,
      },
    ];

    eventsApi.getAllAdmin.mockResolvedValue(events);

    render(
      <MemoryRouter>
        <AdminEventsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Winter Acoustic Set')).toBeInTheDocument();
      expect(screen.getByText('Year-End Tech Summit')).toBeInTheDocument();
      expect(screen.getByText('New Year Gala')).toBeInTheDocument();
    });

    // Invalid date range shows validation error
    const fromDateInput = screen.getByLabelText(/From date/i);
    const toDateInput = screen.getByLabelText(/To date/i);
    await user.type(fromDateInput, '2026-12-28');
    await user.type(toDateInput, '2026-12-20');
    expect(screen.getByRole('alert')).toHaveTextContent('From date cannot be later than To date.');

    // Valid date range filters to Year-End Tech Summit
    await user.clear(fromDateInput);
    await user.type(fromDateInput, '2026-12-24');
    await user.clear(toDateInput);
    await user.type(toDateInput, '2026-12-28');

    expect(screen.queryByText('Winter Acoustic Set')).not.toBeInTheDocument();
    expect(screen.getByText('Year-End Tech Summit')).toBeInTheDocument();
    expect(screen.queryByText('New Year Gala')).not.toBeInTheDocument();

    // Clear filters restores all
    await user.click(screen.getByRole('button', { name: /Clear filters/i }));
    expect(screen.getByText('Winter Acoustic Set')).toBeInTheDocument();
    expect(screen.getByText('New Year Gala')).toBeInTheDocument();

    // Invalid price range shows validation error
    const minPriceInput = screen.getByLabelText(/Min price/i);
    const maxPriceInput = screen.getByLabelText(/Max price/i);
    await user.type(minPriceInput, '900');
    await user.type(maxPriceInput, '400');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Min price cannot be greater than Max price.'
    );

    // Valid price range filters to Year-End Tech Summit
    await user.clear(minPriceInput);
    await user.type(minPriceInput, '300');
    await user.clear(maxPriceInput);
    await user.type(maxPriceInput, '800');

    expect(screen.queryByText('Winter Acoustic Set')).not.toBeInTheDocument();
    expect(screen.getByText('Year-End Tech Summit')).toBeInTheDocument();
    expect(screen.queryByText('New Year Gala')).not.toBeInTheDocument();
  });

  it('updates AdminEventsPage seat counts immediately on inventory sync event', async () => {
    eventsApi.getAllAdmin.mockResolvedValue([
      {
        id: 21,
        eventCode: 'SPK-SYNC-1',
        name: 'Sync Live Concert',
        description: 'Live concert',
        venue: 'Main Arena',
        category: 'Concert',
        eventDateTime: futureDate,
        ticketPrice: 450,
        seatsAvailable: 40,
        imageUrl: '',
        deletedAt: null,
      },
    ]);

    render(
      <MemoryRouter>
        <AdminEventsPage />
      </MemoryRouter>
    );

    const row = await screen.findByText('Sync Live Concert');
    const tableRow = row.closest('tr');
    expect(within(tableRow).getByText('40')).toBeInTheDocument();

    broadcastInventoryChange({ type: 'SEATS_CHANGED', eventId: 21, seatsAvailable: 35 });

    await waitFor(() => {
      expect(within(tableRow).getByText('35')).toBeInTheDocument();
    });
  });
});
