import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import {
  AnnualSummaryRow,
  ScheduleRow,
  formatCurrencyOrNumber,
  summarizeScheduleByYear,
} from '../utils/tvmSolver';

interface ScheduleTableProps {
  rows: ScheduleRow[];
  onExportCsv: () => void;
}

const PAGE_SIZE = 36;

export const ScheduleTable: React.FC<ScheduleTableProps> = ({ rows, onExportCsv }) => {
  const [viewMode, setViewMode] = useState<'annual' | 'period'>('annual');
  const [page, setPage] = useState(1);

  const annualRows: AnnualSummaryRow[] = useMemo(() => summarizeScheduleByYear(rows), [rows]);

  const activeTotal = viewMode === 'annual' ? annualRows.length : rows.length;
  const totalPages = Math.max(1, Math.ceil(activeTotal / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pagedAnnual = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return annualRows.slice(start, start + PAGE_SIZE);
  }, [annualRows, safePage]);

  const pagedPeriod = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return rows.slice(start, start + PAGE_SIZE);
  }, [rows, safePage]);

  const handleModeChange = (mode: 'annual' | 'period') => {
    setViewMode(mode);
    setPage(1);
  };

  return (
    <section
      id="schedule"
      aria-label="Amortization and Cash-Flow Schedule"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Amortization &amp; Cash-Flow Schedule
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Period-by-period interest accrual, cash payments, and ending balance
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Schedule grouping"
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'annual'}
              onClick={() => handleModeChange('annual')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'annual'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Annual Summary
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'period'}
              onClick={() => handleModeChange('period')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'period'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Periods ({rows.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download CSV
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="py-10 px-4 text-center bg-slate-50/70 border border-dashed border-slate-200 rounded-lg">
          <p className="text-sm font-medium text-slate-700">No schedule periods to display</p>
          <p className="text-xs text-slate-500 mt-1">
            Set N greater than 0 or choose a preset scenario to generate a full payment schedule.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3.5 whitespace-nowrap">
                    {viewMode === 'annual' ? 'Year' : 'Period'}
                  </th>
                  <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Starting Balance</th>
                  <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Payment</th>
                  <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Interest</th>
                  <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Principal / Change</th>
                  <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Ending Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px] font-mono tabular-nums">
                {viewMode === 'annual'
                  ? pagedAnnual.map((row) => (
                      <tr key={row.year} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2 px-3.5 font-sans font-medium text-slate-800 whitespace-nowrap">
                          Year {row.year}
                        </td>
                        <td className="py-2 px-3.5 text-right text-slate-700 whitespace-nowrap">
                          {formatCurrencyOrNumber(row.startingBalance)}
                        </td>
                        <td className="py-2 px-3.5 text-right text-slate-700 whitespace-nowrap">
                          {formatCurrencyOrNumber(row.totalPayment)}
                        </td>
                        <td className="py-2 px-3.5 text-right text-amber-700 whitespace-nowrap">
                          {formatCurrencyOrNumber(row.totalInterest)}
                        </td>
                        <td className="py-2 px-3.5 text-right text-slate-700 whitespace-nowrap">
                          {formatCurrencyOrNumber(row.principalChange)}
                        </td>
                        <td className="py-2 px-3.5 text-right font-semibold text-slate-900 whitespace-nowrap">
                          {formatCurrencyOrNumber(row.endingBalance)}
                        </td>
                      </tr>
                    ))
                  : pagedPeriod.map((row) => (
                      <tr key={row.period} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2 px-3.5 font-sans font-medium text-slate-800 whitespace-nowrap">
                          Period {row.period}
                        </td>
                        <td className="py-2 px-3.5 text-right text-slate-700 whitespace-nowrap">
                          {formatCurrencyOrNumber(row.startingBalance)}
                        </td>
                        <td className="py-2 px-3.5 text-right text-slate-700 whitespace-nowrap">
                          {formatCurrencyOrNumber(row.payment)}
                        </td>
                        <td className="py-2 px-3.5 text-right text-amber-700 whitespace-nowrap">
                          {formatCurrencyOrNumber(row.interest)}
                        </td>
                        <td className="py-2 px-3.5 text-right text-slate-700 whitespace-nowrap">
                          {formatCurrencyOrNumber(row.principalChange)}
                        </td>
                        <td className="py-2 px-3.5 text-right font-semibold text-slate-900 whitespace-nowrap">
                          {formatCurrencyOrNumber(row.endingBalance)}
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
              <span className="tabular-nums">
                Page {safePage} of {totalPages} · {activeTotal} total rows
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
};
