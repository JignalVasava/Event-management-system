import { http } from './http';

export const eventsApi = {
  async getUpcoming() {
    const { data } = await http.get('/events');
    return data.events;
  },

  async search(filters = {}) {
    const params = {};
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== '' && value !== undefined && value !== null) {
        params[key] = value;
      }
    });
    const { data } = await http.get('/events/search', { params });
    return data.events;
  },

  async getById(id) {
    const { data } = await http.get(`/events/${id}`);
    return data.event;
  },

  async getAllAdmin(includeDeleted = false) {
    const { data } = await http.get('/admin/events', {
      params: includeDeleted ? { includeDeleted: 'true' } : undefined,
    });
    return data.events;
  },

  async create(payload) {
    const { data } = await http.post('/events', payload);
    return data.event;
  },

  async update(id, payload) {
    const { data } = await http.put(`/events/${id}`, payload);
    return data.event;
  },

  async remove(id) {
    const { data } = await http.delete(`/events/${id}`);
    return data;
  },

  async addSeats(id, seats) {
    const { data } = await http.post(`/events/${id}/add-seats`, { seats });
    return data.event;
  },

  async uploadImage(file) {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.readAsDataURL(file);
    });
    const base64 = String(dataUrl).split(',')[1] || '';
    const { data } = await http.post('/events/upload-image', {
      filename: file.name,
      mimeType: file.type,
      dataBase64: base64,
    });
    return data.imageUrl;
  },
};
