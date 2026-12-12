import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { eventsApi } from '../src/api/eventsApi.js';
import { DeleteEventModal } from '../src/components/admin/DeleteEventModal.jsx';
import { ConcaveEventCarousel } from '../src/components/carousel/ConcaveEventCarousel.jsx';
import { AuthContext } from '../src/context/AuthContext.jsx';
import { EventDetailsPage } from '../src/pages/EventDetailsPage.jsx';

vi.mock('../src/api/eventsApi.js', () => ({
  eventsApi: {
    getById: vi.fn(),
    remove: vi.fn(),
  },
}));

const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

describe('EventDetailsPage, Carousel & DeleteEventModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders EventDetailsPage split-screen details and info panel from backend', async () => {
    eventsApi.getById.mockResolvedValueOnce({
      id: 42,
      eventCode: 'SPK-EUPH-42',
      name: 'Euphoria Cultural Fest',
      description: 'An unforgettable night of live campus music, dance, and light shows.',
      venue: 'Grand Open Ground',
      category: 'College Festival',
      eventDateTime: futureDate,
      ticketPrice: 350,
      seatsAvailable: 85,
      imageUrl: '',
    });

    render(
      <AuthContext.Provider
        value={{
          user: { id: 1, name: 'Student', email: 's@campus.edu', role: 'USER' },
          token: 'jwt',
          loading: false,
          isAuthenticated: true,
          isAdmin: false,
          login: vi.fn(),
          register: vi.fn(),
          logout: vi.fn(),
        }}
      >
        <MemoryRouter initialEntries={['/events/42']}>
          <Routes>
            <Route path="/events/:id" element={<EventDetailsPage />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Euphoria Cultural Fest' })).toBeInTheDocument();
    });

    expect(screen.getByText('Grand Open Ground')).toBeInTheDocument();
    expect(screen.getByText('85 seats left')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Book Tickets/i })).toBeEnabled();
    expect(screen.getByRole('link', { name: /Back to Events/i })).toBeInTheDocument();
  });

  it('supports manual next/prev and pause navigation in ConcaveEventCarousel', async () => {
    const user = userEvent.setup();
    render(<ConcaveEventCarousel onSelectEvent={vi.fn()} />);

    const nextBtn = screen.getByRole('button', { name: /Next event/i });
    const prevBtn = screen.getByRole('button', { name: /Previous event/i });
    const pauseBtn = screen.getByRole('button', { name: /Pause carousel/i });

    await user.click(nextBtn);
    await user.click(prevBtn);
    await user.click(pauseBtn);
    expect(screen.getByRole('button', { name: /Resume carousel/i })).toBeInTheDocument();
  });

  it('executes DeleteEventModal soft-deletion confirmation', async () => {
    const user = userEvent.setup();
    const onDeleted = vi.fn();
    eventsApi.remove.mockResolvedValueOnce({ message: 'Event deleted successfully', eventId: 9 });

    render(
      <DeleteEventModal
        event={{ id: 9, name: 'Old Workshop', eventCode: 'SPK-OLD-9' }}
        isOpen={true}
        onClose={vi.fn()}
        onDeleted={onDeleted}
      />
    );

    await user.click(screen.getByRole('button', { name: /Delete Event/i }));
    await waitFor(() => {
      expect(eventsApi.remove).toHaveBeenCalledWith(9);
      expect(onDeleted).toHaveBeenCalledWith(9);
    });
  });
});
