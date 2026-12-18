import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Language, Translations } from '../translations';
import { HistoryIncidentItem } from './EmergencyHistoryView';
import { formatAlertAge, isIncidentExpired } from '../utils/geo';

interface ChairmanMetricsViewProps {
  dict: Translations;
  lang: Language;
  stageLabel: string;
  items: HistoryIncidentItem[];
  eligibleHelpersCount: number;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  onBack: () => void;
}

export const ChairmanMetricsView: React.FC<ChairmanMetricsViewProps> = ({
  dict,
  lang,
  stageLabel,
  items,
  eligibleHelpersCount,
  loading,
  error,
  onRetry,
  onBack,
}) => {
  const total = items.length;
  const activeCount = items.filter(
    (item) =>
      (item.status === 'active' || item.status === 'arrived') &&
      !isIncidentExpired(item.createdAt)
  ).length;
  const resolvedCount = items.filter((item) => item.status === 'resolved').length;
  const zeroHelperCount = items.filter(
    (item) => (item.respondersComingCount ?? 0) === 0
  ).length;
  const zeroHelperShare =
    total > 0 ? Math.round((zeroHelperCount / total) * 100) : 0;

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

      <h1 className="text-[26px] font-bold text-boda-ink dark:text-boda-ink-light">
        {dict.chairmanMetricsTitle}
      </h1>
      <p className="text-[14px] text-boda-muted dark:text-boda-muted-light mt-1 mb-6">
        {stageLabel || dict.metricsAllStagesLabel}
      </p>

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
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] bg-boda-surface dark:bg-boda-surface-dark">
              <p className="text-[13px] text-boda-muted dark:text-boda-muted-light">
                {dict.metricsTotalAlerts}
              </p>
              <p className="text-[26px] font-bold text-boda-ink dark:text-boda-ink-light tabular-nums mt-1">
                {total}
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] bg-boda-surface dark:bg-boda-surface-dark">
              <p className="text-[13px] text-boda-muted dark:text-boda-muted-light">
                {dict.metricsActiveNow}
              </p>
              <p className="text-[26px] font-bold text-[#D71920] tabular-nums mt-1">
                {activeCount}
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] bg-boda-surface dark:bg-boda-surface-dark">
              <p className="text-[13px] text-boda-muted dark:text-boda-muted-light">
                {dict.metricsResolvedRate}
              </p>
              <p className="text-[26px] font-bold text-[#16843B] dark:text-[#4ADE80] tabular-nums mt-1">
                {resolvedCount}
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] bg-boda-surface dark:bg-boda-surface-dark">
              <p className="text-[13px] text-boda-muted dark:text-boda-muted-light">
                {dict.metricsZeroHelperRate}
              </p>
              <p className="text-[26px] font-bold text-boda-ink dark:text-boda-ink-light tabular-nums mt-1">
                {zeroHelperCount} ({zeroHelperShare}%)
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-[#E5E7EB] dark:border-[#2A3038] bg-[#EBF9F1] dark:bg-[#14281D] flex items-center justify-between gap-3">
            <span className="text-[14px] font-semibold text-boda-ink dark:text-boda-ink-light">
              {dict.metricsEligibleNearby}
            </span>
            <span className="text-[20px] font-bold text-[#16843B] dark:text-[#4ADE80] tabular-nums">
              {eligibleHelpersCount}
            </span>
          </div>

          <section>
            <h2 className="text-[16px] font-bold text-boda-ink dark:text-boda-ink-light mb-3">
              {dict.metricsRecentStageAlerts}
            </h2>

            {items.length === 0 ? (
              <p className="text-[15px] text-boda-muted dark:text-boda-muted-light py-4">
                {dict.metricsNoAlertsYet}
              </p>
            ) : (
              <ul className="divide-y divide-[#E5E7EB] dark:divide-[#262C34] border-t border-b border-[#E5E7EB] dark:border-[#262C34]">
                {items.slice(0, 15).map((item) => {
                  const statusLabel =
                    item.status === 'resolved'
                      ? dict.statusResolved
                      : item.status === 'arrived'
                      ? dict.statusArrived
                      : item.status === 'cancelled'
                      ? dict.statusCancelled
                      : dict.statusActive;

                  return (
                    <li key={item.id} className="py-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[15px] font-semibold text-boda-ink dark:text-boda-ink-light">
                          {statusLabel}
                        </span>
                        <span className="text-[13px] text-boda-muted dark:text-boda-muted-light tabular-nums">
                          {formatAlertAge(item.createdAt, lang)}
                        </span>
                      </div>
                      <p className="text-[14px] text-boda-muted dark:text-boda-muted-light">
                        {[
                          dict.respondersJoinedLabel(
                            item.respondersComingCount ?? 0
                          ),
                          item.reason && dict.reasons[item.reason]
                            ? dict.reasons[item.reason]
                            : null,
                          item.stage || null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
