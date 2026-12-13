import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { bookingsApi } from '../src/api/bookingsApi.js';
import { eventsApi } from '../src/api/eventsApi.js';
import { BookingModal } from '../src/components/events/BookingModal.jsx';
import { EventCard } from '../src/components/events/EventCard.jsx';
import { AuthContext } from '../src/context/AuthContext.jsx';
import { HomePage } from '../src/pages/HomePage.jsx';

vi.mock('../src/api/eventsApi.js', () => ({
  eventsApi: {
    getUpcoming: vi.fn(),
    search: vi.fn(),
    getById: vi.fn(),
  },
}));

vi.mock('../src/api/bookingsApi.js', () => ({
  bookingsApi: {
    book: vi.fn(),
  },
}));

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

const sampleEvents = [
  {
    id: 1,
    eventCode: 'SPK-NEON-01',
    name: 'Neon Pulse Concert',
    description: 'Live synth concert',
    venue: 'Main Amphitheatre',
    category: 'Concert',
    eventDateTime: futureDate,
    ticketPrice: 400,
    seatsAvailable: 12,
    imageUrl: '',
  },
  {
    id: 2,
    eventCode: 'SPK-OUT-02',
    name: 'Sold Out Garba',
    description: 'Garba night',
    venue: 'Central Ground',
    category: 'Garba Night',
    eventDateTime: futureDate,
    ticketPrice: 250,
    seatsAvailable: 0,
    imageUrl: '',
  },
];

describe('Event Discovery, Card States & Booking Modal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows event cards when not logged in and opens Sign In prompt on Book Tickets click', async () => {
    const user = userEvent.setup();
    const authValue = {
      user: null,
      token: null,
      loading: false,
      isAuthenticated: false,
      isAdmin: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    };

    render(
      <AuthContext.Provider value={authValue}>
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      </AuthContext.Provider>
    );

    expect(screen.getByText('Neon Pulse')).toBeInTheDocument();
    const bookButtons = screen.getAllByRole('button', { name: /Book Tickets/i });
    expect(bookButtons.length).toBeGreaterThan(0);

    await user.click(bookButtons[0]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Sign in to book tickets/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Sign Up/i })).toBeInTheDocument();
  });

  it('disables booking button for sold-out and past events', () => {
    const onBook = vi.fn();
    render(
      <MemoryRouter>
        <EventCard event={sampleEvents[1]} onBook={onBook} />
        <EventCard
          event={{ ...sampleEvents[0], id: 3, name: 'Past Workshop', eventDateTime: pastDate }}
          onBook={onBook}
        />
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: 'Sold Out' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Closed' })).toBeDisabled();
  });

  it('loads upcoming events, runs search filters, and shows error state when API fails', async () => {
    const user = userEvent.setup();
    eventsApi.getUpcoming.mockRejectedValueOnce(new Error('Network down'));

    const authValue = {
      user: { id: 1, name: 'Student', email: 's@campus.edu', role: 'USER' },
      token: 'jwt',
      loading: false,
      isAuthenticated: true,
      isAdmin: false,
    };

    const { rerender } = render(
      <AuthContext.Provider value={authValue}>
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      </AuthContext.Provider>
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Network down');
    });

    eventsApi.getUpcoming.mockResolvedValueOnce(sampleEvents);
    eventsApi.search.mockResolvedValueOnce([sampleEvents[0]]);

    await user.click(screen.getByRole('button', { name: /Retry/i }));

    await waitFor(() => {
      expect(screen.getByText('Neon Pulse Concert')).toBeInTheDocument();
    });

    await user.type(screen.getByPlaceholderText(/Search events, venues, cities/i), 'Neon');
    // Advanced filters are hidden until the user clicks Filters
    expect(screen.queryByLabelText(/From date/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Filters$/i }));
    expect(screen.getByLabelText(/From date/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Apply filters/i }));

    await waitFor(() => {
      expect(eventsApi.search).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Neon' })
      );
      expect(screen.queryByText('Sold Out Garba')).not.toBeInTheDocument();
    });

    // Clicking a category pill filters immediately
    eventsApi.search.mockResolvedValueOnce([sampleEvents[1]]);
    await user.click(screen.getByRole('button', { name: /^Garba$/i }));
    await waitFor(() => {
      expect(eventsApi.search).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'Garba Night' })
      );
    });

    rerender(<div />);
  });

  it('calculates dynamic total price, validates quantity bounds, and handles success & error in BookingModal', async () => {
    const user = userEvent.setup();
    const onBookingSuccess = vi.fn();
    const onRefreshEvent = vi.fn();

    bookingsApi.book
      .mockRejectedValueOnce({
        response: { data: { error: { message: 'Not enough seats available' } } },
      })
      .mockResolvedValueOnce({
        booking: { id: 10, tickets: 2, totalPrice: 800, status: 'confirmed' },
        event: { id: 1, seatsAvailable: 10 },
      });

    render(
      <MemoryRouter>
        <BookingModal
          event={sampleEvents[0]}
          isOpen={true}
          onClose={vi.fn()}
          onBookingSuccess={onBookingSuccess}
          onRefreshEvent={onRefreshEvent}
        />
      </MemoryRouter>
    );

    expect(screen.getByTestId('booking-total-price')).toHaveTextContent('400');

    await user.click(screen.getByRole('button', { name: /Increase ticket quantity/i }));
    expect(screen.getByTestId('booking-total-price')).toHaveTextContent('800');

    // Invalid quantity > available seats disables confirm button
    const qtyInput = screen.getByLabelText(/Number of tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '99');
    expect(screen.getByRole('button', { name: /Confirm Booking/i })).toBeDisabled();

    // Valid quantity -> first attempt fails with backend error & refreshes event
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');
    await user.click(screen.getByRole('button', { name: /Confirm Booking/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Not enough seats available');
      expect(onRefreshEvent).toHaveBeenCalledWith(1);
    });

    // Second attempt succeeds
    await user.click(screen.getByRole('button', { name: /Confirm Booking/i }));

    await waitFor(() => {
      expect(screen.getByText(/Booking Confirmed!/i)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /View My Bookings/i })).toBeInTheDocument();
      expect(onBookingSuccess).toHaveBeenCalled();
    });
  });

  it('immediately updates HomePage EventCard seat count after booking without refreshing', async () => {
    const user = userEvent.setup();
    eventsApi.getUpcoming.mockResolvedValueOnce([sampleEvents[0]]);
    bookingsApi.book.mockResolvedValueOnce({
      booking: { id: 99, tickets: 2, totalPrice: 800, status: 'confirmed' },
      event: { id: 1, seatsAvailable: 10 },
    });

    const authValue = {
      user: { id: 1, name: 'Student', email: 's@campus.edu', role: 'USER' },
      token: 'jwt',
      loading: false,
      isAuthenticated: true,
      isAdmin: false,
    };

    render(
      <AuthContext.Provider value={authValue}>
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      </AuthContext.Provider>
    );

    await waitFor(() => {
      expect(screen.getByText('12 seats available')).toBeInTheDocument();
    });

    await user.click(screen.getAllByRole('button', { name: /Book Tickets/i })[0]);
    await user.click(screen.getByRole('button', { name: /Increase ticket quantity/i }));
    await user.click(screen.getByRole('button', { name: /Confirm Booking/i }));

    await waitFor(() => {
      expect(screen.getByText(/Booking Confirmed!/i)).toBeInTheDocument();
      expect(
        screen.getByText(
          (_, element) =>
            element?.tagName === 'P' &&
            /Remaining seats for this event:\s*10/i.test(element.textContent || '')
        )
      ).toBeInTheDocument();
      expect(screen.getByText('10 seats available')).toBeInTheDocument();
    });

    // Ensure seat update happened immediately without needing another full getUpcoming reload
    expect(eventsApi.getUpcoming).toHaveBeenCalledTimes(1);
  });
});
