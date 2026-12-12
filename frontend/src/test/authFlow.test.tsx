import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../api/auth.api';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';

vi.mock('../api/auth.api');

function renderWithProviders(ui: React.ReactElement, initialEntries = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <ToastProvider>{ui}</ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Frontend Authentication & Route Protection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('logs in a user and redirects to /events', async () => {
    vi.mocked(authApi.loginUserApi).mockResolvedValue({
      token: 'jwt-token-123',
      user: { id: 'u1', name: 'Alice', email: 'alice@test.com', role: 'USER' },
    });

    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/events" element={<div>Events Dashboard Mock</div>} />
      </Routes>,
      ['/login'],
    );

    await user.type(screen.getByLabelText(/email address/i), 'alice@test.com');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Events Dashboard Mock')).toBeInTheDocument();
    });
    expect(localStorage.getItem('stagepass_auth_token')).toBe('jwt-token-123');
  });

  it('displays error message when login fails', async () => {
    vi.mocked(authApi.loginUserApi).mockRejectedValue(new Error('Invalid email or password'));

    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
      </Routes>,
      ['/login'],
    );

    await user.type(screen.getByLabelText(/email address/i), 'bad@test.com');
    await user.type(screen.getByLabelText(/^password$/i), 'WrongPass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/invalid email or password/i);
    });
  });

  it('validates matching passwords on registration page', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
      </Routes>,
      ['/register'],
    );

    await user.type(screen.getByLabelText(/full name/i), 'Bob Builder');
    await user.type(screen.getByLabelText(/email address/i), 'bob@test.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass123!');
    await user.type(screen.getByLabelText(/confirm password/i), 'DifferentPass!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/passwords do not match/i);
    expect(authApi.registerUserApi).not.toHaveBeenCalled();
  });

  it('redirects unauthenticated visitors from protected routes and blocks regular users from /admin', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<div>Login Gate</div>} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute requiredRole="ADMIN">
              <div>Admin Secret</div>
            </ProtectedRoute>
          }
        />
      </Routes>,
      ['/admin'],
    );

    await waitFor(() => {
      expect(screen.getByText('Login Gate')).toBeInTheDocument();
    });
    expect(screen.queryByText('Admin Secret')).not.toBeInTheDocument();
  });
});
