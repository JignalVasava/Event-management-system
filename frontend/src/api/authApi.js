import { http } from './http';

export const authApi = {
  async register(payload) {
    const { data } = await http.post('/auth/register', payload);
    return data;
  },

  async login(payload) {
    const { data } = await http.post('/auth/login', payload);
    return data;
  },

  async me() {
    const { data } = await http.get('/auth/me');
    return data;
  },
};
