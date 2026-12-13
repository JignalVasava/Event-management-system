import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../src/App.jsx';
import { AuthContext } from '../src/context/AuthContext.jsx';

function renderWithAuth(authOverrides = {}, initialEntries = ['/']) {
  const value = {
    user: null,
    token: null,
    loading: false,
    isAuthenticated: false,
    isAdmin: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    ...authOverrides,
  };

  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={initialEntries}>
        <App />
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('App routing and SPARK brand', () => {
  it('renders the SPARK hero, discovery heading, and footer on homepage', () => {
    renderWithAuth();
    expect(screen.getAllByRole('link', { name: /SPARK Home/i })).toHaveLength(2);
    expect(screen.getByText(/DON'T JUST/i)).toBeInTheDocument();
    expect(screen.getByText(/HEAR ABOUT IT\./i)).toBeInTheDocument();
    expect(screen.getByText(/CORE MEMORY/i)).toBeInTheDocument();
    expect(screen.getByText(/Good plans start here\./i)).toBeInTheDocument();
  });

  it('hides My tickets link on Admin Dashboard routes while keeping it on regular pages', () => {
    const adminAuth = {
      user: { id: 1, name: 'Admin', email: 'admin@spark.local', role: 'ADMIN' },
      token: 'jwt',
      loading: false,
      isAuthenticated: true,
      isAdmin: true,
    };

    const { unmount } = renderWithAuth(adminAuth, ['/']);
    expect(screen.getByRole('link', { name: /My tickets/i })).toBeInTheDocument();
    unmount();

    renderWithAuth(adminAuth, ['/admin/events']);
    expect(screen.queryByRole('link', { name: /My tickets/i })).not.toBeInTheDocument();
  });

  it('renders 404 page for unknown routes', () => {
    renderWithAuth({}, ['/unknown-route']);
    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Page not found/i })).toBeInTheDocument();
  });
});
