import { useMemo, useState } from 'react';
import { TvmSolverPanel, FieldStrings } from './components/TvmSolverPanel';
import {
  PaymentTiming,
  TvmInputs,
  TvmVariable,
  formatSolverInput,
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

  const invalidFields = useMemo(() => {
    return {
      n: Number.isNaN(parseFieldNumber(fieldStrings.n)),
      iPercent: Number.isNaN(parseFieldNumber(fieldStrings.iPercent)),
      pv: Number.isNaN(parseFieldNumber(fieldStrings.pv)),
      pmt: Number.isNaN(parseFieldNumber(fieldStrings.pmt)),
      fv: Number.isNaN(parseFieldNumber(fieldStrings.fv)),
    };
  }, [fieldStrings]);

  const handleFieldChange = (field: keyof FieldStrings, rawValue: string) => {
    setFieldStrings((prev) => ({ ...prev, [field]: rawValue }));
    setLastSolved(null);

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
  };

  const handleTimingChange = (timing: PaymentTiming) => {
    setInputs((prev) => ({ ...prev, timing }));
    setLastSolved(null);
  };

  const handleReset = () => {
    setInputs(INITIAL_INPUTS);
    setFieldStrings(INITIAL_STRINGS);
    setStatusMessage('Enter the given values.');
    setStatusType('neutral');
    setLastSolved(null);
  };

  return (
    <main className="min-h-screen w-full bg-slate-50 flex items-center justify-center p-4 sm:p-6">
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
    </main>
  );
}
