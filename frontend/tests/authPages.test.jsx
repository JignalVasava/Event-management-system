import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../src/context/AuthContext.jsx';
import { AdminRoute } from '../src/guards/AdminRoute.jsx';
import { ProtectedRoute } from '../src/guards/ProtectedRoute.jsx';
import { LoginPage } from '../src/pages/LoginPage.jsx';
import { RegisterPage } from '../src/pages/RegisterPage.jsx';

function renderAuthRouter(initialEntry, authOverrides = {}) {
  const authValue = {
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

  return {
    authValue,
    ...render(
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/" element={<div>Home Landing</div>} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/bookings" element={<div>Protected Bookings View</div>} />
            </Route>
            <Route element={<AdminRoute />}>
              <Route path="/admin/events" element={<div>Admin Events View</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    ),
  };
}

describe('Auth Pages & Route Guards', () => {
  it('redirects unauthenticated users from ProtectedRoute to /login', () => {
    renderAuthRouter('/bookings');
    expect(screen.getByRole('heading', { name: /Sign in to SPARK/i })).toBeInTheDocument();
  });

  it('redirects non-admin USER away from AdminRoute to /', () => {
    renderAuthRouter('/admin/events', {
      isAuthenticated: true,
      isAdmin: false,
      user: { id: 1, name: 'Student', email: 's@campus.edu', role: 'USER' },
      token: 'jwt',
    });
    expect(screen.getByText('Home Landing')).toBeInTheDocument();
  });

  it('allows ADMIN user into AdminRoute', () => {
    renderAuthRouter('/admin/events', {
      isAuthenticated: true,
      isAdmin: true,
      user: { id: 1, name: 'Admin', email: 'a@campus.edu', role: 'ADMIN' },
      token: 'jwt',
    });
    expect(screen.getByText('Admin Events View')).toBeInTheDocument();
  });

  it('validates LoginPage fields, toggles password visibility, and displays backend errors', async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn().mockRejectedValue({
      response: { data: { error: { message: 'Invalid email or password' } } },
    });
    renderAuthRouter('/login', { login: loginMock });

    await user.click(screen.getByRole('button', { name: /Sign In/i }));
    expect(screen.getByText(/Please enter a valid email address/i)).toBeInTheDocument();

    const passwordInput = screen.getByLabelText(/^Password$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: /Show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.type(screen.getByLabelText(/Email address/i), 'diya@campus.edu');
    await user.type(passwordInput, 'WrongPass123');
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password');
    });
  });

  it('submits RegisterPage and navigates to /login with status banner', async () => {
    const user = userEvent.setup();
    const registerMock = vi.fn().mockResolvedValue({
      id: 5,
      name: 'Aarav Patel',
      email: 'aarav@campus.edu',
      role: 'USER',
    });

    renderAuthRouter('/register', { register: registerMock });

    await user.type(screen.getByLabelText(/Full name/i), 'Aarav Patel');
    await user.type(screen.getByLabelText(/Email address/i), 'aarav@campus.edu');
    await user.type(screen.getByLabelText(/^Password$/i), 'StrongPass123!');
    await user.click(screen.getByRole('button', { name: /Sign Up/i }));

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith({
        name: 'Aarav Patel',
        email: 'aarav@campus.edu',
        password: 'StrongPass123!',
      });
      expect(screen.getByText(/Account created successfully/i)).toBeInTheDocument();
    });
  });
});
