import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BookOpen } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { GeminiHelpChat } from '../../components/assistant/GeminiHelpChat';

export function AssistantPage() {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#12372A]">{t('assistant.chatTitle')}</h1>
          <p className="text-sm text-[#4A534D]">{t('assistant.guidesSubtitle')}</p>
        </div>
        <Link to="/guides">
          <Button variant="secondary">
            <BookOpen className="h-4 w-4" />
            {isBn ? `${t('nav.guides')} ও নির্দেশিকা অনুরোধ` : `${t('nav.guides')} & Ask for a Guide`}
          </Button>
        </Link>
      </div>

      <GeminiHelpChat />
    </div>
  );
}
