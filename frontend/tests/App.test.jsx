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

  it('renders 404 page for unknown routes', () => {
    renderWithAuth({}, ['/unknown-route']);
    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Page not found/i })).toBeInTheDocument();
  });
});
