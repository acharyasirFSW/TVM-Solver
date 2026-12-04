import { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { TvmSolverPanel, FieldStrings } from './components/TvmSolverPanel';
import { BalanceChart } from './components/BalanceChart';
import { ScheduleTable } from './components/ScheduleTable';
import {
  PLANNING_CATEGORIES,
  PlanningCategory,
  TVM_PRESETS,
  TvmPreset,
} from './utils/tvmPresets';
import {
  PaymentTiming,
  TvmInputs,
  TvmVariable,
  computePlanningSummary,
  formatCurrencyOrNumber,
  formatSolverInput,
  generateSchedule,
  parseMathExpression,
  solveTvmVariable,
} from './utils/tvmSolver';

const INITIAL_INPUTS: TvmInputs = {
  n: 0,
  iPercent: 0,
  pv: 0,
  pmt: 0,
  fv: 0,
  py: 12,
  cy: 12,
  timing: 'END',
};

const INITIAL_STRINGS: FieldStrings = {
  n: '0',
  iPercent: '0',
  pv: '0',
  pmt: '0',
  fv: '0',
};

function parseFieldNumber(raw: string): number {
  return parseMathExpression(raw);
}

export default function App() {
  const [inputs, setInputs] = useState<TvmInputs>(INITIAL_INPUTS);
  const [fieldStrings, setFieldStrings] = useState<FieldStrings>(INITIAL_STRINGS);
  const [statusMessage, setStatusMessage] = useState<string>('Enter the given values.');
  const [statusType, setStatusType] = useState<'neutral' | 'success' | 'error'>('neutral');
  const [lastSolved, setLastSolved] = useState<TvmVariable | null>(null);
  const [activeCategory, setActiveCategory] = useState<PlanningCategory>('compound');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [copiedGit, setCopiedGit] = useState<boolean>(false);

  const invalidFields = useMemo(() => {
    return {
      n: Number.isNaN(parseFieldNumber(fieldStrings.n)),
      iPercent: Number.isNaN(parseFieldNumber(fieldStrings.iPercent)),
      pv: Number.isNaN(parseFieldNumber(fieldStrings.pv)),
      pmt: Number.isNaN(parseFieldNumber(fieldStrings.pmt)),
      fv: Number.isNaN(parseFieldNumber(fieldStrings.fv)),
    };
  }, [fieldStrings]);

  const summary = useMemo(() => computePlanningSummary(inputs), [inputs]);
  const schedule = useMemo(() => generateSchedule(inputs), [inputs]);

  const categoryPresets = useMemo(
    () => TVM_PRESETS.filter((p) => p.category === activeCategory),
    [activeCategory]
  );

  const handleFieldChange = (field: keyof FieldStrings, rawValue: string) => {
    setFieldStrings((prev) => ({ ...prev, [field]: rawValue }));
    setLastSolved(null);
    setActivePresetId(null);

    const parsed = parseFieldNumber(rawValue);
    if (!Number.isNaN(parsed)) {
      setInputs((prev) => ({ ...prev, [field]: parsed }));
      if (statusType === 'error') {
        setStatusMessage('Enter the given values.');
        setStatusType('neutral');
      }
    }
  };

  const handleSolve = (target: TvmVariable) => {
    // Validate numeric text fields first before solving
    const fieldsToCheck: { key: keyof FieldStrings; label: string; skipIfTarget: TvmVariable }[] = [
      { key: 'n', label: 'N', skipIfTarget: 'N' },
      { key: 'iPercent', label: 'I:%', skipIfTarget: 'I' },
      { key: 'pv', label: 'PV', skipIfTarget: 'PV' },
      { key: 'pmt', label: 'PMT', skipIfTarget: 'PMT' },
      { key: 'fv', label: 'FV', skipIfTarget: 'FV' },
    ];

    const parsedInputs: TvmInputs = { ...inputs };
    for (const item of fieldsToCheck) {
      if (item.skipIfTarget === target) continue;
      const val = parseFieldNumber(fieldStrings[item.key]);
      if (Number.isNaN(val)) {
        setStatusMessage(`Invalid numeric entry in ${item.label}.`);
        setStatusType('error');
        return;
      }
      parsedInputs[item.key] = val;
    }

    const result = solveTvmVariable(target, parsedInputs);
    if (!result.ok || !result.updatedInputs) {
      setStatusMessage(result.message);
      setStatusType('error');
      return;
    }

    const updated = result.updatedInputs;
    setInputs(updated);
    setFieldStrings({
      n: formatSolverInput(updated.n),
      iPercent: formatSolverInput(updated.iPercent),
      pv: formatSolverInput(updated.pv),
      pmt: formatSolverInput(updated.pmt),
      fv: formatSolverInput(updated.fv),
    });
    setLastSolved(target);
    setStatusMessage(result.message);
    setStatusType('success');
  };

  const handleFrequencyChange = (field: 'py' | 'cy', value: number) => {
    setInputs((prev) => ({ ...prev, [field]: value }));
    setLastSolved(null);
    setActivePresetId(null);
  };

  const handleTimingChange = (timing: PaymentTiming) => {
    setInputs((prev) => ({ ...prev, timing }));
    setLastSolved(null);
    setActivePresetId(null);
  };

  const handleReset = () => {
    setInputs(INITIAL_INPUTS);
    setFieldStrings(INITIAL_STRINGS);
    setStatusMessage('Enter the given values.');
    setStatusType('neutral');
    setLastSolved(null);
    setActivePresetId(null);
  };

  const handleSelectPreset = (preset: TvmPreset) => {
    const result = solveTvmVariable(preset.solveTarget, preset.inputs);
    const nextInputs = result.ok && result.updatedInputs ? result.updatedInputs : preset.inputs;
    setInputs(nextInputs);
    setFieldStrings({
      n: formatSolverInput(nextInputs.n),
      iPercent: formatSolverInput(nextInputs.iPercent),
      pv: formatSolverInput(nextInputs.pv),
      pmt: formatSolverInput(nextInputs.pmt),
      fv: formatSolverInput(nextInputs.fv),
    });
    setActivePresetId(preset.id);
    setLastSolved(result.ok ? preset.solveTarget : null);
    setStatusMessage(result.ok ? `${preset.name}: ${result.message}` : result.message);
    setStatusType(result.ok ? 'success' : 'error');
  };

  const handleExportCsv = () => {
    if (schedule.length === 0) return;
    const headers = [
      'Period',
      'Year',
      'Starting Balance',
      'Payment',
      'Interest',
      'Principal Change',
      'Ending Balance',
      'Cumulative Interest',
    ];
    const lines = [
      headers.join(','),
      ...schedule.map((r) =>
        [
          r.period,
          r.year,
          r.startingBalance.toFixed(2),
          r.payment.toFixed(2),
          r.interest.toFixed(2),
          r.principalChange.toFixed(2),
          r.endingBalance.toFixed(2),
          r.cumulativeInterest.toFixed(2),
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'tvm-amortization-schedule.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const gitPushCommands = `git init
git add .
git commit -m "Initial commit: Time Value of Money Solver"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main`;

  const handleCopyGit = async () => {
    try {
      await navigator.clipboard.writeText(gitPushCommands);
      setCopiedGit(true);
      setTimeout(() => setCopiedGit(false), 2000);
    } catch {
      setCopiedGit(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <a
        href="#calculator"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-slate-900 focus:text-white focus:rounded-lg focus:text-sm focus:font-semibold"
      >
        Skip to Time Value of Money Solver
      </a>
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#calculator"
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded"
          >
            Time Value of Money Solver
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#calculator"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Solver
            </a>
            <a
              href="#presets"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Planning Modes
            </a>
            <a
              href="#schedule"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Schedule
            </a>
            <a
              href="#github-guide"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              GitHub Hosting
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={schedule.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-8">
        <div className="grid grid-cols-1 xl:grid-cols-[420pt_1fr] gap-8 items-start">
          {/* Left Column: Faithful TVM Solver (420pt width) */}
          <div className="flex justify-center xl:block">
            <TvmSolverPanel
              inputs={inputs}
              fieldStrings={fieldStrings}
              statusMessage={statusMessage}
              statusType={statusType}
              lastSolved={lastSolved}
              invalidFields={invalidFields}
              onFieldChange={handleFieldChange}
              onSolve={handleSolve}
              onFrequencyChange={handleFrequencyChange}
              onTimingChange={handleTimingChange}
              onReset={handleReset}
            />
          </div>

          {/* Right Column: Financial Planning Modes, Metrics & Chart */}
          <div className="min-w-0 space-y-6">
            {/* Planning Mode Presets */}
            <section
              id="presets"
              aria-label="Financial Planning Presets"
              className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Financial Planning Scenarios
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Load compound interest, loan, or annuity templates directly into the solver
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="Planning categories"
                  className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg"
                >
                  {PLANNING_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={activeCategory === cat.id}
                      onClick={() => setActiveCategory(cat.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        activeCategory === cat.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {categoryPresets.map((preset) => {
                  const isActive = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        isActive
                          ? 'bg-blue-50/60 border-blue-600'
                          : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100/80 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-sm font-semibold text-slate-900">{preset.name}</div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {preset.summary}
                      </p>
                      <div className="mt-2.5 text-[11px] font-mono text-blue-700">
                        Solves {preset.solveTarget === 'I' ? 'I:%' : preset.solveTarget}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Financial Metrics Strip + Trajectory Chart */}
            <section
              aria-label="Financial Breakdown and Growth Trajectory"
              className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6"
            >
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-slate-200">
                <div>
                  <div className="text-xs font-medium text-slate-600">Periodic Rate</div>
                  <div className="mt-1 text-base sm:text-lg font-mono font-semibold tabular-nums text-slate-900">
                    {(summary.periodicRate * 100).toFixed(4)}%
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">Per payment period</div>
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-600">Effective Annual Rate</div>
                  <div className="mt-1 text-base sm:text-lg font-mono font-semibold tabular-nums text-slate-900">
                    {(summary.effectiveAnnualRate * 100).toFixed(3)}%
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    C/Y = {inputs.cy} · P/Y = {inputs.py}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-600">Total Payments</div>
                  <div className="mt-1 text-base sm:text-lg font-mono font-semibold tabular-nums text-slate-900">
                    {formatCurrencyOrNumber(summary.totalPayments)}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5 tabular-nums">
                    {summary.totalPeriods.toFixed(summary.totalPeriods % 1 === 0 ? 0 : 2)} periods (
                    {summary.totalYears.toFixed(1)} yrs)
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-600">Net Interest</div>
                  <div
                    className={`mt-1 text-base sm:text-lg font-mono font-semibold tabular-nums ${
                      summary.totalInterest > 0.01
                        ? 'text-emerald-800'
                        : summary.totalInterest < -0.01
                          ? 'text-amber-800'
                          : 'text-slate-900'
                    }`}
                  >
                    {formatCurrencyOrNumber(summary.totalInterest)}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    {summary.totalInterest >= 0 ? 'Interest earned / net' : 'Total interest cost'}
                  </div>
                </div>
              </div>

              <BalanceChart rows={schedule} initialBalance={inputs.pv} />
            </section>
          </div>
        </div>

        {/* Full-Width Amortization & Cash-Flow Table */}
        <ScheduleTable rows={schedule} onExportCsv={handleExportCsv} />

        {/* GitHub Export & Hosting Guide */}
        <section
          id="github-guide"
          aria-label="GitHub Export and Hosting Guide"
          className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Export &amp; Host on GitHub Pages
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                This repository includes a relative Vite base path and an automated GitHub Actions
                workflow for GitHub Pages deployment.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyGit}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedGit ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  Copied Commands
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy Git Commands
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            <pre className="p-3.5 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto leading-relaxed">
              <code>{gitPushCommands}</code>
            </pre>
            <ol className="text-xs text-slate-600 space-y-2 leading-relaxed pt-0.5">
              <li>
                <strong className="text-slate-900">1. Push to GitHub:</strong> Create an empty
                repository on GitHub and push the project files to the <code className="font-mono text-slate-800">main</code> branch.
              </li>
              <li>
                <strong className="text-slate-900">2. Enable GitHub Pages:</strong> Open your
                repository&apos;s <strong className="text-slate-800">Settings → Pages</strong> and
                set <strong className="text-slate-800">Source</strong> to{' '}
                <strong className="text-slate-800">GitHub Actions</strong>.
              </li>
              <li>
                <strong className="text-slate-900">3. Automatic Deployment:</strong> The included{' '}
                <code className="font-mono text-slate-800">.github/workflows/deploy.yml</code>{' '}
                builds and publishes the calculator automatically on every push.
              </li>
            </ol>
          </div>
        </section>
      </main>
    </div>
  );
}
