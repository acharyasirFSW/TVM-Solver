import React from 'react';
import { AlertCircle, CheckCircle2, RotateCcw } from 'lucide-react';
import { PaymentTiming, TvmInputs, TvmVariable } from '../utils/tvmSolver';
import { FREQUENCY_OPTIONS } from '../utils/tvmPresets';

export interface FieldStrings {
  n: string;
  iPercent: string;
  pv: string;
  pmt: string;
  fv: string;
}

interface TvmSolverPanelProps {
  inputs: TvmInputs;
  fieldStrings: FieldStrings;
  statusMessage: string;
  statusType: 'neutral' | 'success' | 'error';
  lastSolved: TvmVariable | null;
  invalidFields?: Partial<Record<keyof FieldStrings, boolean>>;
  onFieldChange: (field: keyof FieldStrings, rawValue: string) => void;
  onSolve: (target: TvmVariable) => void;
  onFrequencyChange: (field: 'py' | 'cy', value: number) => void;
  onTimingChange: (timing: PaymentTiming) => void;
  onReset: () => void;
}

interface SolverRowConfig {
  key: keyof FieldStrings;
  solveKey: TvmVariable;
  label: string;
  caption: string;
  solveAriaLabel: string;
  placeholder?: string;
}

const SOLVER_ROWS: SolverRowConfig[] = [
  {
    key: 'n',
    solveKey: 'N',
    label: 'N: =',
    caption: 'Number of Compounding Periods over t Years',
    solveAriaLabel: 'Solve for N, Number of Compounding Periods over t Years',
    placeholder: 'n*t',
  },
  {
    key: 'iPercent',
    solveKey: 'I',
    label: 'I:% =',
    caption: 'Annual Interest Rate as a Percent',
    solveAriaLabel: 'Solve for I percent, Annual Interest Rate as a Percent',
  },
  {
    key: 'pv',
    solveKey: 'PV',
    label: 'PV: =',
    caption: 'Present Value (or Loan)',
    solveAriaLabel: 'Solve for PV, Present Value or Loan',
  },
  {
    key: 'pmt',
    solveKey: 'PMT',
    label: 'PMT: =',
    caption: 'Payment or Periodic Deposit',
    solveAriaLabel: 'Solve for PMT, Payment or Periodic Deposit',
  },
  {
    key: 'fv',
    solveKey: 'FV',
    label: 'FV: =',
    caption: 'Future Value',
    solveAriaLabel: 'Solve for FV, Future Value',
  },
];

export const TvmSolverPanel: React.FC<TvmSolverPanelProps> = ({
  inputs,
  fieldStrings,
  statusMessage,
  statusType,
  lastSolved,
  invalidFields = {},
  onFieldChange,
  onSolve,
  onFrequencyChange,
  onTimingChange,
  onReset,
}) => {
  const statusContainerClass =
    statusType === 'error'
      ? 'text-red-950 bg-red-50 border-red-700'
      : statusType === 'success'
        ? 'text-blue-950 bg-white border-slate-600'
        : 'text-blue-800 bg-white border-slate-600';

  return (
    <section
      id="calculator"
      aria-labelledby="tvm-solver-heading"
      className="w-full max-w-[420pt] bg-[#E0FFFF] border-[2pt] border-slate-900 rounded-xl p-5 sm:p-6 shadow-sm"
    >
      {/* Calculator Header */}
      <div className="flex items-center justify-between gap-2 pb-3">
        <h1
          id="tvm-solver-heading"
          className="text-base sm:text-[17px] font-bold tracking-tight text-slate-900 leading-tight"
        >
          Time Value of Money Solver
        </h1>
        <button
          type="button"
          onClick={onReset}
          aria-label="Reset all calculator fields to default values"
          className="inline-flex items-center gap-1 min-h-[38px] px-2.5 py-1.5 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-600 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      {/* Centered Calculator Output / LCD Display Screen */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className={`w-full min-h-[54px] px-3 py-2.5 mb-4 border-2 rounded-lg shadow-inner flex items-center justify-center gap-1.5 text-center font-['Segoe_UI',system-ui,sans-serif] font-normal text-[14px] leading-snug transition-colors ${statusContainerClass}`}
      >
        {statusType === 'error' && (
          <AlertCircle className="w-4 h-4 text-red-800 shrink-0" aria-hidden="true" />
        )}
        {statusType === 'success' && (
          <CheckCircle2 className="w-4 h-4 text-blue-800 shrink-0" aria-hidden="true" />
        )}
        <span>
          {statusType === 'error' ? <strong className="sr-only">Error: </strong> : null}
          {statusMessage}
        </span>
      </div>

      {/* Centered Calculator Inputs & Options */}
      <div className="mx-auto w-full max-w-[360px]">
        <div className="space-y-3">
          {SOLVER_ROWS.map((row) => {
            const isSolved = lastSolved === row.solveKey;
            const isInvalid = Boolean(invalidFields[row.key]);
            return (
              <div key={row.key} className="space-y-1">
                <div className="flex items-center justify-center gap-2">
                  <label
                    htmlFor={`tvm-${row.key}`}
                    className="w-[58px] text-sm font-bold text-slate-900 shrink-0 select-none"
                  >
                    {row.label}
                  </label>

                  <div className="flex flex-1 min-w-0 items-stretch">
                    <input
                      id={`tvm-${row.key}`}
                      type="text"
                      inputMode={row.key === 'n' ? 'text' : 'decimal'}
                      value={fieldStrings[row.key]}
                      placeholder={row.placeholder}
                      aria-invalid={isInvalid}
                      aria-describedby={`tvm-desc-${row.key}`}
                      onChange={(e) => onFieldChange(row.key, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          onSolve(row.solveKey);
                        }
                      }}
                      className={`w-full min-w-0 min-h-[42px] px-2.5 font-mono tabular-nums text-sm text-slate-900 border rounded-l-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:z-10 ${
                        isInvalid
                          ? 'bg-red-50 border-red-700 text-red-950'
                          : isSolved
                            ? 'bg-sky-50 border-blue-700 font-semibold'
                            : 'bg-white border-slate-600'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => onSolve(row.solveKey)}
                      aria-label={row.solveAriaLabel}
                      className="min-h-[42px] px-3 text-xs font-semibold text-slate-900 bg-slate-200 hover:bg-blue-700 hover:text-white active:bg-blue-800 border border-l-0 border-slate-600 rounded-r-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:z-10"
                    >
                      Solve
                    </button>
                  </div>
                </div>

                <p
                  id={`tvm-desc-${row.key}`}
                  className="text-center text-xs font-semibold text-slate-800 leading-tight"
                >
                  {row.caption}
                </p>
              </div>
            );
          })}

          {/* P/Y Dropdown Row */}
          <div className="space-y-1 pt-0.5">
            <div className="flex items-center justify-center gap-2">
              <label
                htmlFor="tvm-py"
                className="w-[58px] text-sm font-bold text-slate-900 shrink-0 select-none"
              >
                P/Y:
              </label>
              <select
                id="tvm-py"
                value={inputs.py}
                aria-describedby="tvm-desc-py"
                onChange={(e) => onFrequencyChange('py', Number(e.target.value))}
                className="flex-1 min-w-0 min-h-[42px] px-2.5 font-mono tabular-nums text-sm text-slate-900 bg-white border border-slate-600 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
              >
                {FREQUENCY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.value}
                  </option>
                ))}
              </select>
            </div>
            <p
              id="tvm-desc-py"
              className="text-center text-xs font-semibold text-slate-800 leading-tight"
            >
              Payments per Year
            </p>
          </div>

          {/* C/Y Dropdown Row */}
          <div className="space-y-1 pt-0.5">
            <div className="flex items-center justify-center gap-2">
              <label
                htmlFor="tvm-cy"
                className="w-[58px] text-sm font-bold text-slate-900 shrink-0 select-none"
              >
                C/Y:
              </label>
              <select
                id="tvm-cy"
                value={inputs.cy}
                aria-describedby="tvm-desc-cy"
                onChange={(e) => onFrequencyChange('cy', Number(e.target.value))}
                className="flex-1 min-w-0 min-h-[42px] px-2.5 font-mono tabular-nums text-sm text-slate-900 bg-white border border-slate-600 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
              >
                {FREQUENCY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.value}
                  </option>
                ))}
              </select>
            </div>
            <p
              id="tvm-desc-cy"
              className="text-center text-xs font-semibold text-slate-800 leading-tight"
            >
              Compounding Periods per Year
            </p>
          </div>

          {/* PMT: = END / BEGIN Row */}
          <fieldset className="pt-1">
            <legend className="sr-only">Payment timing mode</legend>
            <div className="flex items-center justify-center gap-3">
              <span className="text-sm font-bold text-slate-900 select-none whitespace-nowrap">
                PMT: = {inputs.timing}
              </span>
              <div
                role="radiogroup"
                aria-label="Payment timing"
                className="inline-flex items-center p-0.5 bg-slate-200 border border-slate-600 rounded-md"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={inputs.timing === 'END'}
                  onClick={() => onTimingChange('END')}
                  className={`min-h-[36px] px-3 py-1 text-xs font-bold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                    inputs.timing === 'END'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  END
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={inputs.timing === 'BEGIN'}
                  onClick={() => onTimingChange('BEGIN')}
                  className={`min-h-[36px] px-3 py-1 text-xs font-bold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                    inputs.timing === 'BEGIN'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  BEGIN
                </button>
              </div>
            </div>
          </fieldset>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-300 text-center text-xs font-medium text-slate-700 leading-snug">
          Cash flows: inflows (+), outflows (−)
        </div>
      </div>
    </section>
  );
};
