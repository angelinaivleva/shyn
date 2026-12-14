import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../design';
import { AuthProvider } from '../context/AuthContext';
import Register from './Register';
import Login from './Login';
import * as authApi from '../api/auth';

vi.mock('../api/auth', () => ({
  login: vi.fn(),
  register: vi.fn(),
  me: vi.fn(),
}));

function renderAt(path, element) {
  return render(
    <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path={path} element={element} />
            <Route path="/trips" element={<p>Trips page</p>} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe('Register page', () => {
  it('renders the form fields', () => {
    renderAt('/register', <Register />);
    expect(screen.getByLabelText(/display name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
  });

  it('shows field errors on empty submit and does not call the API', async () => {
    const user = userEvent.setup();
    renderAt('/register', <Register />);
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText('Display name is required')).toBeInTheDocument();
    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('rejects a weak password client-side', async () => {
    const user = userEvent.setup();
    renderAt('/register', <Register />);
    await user.type(screen.getByLabelText(/display name/i), 'Aru');
    await user.type(screen.getByLabelText(/email/i), 'aru@shyn.kz');
    await user.type(screen.getByLabelText(/^password/i), 'abcdefgh');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText(/letter and one digit/i)).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('submits trimmed values without a role and stores the token', async () => {
    authApi.register.mockResolvedValue({
      token: 'jwt-token',
      user: { id: 9, email: 'aru@shyn.kz', displayName: 'Aru', role: 'HIKER', blocked: false },
    });
    const user = userEvent.setup();
    renderAt('/register', <Register />);
    await user.type(screen.getByLabelText(/display name/i), '  Aru  ');
    await user.type(screen.getByLabelText(/email/i), ' aru@shyn.kz ');
    await user.type(screen.getByLabelText(/^password/i), 'passw0rd');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText('Trips page')).toBeInTheDocument();
    expect(authApi.register).toHaveBeenCalledWith({
      displayName: 'Aru',
      email: 'aru@shyn.kz',
      password: 'passw0rd',
    });
    expect(authApi.register.mock.calls[0][0]).not.toHaveProperty('role');
    expect(localStorage.getItem('shyn.token')).toBe('jwt-token');
  });

  it('maps server fieldErrors onto fields', async () => {
    authApi.register.mockRejectedValue({
      response: {
        status: 409,
        data: { status: 409, message: 'Email already registered', fieldErrors: [{ field: 'email', message: 'Email already registered' }] },
      },
    });
    const user = userEvent.setup();
    renderAt('/register', <Register />);
    await user.type(screen.getByLabelText(/display name/i), 'Aru');
    await user.type(screen.getByLabelText(/email/i), 'aru@shyn.kz');
    await user.type(screen.getByLabelText(/^password/i), 'passw0rd');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect((await screen.findAllByText('Email already registered')).length).toBeGreaterThan(0);
  });
});

describe('Login page', () => {
  it('shows field errors on empty submit and does not call the API', async () => {
    const user = userEvent.setup();
    renderAt('/login', <Login />);
    await user.click(screen.getByRole('button', { name: /log in/i }));
    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it('shows the server message on bad credentials', async () => {
    authApi.login.mockRejectedValue({
      response: { status: 401, data: { status: 401, message: 'Bad credentials', fieldErrors: [] } },
    });
    const user = userEvent.setup();
    renderAt('/login', <Login />);
    await user.type(screen.getByLabelText(/email/i), 'hiker@shyn.kz');
    await user.type(screen.getByLabelText(/password/i), 'wrongpass1');
    await user.click(screen.getByRole('button', { name: /log in/i }));
    expect((await screen.findAllByText('Bad credentials')).length).toBeGreaterThan(0);
  });
});
