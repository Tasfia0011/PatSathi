import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { authService } from '../../services/authService';
import { formatDistrict, JUTE_DISTRICTS } from '../../utils/format';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormFields';
import { useToast } from '../../components/ui/Toast';
import type { LanguageCode, UserProfile } from '../../types';

export function AuthCallbackPage() {
  const { t, i18n } = useTranslation();
  const { refreshProfile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [status, setStatus] = useState<'loading' | 'onboarding' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [returnTo, setReturnTo] = useState('/dashboard');

  const [name, setName] = useState('');
  const [role, setRole] = useState<'farmer' | 'buyer' | 'trader'>('farmer');
  const [district, setDistrict] = useState('Faridpur');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);

  const didRunRef = useRef(false);

  useEffect(() => {
    if (didRunRef.current) return;
    didRunRef.current = true;
    let active = true;
    authService
      .handleOAuthCallback()
      .then(async (res) => {
        if (!active) return;
        await refreshProfile();
        if (res.needsOnboarding) {
          setProfile(res.profile);
          setName(res.profile.name);
          setReturnTo(res.returnTo);
          setStatus('onboarding');
        } else {
          showToast(
            res.provider === 'google'
              ? 'Signed in with Google'
              : 'Email verified and signed in!',
          );
          navigate(res.returnTo, { replace: true });
        }
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Unable to complete Google sign-in.');
        setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [navigate, refreshProfile, showToast]);

  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      await authService.completeOAuthOnboarding(profile.id, {
        name: name.trim() || profile.name,
        role,
        district,
        phone: phone.trim() || undefined,
        preferredLanguage: (i18n.language === 'bn' ? 'bn' : 'en') as LanguageCode,
      });
      await refreshProfile();
      showToast('Google account connected and saved!');
      navigate(returnTo, { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save account details.');
    } finally {
      setSaving(false);
    }
  };

  const lang: LanguageCode = i18n.language === 'bn' ? 'bn' : 'en';

  if (status === 'loading') {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="card-surface p-8">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#1F6B45] border-t-transparent" />
          <h1 className="mt-4 text-lg font-extrabold text-[#12372A]">
            {t('auth.completingGoogle')}
          </h1>
          <p className="mt-1 text-sm text-[#4A534D]">
            {t('auth.verifyingAccount')}
          </p>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="card-surface space-y-4 p-6">
          <h1 className="text-xl font-extrabold text-[#B3261E]">{t('auth.googleSignInFailed')}</h1>
          <p className="rounded-xl bg-[#FDECEC] p-3 text-sm text-[#B3261E]">{errorMsg}</p>
          <Button onClick={() => navigate('/login', { replace: true })} className="w-full">
            {t('auth.backToLogin')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <div className="card-surface p-6 sm:p-8">
        <div className="flex items-center gap-3">
          {profile?.avatarUrl && (
            <img
              src={profile.avatarUrl}
              alt={profile.name}
              className="h-12 w-12 rounded-full border border-[#E5E0D5] object-cover"
            />
          )}
          <div>
            <h1 className="text-xl font-extrabold text-[#12372A]">
              {t('auth.completeProfileTitle')}
            </h1>
            <p className="text-xs text-[#4A534D]">
              {t('auth.completeProfileSubtitle', { email: profile?.email ?? '' })}
            </p>
          </div>
        </div>

        <form onSubmit={handleCompleteOnboarding} className="mt-6 space-y-4">
          <Input
            label={t('auth.name')}
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label={t('auth.role')}
              hint={t('auth.roleHint')}
              required
              value={role}
              onChange={(e) => setRole(e.target.value as 'farmer' | 'buyer' | 'trader')}
            >
              <option value="farmer">{t('roles.farmer')}</option>
              <option value="buyer">{t('roles.buyer')}</option>
              <option value="trader">{t('roles.trader')}</option>
            </Select>

            <Select
              label={t('auth.district')}
              required
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
            >
              {JUTE_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {formatDistrict(d, lang)}
                </option>
              ))}
            </Select>
          </div>

          <Input
            label={t('auth.phone')}
            placeholder="+8801..."
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />

          {errorMsg && (
            <p role="alert" className="rounded-xl bg-[#FDECEC] p-3 text-sm font-medium text-[#B3261E]">
              {errorMsg}
            </p>
          )}

          <Button type="submit" loading={saving} className="w-full">
            {t('auth.saveAccountContinue')}
          </Button>
        </form>
      </div>
    </div>
  );
}
