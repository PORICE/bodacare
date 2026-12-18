import React from 'react';
import { ArrowLeft, CheckCircle2, ShieldAlert, XCircle } from 'lucide-react';
import { Language, Translations } from '../translations';
import { IncidentItem } from './IncomingAlertsView';

export interface HistoryIncidentItem extends IncidentItem {
  updatedAt?: string;
  trustedContactSmsStatus?: 'sent' | 'failed' | 'none';
}

interface EmergencyHistoryViewProps {
  dict: Translations;
  lang: Language;
  items: HistoryIncidentItem[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  onBack: () => void;
}

function formatTimestamp(iso: string | undefined, lang: Language): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(lang === 'sw' ? 'sw-KE' : 'en-KE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export const EmergencyHistoryView: React.FC<EmergencyHistoryViewProps> = ({
  dict,
  lang,
  items,
  loading,
  error,
  onRetry,
  onBack,
}) => {
  const renderStatus = (status: HistoryIncidentItem['status']) => {
    if (status === 'resolved') {
      return (
        <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#16843B] dark:text-[#4ADE80]">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{dict.statusResolved}</span>
        </span>
      );
    }
    if (status === 'arrived') {
      return (
        <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#16843B] dark:text-[#4ADE80]">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{dict.statusArrived}</span>
        </span>
      );
    }
    if (status === 'cancelled') {
      return (
        <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-boda-muted dark:text-boda-muted-light">
          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{dict.statusCancelled}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#D71920]">
        <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{dict.statusActive}</span>
      </span>
    );
  };

  return (
    <div className="flex-1 flex flex-col px-6 pb-10">
      <div className="flex items-center justify-between mb-6">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[48px] -ml-2 px-2 inline-flex items-center gap-1.5 text-[16px] font-semibold text-boda-ink dark:text-boda-ink-light hover:opacity-75 transition-opacity"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>{dict.backToSettings}</span>
        </button>
      </div>

      <h1 className="text-[26px] font-bold text-boda-ink dark:text-boda-ink-light mb-6">
        {dict.historyTitle}
      </h1>

      {loading ? (
        <div className="py-12 text-center">
          <p className="text-[17px] text-boda-muted dark:text-boda-muted-light">
            {dict.historyLoading}
          </p>
        </div>
      ) : error ? (
        <div className="py-12 text-center space-y-4">
          <p className="text-[16px] text-[#D71920] font-semibold">
            {dict.historyLoadError}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[48px] px-6 rounded-xl bg-[#15172B] dark:bg-boda-surface text-white dark:text-boda-ink text-[16px] font-semibold hover:opacity-90 transition-opacity"
          >
            {dict.tryAgain}
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="py-12 text-center space-y-2">
          <p className="text-[18px] font-bold text-boda-ink dark:text-boda-ink-light">
            {dict.historyEmptyTitle}
          </p>
          <p className="text-[17px] text-boda-muted dark:text-boda-muted-light">
            {dict.historyEmptySubtext}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[#E5E7EB] dark:divide-[#262C34] border-t border-b border-[#E5E7EB] dark:border-[#262C34]">
          {items.map((item) => {
            const startedText = formatTimestamp(item.createdAt, lang);
            const closedText =
              (item.status === 'resolved' || item.status === 'cancelled') &&
              item.updatedAt
                ? formatTimestamp(item.updatedAt, lang)
                : '';
            const count = item.respondersComingCount ?? 0;

            return (
              <li key={item.id} className="py-4 space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  {renderStatus(item.status)}
                  <span className="text-[14px] text-boda-muted dark:text-boda-muted-light tabular-nums text-right">
                    {startedText}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-boda-muted dark:text-boda-muted-light">
                  <span>{dict.respondersJoinedLabel(count)}</span>
                  {item.reason && dict.reasons[item.reason] ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-boda-ink dark:text-boda-ink-light">
                        {dict.reasons[item.reason]}
                      </span>
                    </>
                  ) : null}
                  {item.stage ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{item.stage}</span>
                    </>
                  ) : null}
                  {item.trustedContactSmsStatus === 'sent' ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{dict.trustedSmsSentLabel}</span>
                    </>
                  ) : null}
                </div>

                {closedText && (
                  <p className="text-[13px] text-boda-muted dark:text-boda-muted-light tabular-nums">
                    {dict.closedAtLabel}: {closedText}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
