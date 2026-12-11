import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import gsap from 'gsap';
import { AlertTriangle, Check, Eye, EyeOff, X } from 'lucide-react';
import { toast } from 'sonner';
import { LogoMark } from '@/components/illustrations';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/features/auth/AuthContext';
import { AuthShowcasePanel } from '@/features/auth/AuthShowcasePanel';
import {
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  type LoginFormValues,
  type RegisterFormValues,
} from '@/features/auth/schemas';
import { env } from '@/lib/env';
import type { UserRole } from '@/types/database';
import './AuthPage.css';

export function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const mode: 'login' | 'register' =
    searchParams.get('mode') === 'register' ? 'register' : 'login';

  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [registrationNotice, setRegistrationNotice] = useState<string | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const formContentRef = useRef<HTMLDivElement | null>(null);

  const { user, signIn, signUp, signInDemo, resetPassword } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate('/app', { replace: true });
    }
  }, [user, navigate]);

  // Transisi masuk halaman yang halus dan tenang
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-gsap="auth-shell"]',
        { autoAlpha: 0, y: 12 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.55,
          ease: 'power3.out',
          clearProps: 'transform,opacity,visibility',
        }
      );
    }, root);

    return () => ctx.revert();
  }, []);

  const switchAuthMode = (nextMode: 'login' | 'register') => {
    if (nextMode === mode) return;
    setServerError(null);
    setRegistrationNotice(null);
    setSearchParams(nextMode === 'register' ? { mode: 'register' } : {});

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (formContentRef.current && !prefersReducedMotion) {
      gsap.killTweensOf(formContentRef.current);
      gsap.fromTo(
        formContentRef.current,
        { autoAlpha: 0, y: 6 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.32,
          ease: 'power2.out',
          clearProps: 'transform,opacity,visibility',
        }
      );
    }
  };

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
    },
  });

  async function onLoginSubmit(values: LoginFormValues) {
    setServerError(null);
    setIsSubmitting(true);
    try {
      const { error } = await signIn(values);
      if (error) {
        setServerError(error);
        return;
      }
      toast.success('Selamat datang kembali di SirkulaFood!');
      navigate('/app');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function onRegisterSubmit(values: RegisterFormValues) {
    setServerError(null);
    setRegistrationNotice(null);
    setIsSubmitting(true);
    try {
      const { error, requiresEmailConfirmation } = await signUp(values);
      if (error) {
        setServerError(error);
        return;
      }
      if (requiresEmailConfirmation) {
        setRegistrationNotice(
          'Pendaftaran diterima. Cek inbox dan folder spam untuk tautan verifikasi, lalu masuk setelah email terverifikasi.'
        );
        return;
      }
      toast.success('Akun berhasil dibuat!');
      navigate('/app');
    } catch {
      setServerError(
        'Permintaan pendaftaran gagal dikirim. Periksa koneksi internet lalu coba lagi.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDemoLogin(role: UserRole) {
    setServerError(null);
    setIsSubmitting(true);
    try {
      const { error } = await signInDemo(role);
      if (error) {
        setServerError(error);
        return;
      }
      toast.success(
        role === 'admin'
          ? 'Masuk ke mode simulasi Admin.'
          : 'Masuk ke mode simulasi Pengguna.'
      );
      navigate('/app');
    } finally {
      setIsSubmitting(false);
    }
  }

  function openForgotDialog() {
    const typedEmail = loginForm.getValues('email').trim();
    if (typedEmail && !resetEmail) {
      setResetEmail(typedEmail);
    }
    setResetError(null);
    setForgotOpen(true);
  }

  async function handleResetSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = resetPasswordSchema.safeParse({ email: resetEmail });
    if (!parsed.success) {
      setResetError(
        parsed.error.issues[0]?.message ?? 'Format email belum valid.'
      );
      return;
    }

    setResetError(null);
    setIsResetting(true);
    try {
      const { error } = await resetPassword(parsed.data.email);
      if (error) {
        setResetError(error);
        return;
      }
      toast.success('Tautan atur ulang kata sandi telah dikirim ke email kamu.');
      setForgotOpen(false);
    } finally {
      setIsResetting(false);
    }
  }

  return (
    <main
      ref={containerRef}
      className="auth-page flex min-h-dvh items-center justify-center px-3 py-4 sm:px-6 sm:py-8"
    >
      <div
        data-gsap="auth-shell"
        className="auth-shell mx-auto grid w-full max-w-[1060px] rounded-[30px] p-3 sm:p-3.5 lg:min-h-[660px] lg:grid-cols-[0.93fr_1.07fr]"
      >
        {/* Kolom Kiri: Form Autentikasi */}
        <section className="flex flex-col justify-between px-4 py-5 sm:px-8 sm:py-7 lg:px-10 lg:py-8">
          {/* Baris Atas: Pill Brand & Tombol Kembali (khusus layar kecil) */}
          <div className="flex items-center justify-between gap-3">
            <Link
              to="/"
              className="group inline-flex items-center gap-2 rounded-full border border-[#C6D8CC] bg-white/60 py-1.5 pl-2 pr-3.5 text-[13px] font-semibold tracking-[-0.01em] text-[#0F4D2E] transition-colors hover:border-[#A4C3AE] hover:bg-white/90"
            >
              <LogoMark className="size-5 rounded-full transition-transform duration-200 group-hover:scale-105" />
              <span>SirkulaFood</span>
            </Link>

            <Link
              to="/"
              aria-label="Kembali ke beranda"
              title="Kembali ke beranda"
              className="grid size-9 place-items-center rounded-full border border-[#D4E2D8] bg-white/80 text-[#14231A] transition-colors hover:bg-white lg:hidden"
            >
              <X className="size-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Konten Form Tengah */}
          <div
            ref={formContentRef}
            className="mx-auto my-auto w-full max-w-[356px] py-8 lg:py-6"
          >
            {mode === 'login' ? (
              <form
                onSubmit={loginForm.handleSubmit(onLoginSubmit)}
                noValidate
                className="space-y-5"
              >
                <header className="text-center">
                  <h1 className="text-[26px] font-medium leading-tight tracking-[-0.025em] text-[#14231A] sm:text-[28px]">
                    Masuk ke akun
                  </h1>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#5B6B61]">
                    Lanjutkan pencatatan dan pantau sisa makanan harianmu
                  </p>
                </header>

                <div className="space-y-4 pt-1">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between px-3.5">
                      <label
                        htmlFor="login-email"
                        className="text-[12px] font-normal text-[#617267]"
                      >
                        Email
                      </label>
                    </div>
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      placeholder="nama@email.com"
                      aria-invalid={Boolean(loginForm.formState.errors.email)}
                      aria-describedby={
                        loginForm.formState.errors.email
                          ? 'login-email-error'
                          : undefined
                      }
                      className="auth-input h-12 w-full rounded-full px-5 text-[14px] text-[#14231A] placeholder:text-[#96A59B]"
                      {...loginForm.register('email')}
                    />
                    {loginForm.formState.errors.email ? (
                      <p
                        id="login-email-error"
                        className="mt-1.5 pl-4 text-[12px] text-[#A32B1F]"
                      >
                        {loginForm.formState.errors.email.message}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between px-3.5">
                      <label
                        htmlFor="login-password"
                        className="text-[12px] font-normal text-[#617267]"
                      >
                        Kata sandi
                      </label>
                      <button
                        type="button"
                        onClick={openForgotDialog}
                        className="text-[11.5px] font-medium text-[#16783F] transition-colors hover:text-[#0F4D2E] hover:underline underline-offset-4"
                      >
                        Lupa kata sandi?
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Masukkan kata sandi"
                        aria-invalid={Boolean(
                          loginForm.formState.errors.password
                        )}
                        aria-describedby={
                          loginForm.formState.errors.password
                            ? 'login-password-error'
                            : undefined
                        }
                        className="auth-input h-12 w-full rounded-full pl-5 pr-12 text-[14px] text-[#14231A] placeholder:text-[#96A59B]"
                        {...loginForm.register('password')}
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        aria-label={
                          showLoginPassword
                            ? 'Sembunyikan kata sandi'
                            : 'Tampilkan kata sandi'
                        }
                        className="absolute top-1/2 right-3.5 grid size-8 -translate-y-1/2 place-items-center rounded-full text-[#798A7F] transition-colors hover:text-[#14231A]"
                      >
                        {showLoginPassword ? (
                          <EyeOff className="size-4" aria-hidden="true" />
                        ) : (
                          <Eye className="size-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {loginForm.formState.errors.password ? (
                      <p
                        id="login-password-error"
                        className="mt-1.5 pl-4 text-[12px] text-[#A32B1F]"
                      >
                        {loginForm.formState.errors.password.message}
                      </p>
                    ) : null}
                  </div>
                </div>

                {serverError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-2xl border border-[#F1C4BE] bg-[#FCE6E3]/90 px-4 py-3 text-[12px] leading-relaxed text-[#A32B1F]"
                  >
                    <AlertTriangle
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{serverError}</span>
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-1 h-12 w-full cursor-pointer rounded-full bg-[#16783F] text-[14px] font-medium tracking-[-0.01em] text-white shadow-[0_12px_24px_-10px_rgba(22,120,63,0.52)] transition-all duration-150 hover:bg-[#0F4D2E] active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60"
                >
                  {isSubmitting ? 'Memproses...' : 'Masuk'}
                </button>

                {!env.isConfigured ? (
                  <div className="space-y-2.5 pt-1">
                    <p className="text-center text-[11px] text-[#6B7C71]">
                      Mode simulasi lokal (tanpa Supabase)
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => handleDemoLogin('staff')}
                        className="h-11 cursor-pointer rounded-full border border-[#C8D8CE] bg-white/50 text-[12.5px] font-medium text-[#14231A] transition-colors hover:bg-white/90 disabled:opacity-50"
                      >
                        Demo Pengguna
                      </button>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => handleDemoLogin('admin')}
                        className="h-11 cursor-pointer rounded-full border border-[#C8D8CE] bg-white/50 text-[12.5px] font-medium text-[#14231A] transition-colors hover:bg-white/90 disabled:opacity-50"
                      >
                        Demo Admin
                      </button>
                    </div>
                  </div>
                ) : null}
              </form>
            ) : (
              <form
                onSubmit={registerForm.handleSubmit(onRegisterSubmit)}
                noValidate
                className="space-y-5"
              >
                <header className="text-center">
                  <h1 className="text-[26px] font-medium leading-tight tracking-[-0.025em] text-[#14231A] sm:text-[28px]">
                    Buat akun baru
                  </h1>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#5B6B61]">
                    Mulai catat dan kelola sisa makanan harianmu
                  </p>
                </header>

                <div className="space-y-3.5 pt-1">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between px-3.5">
                      <label
                        htmlFor="reg-name"
                        className="text-[12px] font-normal text-[#617267]"
                      >
                        Nama lengkap
                      </label>
                    </div>
                    <input
                      id="reg-name"
                      type="text"
                      autoComplete="name"
                      placeholder="Raka Pratama"
                      aria-invalid={Boolean(
                        registerForm.formState.errors.fullName
                      )}
                      aria-describedby={
                        registerForm.formState.errors.fullName
                          ? 'reg-name-error'
                          : undefined
                      }
                      className="auth-input h-12 w-full rounded-full px-5 text-[14px] text-[#14231A] placeholder:text-[#96A59B]"
                      {...registerForm.register('fullName')}
                    />
                    {registerForm.formState.errors.fullName ? (
                      <p
                        id="reg-name-error"
                        className="mt-1.5 pl-4 text-[12px] text-[#A32B1F]"
                      >
                        {registerForm.formState.errors.fullName.message}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between px-3.5">
                      <label
                        htmlFor="reg-email"
                        className="text-[12px] font-normal text-[#617267]"
                      >
                        Email
                      </label>
                    </div>
                    <input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      placeholder="nama@email.com"
                      aria-invalid={Boolean(
                        registerForm.formState.errors.email
                      )}
                      aria-describedby={
                        registerForm.formState.errors.email
                          ? 'reg-email-error'
                          : undefined
                      }
                      className="auth-input h-12 w-full rounded-full px-5 text-[14px] text-[#14231A] placeholder:text-[#96A59B]"
                      {...registerForm.register('email')}
                    />
                    {registerForm.formState.errors.email ? (
                      <p
                        id="reg-email-error"
                        className="mt-1.5 pl-4 text-[12px] text-[#A32B1F]"
                      >
                        {registerForm.formState.errors.email.message}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between px-3.5">
                      <label
                        htmlFor="reg-password"
                        className="text-[12px] font-normal text-[#617267]"
                      >
                        Kata sandi
                      </label>
                      <span className="text-[11px] text-[#77887D]">
                        Min. 8 karakter
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        id="reg-password"
                        type={showRegPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Buat kata sandi"
                        aria-invalid={Boolean(
                          registerForm.formState.errors.password
                        )}
                        aria-describedby={
                          registerForm.formState.errors.password
                            ? 'reg-password-error'
                            : undefined
                        }
                        className="auth-input h-12 w-full rounded-full pl-5 pr-12 text-[14px] text-[#14231A] placeholder:text-[#96A59B]"
                        {...registerForm.register('password')}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword((prev) => !prev)}
                        aria-label={
                          showRegPassword
                            ? 'Sembunyikan kata sandi'
                            : 'Tampilkan kata sandi'
                        }
                        className="absolute top-1/2 right-3.5 grid size-8 -translate-y-1/2 place-items-center rounded-full text-[#798A7F] transition-colors hover:text-[#14231A]"
                      >
                        {showRegPassword ? (
                          <EyeOff className="size-4" aria-hidden="true" />
                        ) : (
                          <Eye className="size-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {registerForm.formState.errors.password ? (
                      <p
                        id="reg-password-error"
                        className="mt-1.5 pl-4 text-[12px] text-[#A32B1F]"
                      >
                        {registerForm.formState.errors.password.message}
                      </p>
                    ) : null}
                  </div>
                </div>

                {serverError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-2xl border border-[#F1C4BE] bg-[#FCE6E3]/90 px-4 py-3 text-[12px] leading-relaxed text-[#A32B1F]"
                  >
                    <AlertTriangle
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{serverError}</span>
                  </div>
                ) : null}

                {registrationNotice ? (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 rounded-2xl border border-[#B8E1C6] bg-[#E3F4E9] px-4 py-3 text-[12px] leading-relaxed text-[#0F4D2E]"
                  >
                    <Check
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{registrationNotice}</span>
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-1 h-12 w-full cursor-pointer rounded-full bg-[#16783F] text-[14px] font-medium tracking-[-0.01em] text-white shadow-[0_12px_24px_-10px_rgba(22,120,63,0.52)] transition-all duration-150 hover:bg-[#0F4D2E] active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60"
                >
                  {isSubmitting ? 'Membuat akun...' : 'Daftar'}
                </button>
              </form>
            )}
          </div>

          {/* Footer Kiri-Kanan (Mengikuti Komposisi Referensi) */}
          <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-4 text-[12px] text-[#617267]">
            <p>
              {mode === 'login' ? (
                <>
                  Belum punya akun?{' '}
                  <button
                    type="button"
                    onClick={() => switchAuthMode('register')}
                    className="cursor-pointer font-medium text-[#14231A] underline decoration-[#14231A]/35 underline-offset-4 transition-colors hover:text-[#16783F] hover:decoration-[#16783F]"
                  >
                    Daftar
                  </button>
                </>
              ) : (
                <>
                  Sudah punya akun?{' '}
                  <button
                    type="button"
                    onClick={() => switchAuthMode('login')}
                    className="cursor-pointer font-medium text-[#14231A] underline decoration-[#14231A]/35 underline-offset-4 transition-colors hover:text-[#16783F] hover:decoration-[#16783F]"
                  >
                    Masuk
                  </button>
                </>
              )}
            </p>

            <button
              type="button"
              onClick={() => setTermsOpen(true)}
              className="cursor-pointer text-[#5B6B61] underline decoration-[#5B6B61]/35 underline-offset-4 transition-colors hover:text-[#14231A]"
            >
              Syarat &amp; Ketentuan
            </button>
          </footer>
        </section>

        {/* Kolom Kanan: Foto Editorial & Kartu Kontekstual SirkulaFood */}
        <AuthShowcasePanel mode={mode} />

        {/* Dialog Lupa Kata Sandi */}
        <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
          <DialogContent className="max-w-sm rounded-[24px]">
            <DialogHeader>
              <DialogTitle className="text-[#14231A]">
                Atur ulang kata sandi
              </DialogTitle>
              <DialogDescription>
                Masukkan email akunmu untuk menerima tautan atur ulang kata
                sandi.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleResetSubmit} noValidate className="space-y-4 pt-2">
              <div>
                <Input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => {
                    setResetEmail(e.target.value);
                    if (resetError) setResetError(null);
                  }}
                  placeholder="nama@email.com"
                  aria-label="Email untuk atur ulang kata sandi"
                  aria-invalid={Boolean(resetError)}
                  className="h-11 rounded-full border-[#D5E3D9] px-4"
                />
                {resetError ? (
                  <p className="mt-1.5 pl-3 text-xs text-[#A32B1F]">
                    {resetError}
                  </p>
                ) : null}
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setForgotOpen(false)}
                  className="rounded-full"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isResetting}
                  className="rounded-full bg-[#16783F] text-white hover:bg-[#0F4D2E]"
                >
                  {isResetting ? 'Mengirim...' : 'Kirim tautan'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Dialog Syarat & Kebijakan Privasi */}
        <Dialog open={termsOpen} onOpenChange={setTermsOpen}>
          <DialogContent className="max-w-md rounded-[24px]">
            <DialogHeader>
              <DialogTitle className="text-[#14231A]">
                Syarat &amp; Kebijakan Privasi SirkulaFood
              </DialogTitle>
              <DialogDescription>
                Prinsip keamanan data dan pengelolaan sisa makanan harian.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2.5 text-xs leading-relaxed text-[#5B6B61]">
              <p>
                1. Data porsi, berat sisa, dan tindakan sirkular dibatasi hanya
                untuk akunmu melalui Row Level Security (RLS), serta dapat
                dipantau secara agregat oleh Admin Platform.
              </p>
              <p>
                2. Fitur AI Insights hanya menganalisis metrik deterministik
                catatan limbah untuk memberikan rekomendasi pencegahan dan
                pengolahan sirkular.
              </p>
              <p>
                3. Sistem mengunci sisa makan di piring agar tidak pernah
                direkomendasikan untuk konsumsi manusia.
              </p>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </main>
  );
}
