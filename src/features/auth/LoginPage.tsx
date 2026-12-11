import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { authService } from '../../services/authService';
import { isSupabaseConfigured } from '../../services/supabaseClient';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/FormFields';
import { useToast } from '../../components/ui/Toast';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(4, 'Password is required'),
});

type LoginValues = z.infer<typeof loginSchema>;

export function GoogleIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function LoginPage() {
  const { t } = useTranslation();
  const { signIn, signInWithGoogle } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = (location.state as { from?: string } | null)?.from || '/dashboard';

  const [formError, setFormError] = useState<string | null>(null);
  const [googleConfigHelp, setGoogleConfigHelp] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  const demoAccounts = authService.listDemoAccounts();

  const onSubmit = async (values: LoginValues) => {
    setFormError(null);
    try {
      await signIn(values);
      showToast('Signed in successfully');
      navigate(returnTo, { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'ACCOUNT_SUSPENDED') {
        setFormError(t('auth.suspendedError'));
      } else if (msg === 'INVALID_CREDENTIALS' || msg.includes('Invalid login credentials')) {
        setFormError(t('auth.invalidCredentials'));
      } else {
        setFormError(msg || t('auth.invalidCredentials'));
      }
    }
  };

  const handleGoogleSignIn = async () => {
    setFormError(null);
    setGoogleConfigHelp(false);
    setGoogleLoading(true);
    try {
      await signInWithGoogle({ returnTo });
    } catch (err) {
      setGoogleLoading(false);
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'GOOGLE_PROVIDER_NOT_ENABLED') {
        setGoogleConfigHelp(true);
        setFormError(
          'Google Sign-In is not enabled in Supabase yet. Enable Google under Authentication → Providers in your Supabase Dashboard.',
        );
      } else {
        setFormError(msg || 'Unable to start Google sign-in.');
      }
    }
  };

  const quickLogin = async (email: string, password: string) => {
    setFormError(null);
    try {
      await signIn({ email, password });
      showToast('Signed in with demo account');
      navigate(returnTo, { replace: true });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t('auth.invalidCredentials'));
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="grid gap-6 md:grid-cols-12">
        <div className="card-surface p-6 md:col-span-7">
          <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl border border-[#E5E0D5] bg-[#FBF9F4] p-1">
            <NavLink
              to="/login"
              state={location.state}
              className={({ isActive }) =>
                `flex min-h-[44px] items-center justify-center rounded-lg px-3 text-sm transition-colors ${
                  isActive
                    ? 'bg-[#1F6B45] font-extrabold text-white shadow-xs'
                    : 'font-semibold text-[#12372A] hover:bg-[#E3F1E8]'
                }`
              }
            >
              {t('nav.login')}
            </NavLink>
            <NavLink
              to="/signup"
              state={location.state}
              className={({ isActive }) =>
                `flex min-h-[44px] items-center justify-center rounded-lg px-3 text-sm transition-colors ${
                  isActive
                    ? 'bg-[#1F6B45] font-extrabold text-white shadow-xs'
                    : 'font-semibold text-[#12372A] hover:bg-[#E3F1E8]'
                }`
              }
            >
              {t('nav.signup')}
            </NavLink>
          </div>
          <h1 className="text-2xl font-extrabold text-[#12372A]">{t('auth.loginTitle')}</h1>
          <p className="mt-1 text-sm text-[#4A534D]">{t('auth.loginSubtitle')}</p>

          {isSupabaseConfigured && (
            <div className="mt-5">
              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                disabled={googleLoading}
                className="flex min-h-[46px] w-full items-center justify-center gap-3 rounded-xl border border-[#CFC9BA] bg-white px-4 py-2.5 text-sm font-bold text-[#12372A] shadow-sm transition-colors hover:bg-[#FBF9F4] disabled:opacity-60"
              >
                <GoogleIcon />
                <span>{googleLoading ? 'Redirecting to Google...' : 'Continue with Google'}</span>
              </button>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-[#E5E0D5]" />
                <span className="text-xs font-semibold uppercase tracking-wide text-[#555F59]">
                  or sign in with email
                </span>
                <div className="h-px flex-1 bg-[#E5E0D5]" />
              </div>

              {googleConfigHelp && (
                <div className="mb-4 rounded-xl border border-[#C8962E]/50 bg-[#F6EBD3]/65 p-3 text-xs text-[#12372A]">
                  <p className="font-bold">Enable Google Provider in Supabase Dashboard:</p>
                  <ol className="mt-1 list-decimal space-y-0.5 pl-4">
                    <li>Create a Google OAuth Client ID with callback URI <code className="font-semibold">https://jzcqanzjswfygajjkyuh.supabase.co/auth/v1/callback</code>.</li>
                    <li>
                      Open{' '}
                      <a
                        href="https://supabase.com/dashboard/project/jzcqanzjswfygajjkyuh/auth/providers"
                        target="_blank"
                        rel="noreferrer"
                        className="font-bold text-[#1F6B45] underline"
                      >
                        Supabase Auth → Providers → Google
                      </a>
                      , toggle it ON, and paste your Client ID & Client Secret.
                    </li>
                  </ol>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
            <Input
              label={t('auth.email')}
              type="email"
              required
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label={t('auth.password')}
              type="password"
              required
              error={errors.password?.message}
              {...register('password')}
            />

            {formError && (
              <p role="alert" className="rounded-xl bg-[#FDECEC] p-3 text-sm font-medium text-[#B3261E]">
                {formError}
              </p>
            )}

            <Button type="submit" loading={isSubmitting} className="w-full">
              {t('nav.login')}
            </Button>
          </form>

          <p className="mt-5 text-sm text-[#4A534D]">
            {t('auth.noAccount')}{' '}
            <Link to="/signup" className="font-bold text-[#1F6B45] hover:underline">
              {t('nav.signup')}
            </Link>
          </p>
        </div>

        <div className="card-surface space-y-5 bg-[#F6EBD3]/45 p-6 md:col-span-5">
          <div>
            <h2 className="text-base font-extrabold text-[#12372A]">{t('auth.demoAccounts')}</h2>
            <p className="mt-1 text-xs text-[#4A534D]">
              One-click sign in (password: <code className="font-bold">demo123</code>) — persists across refreshes in Supabase.
            </p>
            <div className="mt-3 space-y-2">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => void quickLogin(acc.email, acc.password)}
                  className="flex min-h-[44px] w-full flex-col items-start rounded-xl border border-[#C8962E]/40 bg-white px-3.5 py-2 text-left transition-colors hover:bg-[#E3F1E8]"
                >
                  <span className="text-sm font-bold text-[#12372A]">{acc.label}</span>
                  <span className="text-xs text-[#555F59]">{acc.email}</span>
                </button>
              ))}
            </div>
          </div>

          {isSupabaseConfigured && (
            <div className="space-y-3 border-t border-[#C8962E]/30 pt-4">
              <div className="flex items-center gap-2 text-[#12372A]">
                <ShieldCheck className="h-4 w-4 text-[#1F6B45]" aria-hidden="true" />
                <h3 className="text-sm font-extrabold">Supabase Cloud Auth Connected</h3>
              </div>
              <p className="text-xs leading-relaxed text-[#4A534D]">
                Every sign-in, quality sample, batch, waste log, and order is saved directly to Supabase.
              </p>
              <ul className="space-y-1.5 text-xs text-[#313A34]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1F6B45]" />
                  <span>Google & email accounts persist across page reloads.</span>
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
