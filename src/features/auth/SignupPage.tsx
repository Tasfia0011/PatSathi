import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { isSupabaseConfigured } from '../../services/supabaseClient';
import { formatDistrict, JUTE_DISTRICTS } from '../../utils/format';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormFields';
import { useToast } from '../../components/ui/Toast';
import { GoogleIcon } from './LoginPage';

const signupSchema = z.object({
  name: z.string().min(2, 'Please enter your full name'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['farmer', 'buyer', 'trader']),
  district: z.string().min(1, 'Select a district'),
  phone: z.string().optional(),
});

type SignupValues = z.infer<typeof signupSchema>;

export function SignupPage() {
  const { t, i18n } = useTranslation();
  const { signUp, signInWithGoogle } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState<string | null>(null);
  const [googleConfigHelp, setGoogleConfigHelp] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      role: 'farmer',
      district: 'Faridpur',
    },
  });

  const selectedRole = watch('role');
  const selectedDistrict = watch('district');
  const selectedPhone = watch('phone');

  const onSubmit = async (values: SignupValues) => {
    setFormError(null);
    setConfirmationSent(null);
    try {
      await signUp({
        ...values,
        preferredLanguage: i18n.language === 'bn' ? 'bn' : 'en',
      });
      showToast('Account created!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create account.';
      if (msg === 'EMAIL_CONFIRMATION_REQUIRED') {
        setConfirmationSent(
          `Confirmation link sent to ${values.email}. Please check your inbox and verify your email to sign in.`,
        );
      } else {
        setFormError(msg);
      }
    }
  };

  const handleGoogleSignUp = async () => {
    setFormError(null);
    setGoogleConfigHelp(false);
    setGoogleLoading(true);
    try {
      await signInWithGoogle({
        role: selectedRole,
        district: selectedDistrict,
        phone: selectedPhone,
        preferredLanguage: i18n.language === 'bn' ? 'bn' : 'en',
        returnTo: '/dashboard',
      });
    } catch (err) {
      setGoogleLoading(false);
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'GOOGLE_PROVIDER_NOT_ENABLED') {
        setGoogleConfigHelp(true);
        setFormError(
          'Google Sign-Up is not enabled in Supabase yet. Enable Google under Authentication → Providers in your Supabase Dashboard.',
        );
      } else {
        setFormError(msg || 'Unable to start Google sign-up.');
      }
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <div className="card-surface p-6 sm:p-8">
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
        <h1 className="text-2xl font-extrabold text-[#12372A]">{t('auth.signupTitle')}</h1>
        <p className="mt-1 text-sm text-[#4A534D]">{t('auth.signupSubtitle')}</p>

        {isSupabaseConfigured && (
          <div className="mt-5 rounded-2xl border border-[#1F6B45]/25 bg-[#E3F1E8]/45 p-4">
            <p className="mb-3 text-xs font-semibold text-[#12372A]">
              {t('auth.signupGoogleHint')}
            </p>
            <button
              type="button"
              onClick={() => void handleGoogleSignUp()}
              disabled={googleLoading}
              className="flex min-h-[46px] w-full items-center justify-center gap-3 rounded-xl border border-[#CFC9BA] bg-white px-4 py-2.5 text-sm font-bold text-[#12372A] shadow-sm transition-colors hover:bg-[#FBF9F4] disabled:opacity-60"
            >
              <GoogleIcon />
              <span>{googleLoading ? t('auth.redirectingGoogle') : t('auth.signupGoogle')}</span>
            </button>
            {googleConfigHelp && (
              <div className="mt-3 rounded-xl border border-[#C8962E]/50 bg-[#F6EBD3]/75 p-3 text-xs text-[#12372A]">
                <p className="font-bold">Enable Google Provider in Supabase Dashboard:</p>
                <p className="mt-1">
                  Add <code className="font-semibold">https://jzcqanzjswfygajjkyuh.supabase.co/auth/v1/callback</code> to Google Cloud OAuth Client, then toggle Google ON in{' '}
                  <a
                    href="https://supabase.com/dashboard/project/jzcqanzjswfygajjkyuh/auth/providers"
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-[#1F6B45] underline"
                  >
                    Supabase Auth → Providers
                  </a>
                  .
                </p>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label={t('auth.role')}
              hint={t('auth.roleHint')}
              required
              error={errors.role?.message}
              {...register('role')}
            >
              <option value="farmer">{t('roles.farmer')}</option>
              <option value="buyer">{t('roles.buyer')}</option>
              <option value="trader">{t('roles.trader')}</option>
            </Select>

            <Select
              label={t('auth.district')}
              required
              error={errors.district?.message}
              {...register('district')}
            >
              {JUTE_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {formatDistrict(d, i18n.language === 'bn' ? 'bn' : 'en')}
                </option>
              ))}
            </Select>
          </div>

          <Input
            label={t('auth.phone')}
            placeholder="+8801..."
            error={errors.phone?.message}
            {...register('phone')}
          />

          <div className="my-2 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E5E0D5]" />
            <span className="text-xs font-semibold uppercase tracking-wide text-[#555F59]">
              {t('auth.orRegisterEmail')}
            </span>
            <div className="h-px flex-1 bg-[#E5E0D5]" />
          </div>

          <Input
            label={t('auth.name')}
            required
            error={errors.name?.message}
            {...register('name')}
          />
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

          {confirmationSent && (
            <p role="status" className="rounded-xl bg-[#E3F1E8] p-3 text-sm font-medium text-[#1F6B45]">
              {confirmationSent}
            </p>
          )}

          {formError && (
            <p role="alert" className="rounded-xl bg-[#FDECEC] p-3 text-sm font-medium text-[#B3261E]">
              {formError}
            </p>
          )}

          <Button type="submit" loading={isSubmitting} className="w-full">
            {t('nav.signup')}
          </Button>
        </form>

        <p className="mt-5 text-sm text-[#4A534D]">
          {t('auth.hasAccount')}{' '}
          <Link to="/login" className="font-bold text-[#1F6B45] hover:underline">
            {t('nav.login')}
          </Link>
        </p>
      </div>
    </div>
  );
}
