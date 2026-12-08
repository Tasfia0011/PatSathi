import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { authService } from '../../services/authService';
import { isSupabaseConfigured } from '../../services/supabaseClient';
import { setAppLanguage } from '../../i18n';
import { JUTE_DISTRICTS, formatDate } from '../../utils/format';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormFields';
import { StatusBadge } from '../../components/ui/Badge';
import { useToast } from '../../components/ui/Toast';
import { GoogleIcon } from './LoginPage';
import type { LanguageCode } from '../../types';

interface ProfileForm {
  name: string;
  phone: string;
  district: string;
  preferredLanguage: LanguageCode;
  credentials: string;
}

export function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const [linkingGoogle, setLinkingGoogle] = useState(false);

  const { data: linkedAccounts = [] } = useQuery({
    queryKey: ['linked-auth-accounts', user?.id],
    queryFn: () => (user ? authService.listLinkedAccounts(user.id) : Promise.resolve([])),
    enabled: Boolean(user && isSupabaseConfigured),
  });

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ProfileForm>({
    defaultValues: {
      name: user?.name ?? '',
      phone: user?.phone ?? '',
      district: user?.district ?? 'Faridpur',
      preferredLanguage: (user?.preferredLanguage ?? (i18n.language === 'bn' ? 'bn' : 'en')) as LanguageCode,
      credentials: user?.credentials ?? '',
    },
  });

  if (!user) return null;

  const hasGoogle = linkedAccounts.some((acc) => acc.provider === 'google');

  const onSubmit = async (values: ProfileForm) => {
    await authService.updateProfile(user.id, values);
    setAppLanguage(values.preferredLanguage);
    await refreshProfile();
    showToast('Profile and language preferences saved');
  };

  const handleLinkGoogle = async () => {
    setLinkingGoogle(true);
    try {
      await authService.linkGoogleAccount();
    } catch (err) {
      setLinkingGoogle(false);
      showToast(err instanceof Error ? err.message : 'Unable to link Google account', 'error');
    }
  };

  return (
    <DashboardLayout title={t('nav.profile')} subtitle={user.email}>
      <div className="space-y-6">
        <div className="card-surface max-w-2xl p-6">
          <div className="mb-6 flex flex-wrap items-center gap-3 border-b border-[#E5E0D5] pb-4">
            {user.avatarUrl && (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="h-11 w-11 rounded-full border border-[#E5E0D5] object-cover"
              />
            )}
            <span className="text-sm font-semibold text-[#555F59]">Role:</span>
            <StatusBadge status="confirmed" label={t(`roles.${user.role}`)} />
            {user.sellerStatus !== 'none' && (
              <StatusBadge status={user.sellerStatus} label={`Seller: ${user.sellerStatus}`} />
            )}
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input label={t('auth.name')} required {...register('name', { required: true })} />
            <Input label={t('auth.phone')} {...register('phone')} />
            <Select label={t('auth.district')} {...register('district')}>
              {JUTE_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>

            <Select label="Preferred language / ভাষা" {...register('preferredLanguage')}>
              <option value="en">English</option>
              <option value="bn">বাংলা (Bangla)</option>
            </Select>

            {(user.role === 'grader' || user.role === 'admin') && (
              <Input
                label="Professional Credentials (shown on verified grading reports)"
                placeholder="e.g. BJRI Certified Senior Jute Grader • Reg #JG-204"
                {...register('credentials')}
              />
            )}

            <Button type="submit" loading={isSubmitting}>
              {t('common.save')}
            </Button>
          </form>
        </div>

        {isSupabaseConfigured && (
          <div className="card-surface max-w-2xl space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-[#12372A]">
                  Connected Sign-In Accounts
                </h2>
                <p className="text-xs text-[#555F59]">
                  Accounts linked to your PatShathi profile for future sign-in.
                </p>
              </div>
              {!hasGoogle && (
                <button
                  type="button"
                  onClick={() => void handleLinkGoogle()}
                  disabled={linkingGoogle}
                  className="flex min-h-[42px] items-center gap-2 rounded-xl border border-[#CFC9BA] bg-white px-3.5 py-2 text-xs font-bold text-[#12372A] hover:bg-[#FBF9F4]"
                >
                  <GoogleIcon />
                  <span>{linkingGoogle ? 'Connecting...' : 'Connect Google Account'}</span>
                </button>
              )}
            </div>

            {linkedAccounts.length === 0 ? (
              <p className="text-xs text-[#555F59]">No linked sign-in providers recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {linkedAccounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E0D5] bg-[#FBF9F4] p-3.5"
                  >
                    <div className="flex items-center gap-3">
                      {acc.provider === 'google' ? (
                        <GoogleIcon />
                      ) : (
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#12372A] text-xs font-bold text-white">
                          @
                        </span>
                      )}
                      <div>
                        <p className="text-sm font-bold text-[#12372A]">
                          {acc.provider === 'google' ? 'Google Account' : 'Email & Password'} — {acc.email}
                        </p>
                        <p className="text-xs text-[#555F59]">
                          Last signed in: {formatDate(acc.lastSignInAt, i18n.language === 'bn' ? 'bn' : 'en')}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status="approved" label="Saved" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
