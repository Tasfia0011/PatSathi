import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from './ui/Button';

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center">
      <div className="card-surface p-8">
        <p className="text-4xl font-extrabold text-[#1F6B45]">404</p>
        <h1 className="mt-2 text-2xl font-extrabold text-[#12372A]">{t('notFound.title')}</h1>
        <p className="mt-2 text-sm text-[#4A534D]">
          {t('notFound.description')}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/">
            <Button>{t('notFound.backHome')}</Button>
          </Link>
          <Link to="/marketplace">
            <Button variant="secondary">{t('notFound.exploreMarket')}</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
