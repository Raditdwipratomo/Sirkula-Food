// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthPage } from './AuthPage';

const mockSignIn = vi.fn();
const mockSignUp = vi.fn();
const mockSignInDemo = vi.fn();
const mockResetPassword = vi.fn();

vi.mock('@/features/auth/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    isLoading: false,
    signIn: mockSignIn,
    signUp: mockSignUp,
    signInDemo: mockSignInDemo,
    signOut: vi.fn(),
    resetPassword: mockResetPassword,
    updateProfileName: vi.fn(),
  }),
}));

function renderAuth(initialEntry = '/auth') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/" element={<div>Beranda</div>} />
        <Route path="/app" element={<div>Dashboard</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('AuthPage', () => {
  beforeEach(() => {
    mockSignIn.mockReset().mockResolvedValue({});
    mockSignUp.mockReset().mockResolvedValue({});
    mockSignInDemo.mockReset().mockResolvedValue({});
    mockResetPassword.mockReset().mockResolvedValue({});
  });

  afterEach(() => {
    cleanup();
  });

  it('menampilkan form Masuk secara default dan dapat beralih ke mode Daftar', async () => {
    const user = userEvent.setup();
    renderAuth('/auth');

    expect(
      screen.getByRole('heading', { name: 'Masuk ke akun' })
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Kata sandi')).toBeInTheDocument();
    expect(screen.getByText('Alur Pengolahan Sirkular')).toBeInTheDocument();
    expect(
      screen.queryByText('Catatan harian tersinkron')
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Pantau Pola Harian')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Daftar' }));

    expect(
      screen.getByRole('heading', { name: 'Buat akun baru' })
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Nama lengkap')).toBeInTheDocument();
  });

  it('langsung menampilkan form Register saat dibuka lewat /auth?mode=register', () => {
    renderAuth('/auth?mode=register');

    expect(
      screen.getByRole('heading', { name: 'Buat akun baru' })
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Nama lengkap')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Daftar' })).toBeInTheDocument();
  });

  it('menampilkan pesan validasi saat submit kosong, mereset error saat ganti mode, dan mendukung toggle kata sandi', async () => {
    const user = userEvent.setup();
    renderAuth('/auth');

    const passwordInput = screen.getByLabelText('Kata sandi');
    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(
      screen.getByRole('button', { name: 'Tampilkan kata sandi' })
    );
    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(
      screen.getByRole('button', { name: 'Sembunyikan kata sandi' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Masuk' }));

    expect(await screen.findByText('Email wajib diisi.')).toBeInTheDocument();
    expect(
      screen.getByText('Kata sandi minimal 8 karakter.')
    ).toBeInTheDocument();
    expect(mockSignIn).not.toHaveBeenCalled();

    // Berpindah ke Daftar lalu kembali ke Masuk membersihkan error validasi lama
    await user.click(screen.getByRole('button', { name: 'Daftar' }));
    await user.click(screen.getByRole('button', { name: 'Masuk' }));
    expect(screen.queryByText('Email wajib diisi.')).not.toBeInTheDocument();
  });

  it('membuka dialog lupa kata sandi serta dialog syarat & ketentuan', async () => {
    const user = userEvent.setup();
    renderAuth('/auth');

    await user.click(screen.getByRole('button', { name: 'Lupa kata sandi?' }));
    expect(
      await screen.findByRole('heading', { name: 'Atur ulang kata sandi' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Batal' }));
    await user.click(screen.getByRole('button', { name: 'Syarat & Ketentuan' }));
    expect(
      await screen.findByRole('heading', {
        name: 'Syarat & Kebijakan Privasi SirkulaFood',
      })
    ).toBeInTheDocument();
  });
});
