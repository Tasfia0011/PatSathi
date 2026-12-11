import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { BookOpen, CheckCircle2, HelpCircle, MessageSquarePlus } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { adminService } from '../../services/adminService';
import { Skeleton, ErrorState, EmptyState } from '../../components/ui/DataStates';
import { DataLabel, StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormFields';
import { GeminiHelpChat } from '../../components/assistant/GeminiHelpChat';
import { useToast } from '../../components/ui/Toast';
import { JUTE_DISTRICTS, formatDate } from '../../utils/format';
import type { GuideRequestTopic } from '../../types';

const REQUEST_TOPICS: Array<{ value: GuideRequestTopic; label: string; labelBn: string }> = [
  { value: 'retting', label: 'Retting & Water Management', labelBn: 'জাগ দেওয়া ও পানি ব্যবস্থাপনা' },
  { value: 'drying', label: 'Sun Drying & Moisture', labelBn: 'রোদে শুকানো ও আর্দ্রতা' },
  { value: 'storage', label: 'Baling & Godown Storage', labelBn: 'বেল করা ও গুদাম সংরক্ষণ' },
  { value: 'grading', label: 'BJRI Fibre Grading', labelBn: 'বিজেআরআই আঁশ গ্রেডিং' },
  { value: 'pest_disease', label: 'Pest & Disease Care', labelBn: 'রোগ ও পোকামাকড় পরিচর্যা' },
  { value: 'other', label: 'Other Farming Topic', labelBn: 'অন্যান্য চাষাবাদ বিষয়' },
];

const TOPIC_FILTER_LABELS: Record<string, { en: string; bn: string }> = {
  retting: { en: 'Retting', bn: 'জাগ দেওয়া' },
  drying: { en: 'Drying', bn: 'শুকানো' },
  storage: { en: 'Storage', bn: 'সংরক্ষণ' },
  grading: { en: 'Grading', bn: 'গ্রেডিং' },
};

export function GuidesPage() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';

  const [activeTab, setActiveTab] = useState<'guides' | 'ask'>('guides');
  const [topic, setTopic] = useState<string>('all');

  // Farmer "Ask for a Guide" form state
  const [requesterName, setRequesterName] = useState(user?.name ?? '');
  const [district, setDistrict] = useState(user?.district ?? 'Faridpur');
  const [reqTopic, setReqTopic] = useState<GuideRequestTopic>('retting');
  const [reqTitle, setReqTitle] = useState('');
  const [reqDetails, setReqDetails] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);

  // Staff answer state
  const [answeringId, setAnsweringId] = useState<string | null>(null);
  const [answerText, setAnswerText] = useState('');

  const { data: guides = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['guides'],
    queryFn: () => adminService.listGuides(),
  });

  const { data: guideRequests = [], isLoading: loadingRequests } = useQuery({
    queryKey: ['guide-requests'],
    queryFn: () => adminService.listGuideRequests(),
  });

  const filtered = topic === 'all' ? guides : guides.filter((g) => g.topic === topic);

  const handleSubmitGuideRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = (requesterName || user?.name || '').trim();
    if (!finalName || !reqTitle.trim() || !reqDetails.trim()) {
      showToast(
        isBn
          ? 'অনুগ্রহ করে আপনার নাম, নির্দেশিকার শিরোনাম ও বিস্তারিত পূরণ করুন।'
          : 'Please fill in your name, guide topic title, and details.',
        'error',
      );
      return;
    }
    setSubmittingReq(true);
    try {
      await adminService.createGuideRequest({
        requesterId: user?.id,
        requesterName: finalName,
        district,
        topic: reqTopic,
        title: reqTitle.trim(),
        details: reqDetails.trim(),
      });
      setReqTitle('');
      setReqDetails('');
      await queryClient.invalidateQueries({ queryKey: ['guide-requests'] });
      showToast(
        isBn
          ? 'নির্দেশিকার অনুরোধ পাটসাথী বিশেষজ্ঞদের কাছে পাঠানো হয়েছে!'
          : 'Guide request submitted to PatShathi experts!',
      );
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : isBn
            ? 'নির্দেশিকার অনুরোধ পাঠানো যায়নি।'
            : 'Unable to submit guide request.',
        'error',
      );
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleAnswerRequest = async (id: string) => {
    if (!answerText.trim() || !user) return;
    try {
      await adminService.answerGuideRequest(id, answerText.trim(), user.name);
      setAnsweringId(null);
      setAnswerText('');
      await queryClient.invalidateQueries({ queryKey: ['guide-requests'] });
      showToast(isBn ? 'নির্দেশিকার উত্তর প্রকাশিত হয়েছে' : 'Guide answer published');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : isBn ? 'উত্তর সংরক্ষণ করা যায়নি' : 'Unable to save answer',
        'error',
      );
    }
  };

  return (
    <DashboardLayout showHeroBanner={false} hidePageHeader>
      <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#12372A] sm:text-3xl">
            {t('assistant.guidesTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#4A534D]">{t('assistant.guidesSubtitle')}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('guides')}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-bold transition-colors ${
              activeTab === 'guides'
                ? 'border-[#12372A] bg-[#12372A] text-white'
                : 'border-[#CFC9BA] bg-white text-[#12372A] hover:bg-[#E3F1E8]'
            }`}
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>{isBn ? `যাচাইকৃত নির্দেশিকা (${guides.length})` : `Verified Guides (${guides.length})`}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ask')}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-bold transition-colors ${
              activeTab === 'ask'
                ? 'border-[#12372A] bg-[#12372A] text-white'
                : 'border-[#CFC9BA] bg-white text-[#12372A] hover:bg-[#E3F1E8]'
            }`}
          >
            <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
            <span>
              {isBn ? `নির্দেশিকা অনুরোধ (${guideRequests.length})` : `Ask for a Guide (${guideRequests.length})`}
            </span>
          </button>
        </div>
      </div>

      {/* Responsive 2-column layout: Guides + Ask for Guide (Left) | Gemini Help Bot (Right) */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {activeTab === 'guides' ? (
            <>
              <div className="flex flex-wrap gap-2">
                {['all', 'retting', 'drying', 'storage', 'grading'].map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTopic(item)}
                    className={`min-h-[40px] rounded-full border px-4 text-xs font-bold capitalize transition-colors ${
                      topic === item
                        ? 'border-[#1F6B45] bg-[#1F6B45] text-white'
                        : 'border-[#CFC9BA] bg-white text-[#12372A] hover:bg-[#E3F1E8]'
                    }`}
                  >
                    {item === 'all'
                      ? t('common.all')
                      : isBn
                        ? TOPIC_FILTER_LABELS[item]?.bn ?? item
                        : TOPIC_FILTER_LABELS[item]?.en ?? item}
                  </button>
                ))}
              </div>

              {isLoading ? (
                <Skeleton rows={3} />
              ) : isError ? (
                <ErrorState onRetry={() => void refetch()} />
              ) : filtered.length === 0 ? (
                <EmptyState />
              ) : (
                <div className="space-y-5">
                  {filtered.map((guide) => (
                    <article key={guide.id} className="card-surface p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#1F6B45]">
                          <BookOpen className="h-4 w-4" aria-hidden="true" />
                          {isBn
                            ? TOPIC_FILTER_LABELS[guide.topic]?.bn ?? guide.topic
                            : guide.topic}
                        </span>
                        <DataLabel type="Verified" />
                      </div>
                      <h2 className="mt-2 text-xl font-extrabold text-[#12372A]">
                        {lang === 'bn' ? guide.titleBn : guide.titleEn}
                      </h2>
                      <p className="mt-1 text-sm text-[#434A45]">
                        {lang === 'bn' ? guide.summaryBn : guide.summaryEn}
                      </p>

                      <ul className="mt-4 space-y-2">
                        {(lang === 'bn' ? guide.stepsBn : guide.stepsEn).map((step, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 text-sm text-[#1E2420]">
                            <CheckCircle2
                              className="mt-0.5 h-4 w-4 shrink-0 text-[#1F6B45]"
                              aria-hidden="true"
                            />
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>

                      <p className="mt-4 border-t border-[#F0ECE1] pt-3 text-xs text-[#555F59]">
                        {guide.verifiedBy} • {isBn ? 'হালনাগাদ' : 'Updated'} {guide.updatedAt}
                      </p>
                    </article>
                  ))}
                </div>
              )}

              {/* Quick banner to jump to Ask for a Guide */}
              <div className="card-surface flex flex-wrap items-center justify-between gap-4 border border-[#1F6B45]/25 bg-[#E3F1E8]/45 p-5">
                <div>
                  <h3 className="text-base font-extrabold text-[#12372A]">
                    {isBn
                      ? 'আপনার জমির জন্য নির্দিষ্ট কোনো নির্দেশিকা প্রয়োজন?'
                      : 'Need a specific farming guide for your field?'}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#434A45]">
                    {isBn
                      ? 'চাষিরা জাগ দেওয়া, পোকামাকড়, শুকানো বা গ্রেডিং নিয়ে বাংলা/ইংরেজি নির্দেশিকার অনুরোধ করতে পারেন।'
                      : 'Farmers can request custom Bangla/English guides on retting, pests, drying, or grading.'}
                  </p>
                </div>
                <Button variant="dark" onClick={() => setActiveTab('ask')}>
                  <MessageSquarePlus className="h-4 w-4" />
                  {isBn ? 'নির্দেশিকা অনুরোধ করুন' : 'Ask for a Guide'}
                </Button>
              </div>
            </>
          ) : (
            <div className="space-y-6">
              <form onSubmit={handleSubmitGuideRequest} className="card-surface space-y-4 p-6">
                <div className="flex items-center gap-2">
                  <HelpCircle className="h-5 w-5 text-[#1F6B45]" aria-hidden="true" />
                  <div>
                    <h2 className="text-lg font-extrabold text-[#12372A]">
                      {isBn ? 'কৃষক নির্দেশিকার অনুরোধ করুন' : 'Ask for a Farmer Guide'}
                    </h2>
                    <p className="text-xs text-[#4A534D]">
                      {isBn
                        ? 'পাটসাথী কৃষিবিদ ও গ্রেডারদের কাছ থেকে ধাপে ধাপে চাষাবাদ বা ফসল-পরবর্তী নির্দেশিকা চান।'
                        : 'Request a step-by-step farming or post-harvest guide from PatShathi agronomists & graders. Saved directly to Supabase.'}
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label={isBn ? 'আপনার নাম' : 'Your name'}
                    required
                    placeholder={isBn ? 'যেমন: রহিম উদ্দিন' : 'e.g. Rahim Uddin'}
                    value={requesterName || user?.name || ''}
                    onChange={(e) => setRequesterName(e.target.value)}
                  />
                  <Select
                    label={t('quality.district')}
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                  >
                    {JUTE_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </Select>
                </div>

                <Select
                  label={isBn ? 'নির্দেশিকার বিষয়' : 'Guide topic'}
                  required
                  value={reqTopic}
                  onChange={(e) => setReqTopic(e.target.value as GuideRequestTopic)}
                >
                  {REQUEST_TOPICS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {isBn ? item.labelBn : item.label}
                    </option>
                  ))}
                </Select>

                <Input
                  label={isBn ? 'কী বিষয়ে নির্দেশিকা প্রয়োজন?' : 'What guide do you need?'}
                  required
                  placeholder={
                    isBn
                      ? 'যেমন: ভাদ্র মাসে কম পানিতে কীভাবে পাট জাগ দেব?'
                      : 'e.g. How to ret jute in low water during late August?'
                  }
                  value={reqTitle}
                  onChange={(e) => setReqTitle(e.target.value)}
                />

                <Textarea
                  label={isBn ? 'মাঠের অবস্থা বা প্রশ্ন বিস্তারিত লিখুন' : 'Describe your field situation or question'}
                  required
                  rows={3}
                  placeholder={
                    isBn
                      ? 'পাটের জাত (তোষা/দেশি), পানির অবস্থা, গাছের বয়স বা লক্ষণ উল্লেখ করুন...'
                      : 'Mention jute variety (Tossa/Deshi), water condition, crop age, or symptoms...'
                  }
                  value={reqDetails}
                  onChange={(e) => setReqDetails(e.target.value)}
                />

                <Button type="submit" variant="dark" loading={submittingReq}>
                  <MessageSquarePlus className="h-4 w-4" />
                  {isBn ? 'নির্দেশিকার অনুরোধ পাঠান' : 'Submit Guide Request'}
                </Button>
              </form>

              <div className="space-y-3">
                <h3 className="text-base font-extrabold text-[#12372A]">
                  {isBn
                    ? `চাষিদের নির্দেশিকা অনুরোধসমূহ (${guideRequests.length})`
                    : `Farmer Guide Requests (${guideRequests.length})`}
                </h3>
                {loadingRequests ? (
                  <Skeleton rows={2} />
                ) : guideRequests.length === 0 ? (
                  <p className="rounded-2xl border border-[#E5E0D5] bg-white p-5 text-sm text-[#555F59]">
                    {isBn
                      ? 'এখনো কোনো নির্দেশিকার অনুরোধ নেই। প্রথম অনুরোধটি পাঠান!'
                      : 'No guide requests yet. Be the first farmer to ask for a new guide!'}
                  </p>
                ) : (
                  guideRequests.map((req) => (
                    <div key={req.id} className="card-surface space-y-2 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-[#E3F1E8] px-2.5 py-0.5 text-xs font-bold uppercase text-[#12372A]">
                          {isBn
                            ? REQUEST_TOPICS.find((tItem) => tItem.value === req.topic)?.labelBn ??
                              req.topic.replace('_', ' ')
                            : req.topic.replace('_', ' ')}
                        </span>
                        <StatusBadge
                          status={req.status === 'open' ? 'pending' : 'approved'}
                          label={
                            req.status === 'open'
                              ? isBn
                                ? 'অপেক্ষমাণ'
                                : 'open'
                              : isBn
                                ? 'উত্তর দেওয়া হয়েছে'
                                : req.status
                          }
                        />
                      </div>
                      <h4 className="text-base font-extrabold text-[#12372A]">{req.title}</h4>
                      <p className="text-sm text-[#313A34]">{req.details}</p>
                      <p className="text-xs text-[#555F59]">
                        {isBn ? 'প্রশ্নকারী:' : 'Asked by'} <strong>{req.requesterName}</strong> ({req.district}) •{' '}
                        {formatDate(req.createdAt, lang)}
                      </p>

                      {req.answerNote && (
                        <div className="mt-2 rounded-xl border border-[#1F6B45]/25 bg-[#E3F1E8]/45 p-3.5 text-sm text-[#12372A]">
                          <p className="text-xs font-extrabold uppercase text-[#1F6B45]">
                            {isBn ? 'বিশেষজ্ঞের উত্তর' : 'Expert Answer'} ({req.answeredBy ?? (isBn ? 'পাটসাথী বিশেষজ্ঞ' : 'PatShathi Expert')})
                          </p>
                          <p className="mt-1">{req.answerNote}</p>
                        </div>
                      )}

                      {(user?.role === 'admin' || user?.role === 'grader') && (
                        <div className="pt-2">
                          {answeringId === req.id ? (
                            <div className="space-y-2">
                              <Textarea
                                label={isBn ? 'নির্দেশিকার উত্তর লিখুন' : 'Write guide answer'}
                                rows={2}
                                value={answerText}
                                onChange={(e) => setAnswerText(e.target.value)}
                              />
                              <div className="flex gap-2">
                                <Button onClick={() => void handleAnswerRequest(req.id)}>
                                  {isBn ? 'উত্তর প্রকাশ করুন' : 'Publish Answer'}
                                </Button>
                                <Button variant="ghost" onClick={() => setAnsweringId(null)}>
                                  {t('common.cancel')}
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <Button
                              variant="secondary"
                              onClick={() => {
                                setAnsweringId(req.id);
                                setAnswerText(req.answerNote ?? '');
                              }}
                            >
                              {req.answerNote
                                ? isBn
                                  ? 'উত্তর সম্পাদনা করুন'
                                  : 'Edit Answer'
                                : isBn
                                  ? 'চাষির অনুরোধের উত্তর দিন'
                                  : 'Answer Farmer Request'}
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Gemini Chatbot beside Guides & Ask for Guide */}
        <aside className="lg:sticky lg:top-24 lg:col-span-5">
          <GeminiHelpChat compact />
        </aside>
      </div>
      </div>
    </DashboardLayout>
  );
}
