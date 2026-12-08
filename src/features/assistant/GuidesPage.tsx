import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { BookOpen, CheckCircle2, HelpCircle, MessageSquarePlus } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { adminService } from '../../services/adminService';
import { Skeleton, ErrorState, EmptyState } from '../../components/ui/DataStates';
import { DataLabel, StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormFields';
import { GeminiHelpChat } from '../../components/assistant/GeminiHelpChat';
import { useToast } from '../../components/ui/Toast';
import { JUTE_DISTRICTS, formatDate } from '../../utils/format';
import type { GuideRequestTopic } from '../../types';

const REQUEST_TOPICS: Array<{ value: GuideRequestTopic; label: string }> = [
  { value: 'retting', label: 'Retting & Water Management' },
  { value: 'drying', label: 'Sun Drying & Moisture' },
  { value: 'storage', label: 'Baling & Godown Storage' },
  { value: 'grading', label: 'BJRI Fibre Grading' },
  { value: 'pest_disease', label: 'Pest & Disease Care' },
  { value: 'other', label: 'Other Farming Topic' },
];

export function GuidesPage() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';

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
      showToast('Please fill in your name, guide topic title, and details.', 'error');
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
      showToast('Guide request submitted to PatShathi experts!');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to submit guide request.',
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
      showToast('Guide answer published');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save answer', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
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
            <span>Verified Guides ({guides.length})</span>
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
            <span>Ask for a Guide ({guideRequests.length})</span>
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
                    {item === 'all' ? t('common.all') : item}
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
                          {guide.topic}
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
                        {guide.verifiedBy} • Updated {guide.updatedAt}
                      </p>
                    </article>
                  ))}
                </div>
              )}

              {/* Quick banner to jump to Ask for a Guide */}
              <div className="card-surface flex flex-wrap items-center justify-between gap-4 border border-[#1F6B45]/25 bg-[#E3F1E8]/45 p-5">
                <div>
                  <h3 className="text-base font-extrabold text-[#12372A]">
                    Need a specific farming guide for your field?
                  </h3>
                  <p className="mt-0.5 text-xs text-[#434A45]">
                    Farmers can request custom Bangla/English guides on retting, pests, drying, or grading.
                  </p>
                </div>
                <Button variant="dark" onClick={() => setActiveTab('ask')}>
                  <MessageSquarePlus className="h-4 w-4" />
                  Ask for a Guide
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
                      Ask for a Farmer Guide
                    </h2>
                    <p className="text-xs text-[#4A534D]">
                      Request a step-by-step farming or post-harvest guide from PatShathi agronomists & graders. Saved directly to Supabase.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Your name"
                    required
                    placeholder="e.g. Rahim Uddin"
                    value={requesterName || user?.name || ''}
                    onChange={(e) => setRequesterName(e.target.value)}
                  />
                  <Select
                    label="District"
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
                  label="Guide topic"
                  required
                  value={reqTopic}
                  onChange={(e) => setReqTopic(e.target.value as GuideRequestTopic)}
                >
                  {REQUEST_TOPICS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </Select>

                <Input
                  label="What guide do you need?"
                  required
                  placeholder="e.g. How to ret jute in low water during late August?"
                  value={reqTitle}
                  onChange={(e) => setReqTitle(e.target.value)}
                />

                <Textarea
                  label="Describe your field situation or question"
                  required
                  rows={3}
                  placeholder="Mention jute variety (Tossa/Deshi), water condition, crop age, or symptoms..."
                  value={reqDetails}
                  onChange={(e) => setReqDetails(e.target.value)}
                />

                <Button type="submit" variant="dark" loading={submittingReq}>
                  <MessageSquarePlus className="h-4 w-4" />
                  Submit Guide Request
                </Button>
              </form>

              <div className="space-y-3">
                <h3 className="text-base font-extrabold text-[#12372A]">
                  Farmer Guide Requests ({guideRequests.length})
                </h3>
                {loadingRequests ? (
                  <Skeleton rows={2} />
                ) : guideRequests.length === 0 ? (
                  <p className="rounded-2xl border border-[#E5E0D5] bg-white p-5 text-sm text-[#555F59]">
                    No guide requests yet. Be the first farmer to ask for a new guide!
                  </p>
                ) : (
                  guideRequests.map((req) => (
                    <div key={req.id} className="card-surface space-y-2 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-[#E3F1E8] px-2.5 py-0.5 text-xs font-bold uppercase text-[#12372A]">
                          {req.topic.replace('_', ' ')}
                        </span>
                        <StatusBadge
                          status={req.status === 'open' ? 'pending' : 'approved'}
                          label={req.status}
                        />
                      </div>
                      <h4 className="text-base font-extrabold text-[#12372A]">{req.title}</h4>
                      <p className="text-sm text-[#313A34]">{req.details}</p>
                      <p className="text-xs text-[#555F59]">
                        Asked by <strong>{req.requesterName}</strong> ({req.district}) •{' '}
                        {formatDate(req.createdAt, lang)}
                      </p>

                      {req.answerNote && (
                        <div className="mt-2 rounded-xl border border-[#1F6B45]/25 bg-[#E3F1E8]/45 p-3.5 text-sm text-[#12372A]">
                          <p className="text-xs font-extrabold uppercase text-[#1F6B45]">
                            Expert Answer ({req.answeredBy ?? 'PatShathi Expert'})
                          </p>
                          <p className="mt-1">{req.answerNote}</p>
                        </div>
                      )}

                      {(user?.role === 'admin' || user?.role === 'grader') && (
                        <div className="pt-2">
                          {answeringId === req.id ? (
                            <div className="space-y-2">
                              <Textarea
                                label="Write guide answer"
                                rows={2}
                                value={answerText}
                                onChange={(e) => setAnswerText(e.target.value)}
                              />
                              <div className="flex gap-2">
                                <Button onClick={() => void handleAnswerRequest(req.id)}>
                                  Publish Answer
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
                              {req.answerNote ? 'Edit Answer' : 'Answer Farmer Request'}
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
  );
}
