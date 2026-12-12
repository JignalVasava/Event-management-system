import { http } from './http';

export const bookingsApi = {
  async book(eventId, tickets) {
    const { data } = await http.post(`/events/${eventId}/book`, { tickets });
    return data;
  },

  async getMyBookings() {
    const { data } = await http.get('/bookings/me');
    return data.bookings;
  },

  async cancel(bookingId) {
    const { data } = await http.post(`/bookings/${bookingId}/cancel`);
    return data;
  },
};
