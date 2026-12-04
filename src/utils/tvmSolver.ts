export type TvmVariable = 'N' | 'I' | 'PV' | 'PMT' | 'FV';
export type PaymentTiming = 'END' | 'BEGIN';

export interface TvmInputs {
  n: number;
  iPercent: number;
  pv: number;
  pmt: number;
  fv: number;
  py: number;
  cy: number;
  timing: PaymentTiming;
}

export interface TvmSolveResult {
  ok: boolean;
  value?: number;
  updatedInputs?: TvmInputs;
  message: string;
}

export interface ScheduleRow {
  period: number;
  year: number;
  startingBalance: number;
  payment: number;
  interest: number;
  principalChange: number;
  endingBalance: number;
  cumulativeInterest: number;
  cumulativePayments: number;
}

export interface AnnualSummaryRow {
  year: number;
  startingBalance: number;
  totalPayment: number;
  totalInterest: number;
  principalChange: number;
  endingBalance: number;
}

export interface PlanningSummary {
  periodicRate: number;
  effectiveAnnualRate: number;
  totalPeriods: number;
  totalYears: number;
  totalPayments: number;
  totalInterest: number;
  netCashFlow: number;
  equationResidual: number;
  isBalanced: boolean;
}

const EPSILON = 1e-11;

export function roundTo(value: number, decimals = 6): number {
  if (!Number.isFinite(value)) return value;
  const factor = Math.pow(10, decimals);
  const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function formatSolverInput(value: number): string {
  if (!Number.isFinite(value)) return '0';
  if (Math.abs(value) < 1e-9) return '0';
  const rounded = roundTo(value, 6);
  // Show clean decimal string without trailing zeros beyond 2 decimals, or up to 6 decimals if needed
  const fixed2 = rounded.toFixed(2);
  if (Math.abs(rounded - Number(fixed2)) < 1e-7) {
    return String(Number(fixed2));
  }
  return String(rounded);
}

export function getEffectivePeriodicRate(iPercent: number, py: number, cy: number): number {
  if (py <= 0 || cy <= 0) {
    throw new Error('P/Y and C/Y must be greater than 0.');
  }
  const r = iPercent / 100;
  if (Math.abs(r) < 1e-14) return 0;
  const base = 1 + r / cy;
  if (base <= 0) {
    throw new Error('Interest rate is too low for the selected compounding frequency.');
  }
  return Math.expm1((cy / py) * Math.log1p(r / cy));
}

export function periodicRateToAnnualPercent(periodicRate: number, py: number, cy: number): number {
  if (Math.abs(periodicRate) < 1e-14) return 0;
  return 100 * cy * Math.expm1((py / cy) * Math.log1p(periodicRate));
}

export function tvmEquationResidual(
  n: number,
  periodicRate: number,
  pv: number,
  pmt: number,
  fv: number,
  timing: PaymentTiming
): number {
  const t = timing === 'BEGIN' ? 1 : 0;
  if (Math.abs(periodicRate) < 1e-12) {
    return pv + pmt * n + fv;
  }
  const growth = Math.exp(n * Math.log1p(periodicRate));
  const annuityFactor = Math.expm1(n * Math.log1p(periodicRate)) / periodicRate;
  return pv * growth + pmt * (1 + periodicRate * t) * annuityFactor + fv;
}

function solvePeriodicRate(
  n: number,
  pv: number,
  pmt: number,
  fv: number,
  timing: PaymentTiming
): number {
  if (n <= 0) {
    throw new Error('N must be greater than 0 to solve for I:%.');
  }
  if (Math.abs(pv) < EPSILON && Math.abs(pmt) < EPSILON && Math.abs(fv) < EPSILON) {
    throw new Error('Enter non-zero cash flows (PV, PMT, or FV) to solve for I:%.');
  }

  // Closed-form when PMT = 0
  if (Math.abs(pmt) < EPSILON) {
    if (Math.abs(pv) < EPSILON || Math.abs(fv) < EPSILON) {
      throw new Error('Both PV and FV must be non-zero when PMT is 0.');
    }
    const ratio = -fv / pv;
    if (ratio <= 0) {
      throw new Error('PV and FV must have opposite signs (+ inflow, - outflow).');
    }
    return Math.expm1(Math.log(ratio) / n);
  }

  const f = (rate: number) => tvmEquationResidual(n, rate, pv, pmt, fv, timing);

  if (Math.abs(f(0)) < 1e-9) {
    return 0;
  }

  const df = (rate: number) => {
    const h = Math.max(1e-7, Math.abs(rate) * 1e-6);
    if (rate - h <= -0.999999) {
      return (f(rate + h) - f(rate)) / h;
    }
    return (f(rate + h) - f(rate - h)) / (2 * h);
  };

  const refineBracket = (low: number, high: number): number | null => {
    let a = low;
    let b = high;
    let fa = f(a);
    let fb = f(b);
    if (!Number.isFinite(fa) || !Number.isFinite(fb)) return null;
    if (Math.abs(fa) < 1e-11) return a;
    if (Math.abs(fb) < 1e-11) return b;
    if (fa * fb > 0) return null;

    let x = 0.5 * (a + b);
    for (let iter = 0; iter < 80; iter++) {
      const fx = f(x);
      if (!Number.isFinite(fx)) {
        x = 0.5 * (a + b);
        continue;
      }
      if (Math.abs(fx) < 1e-11 || Math.abs(b - a) < 1e-13) {
        return x;
      }
      if (fa * fx < 0) {
        b = x;
        fb = fx;
      } else {
        a = x;
        fa = fx;
      }

      const deriv = df(x);
      let next = x;
      if (Number.isFinite(deriv) && Math.abs(deriv) > 1e-14) {
        next = x - fx / deriv;
      }
      if (!Number.isFinite(next) || next <= a || next >= b) {
        next = 0.5 * (a + b);
      }
      x = next;
    }
    return x;
  };

  // Prioritize non-negative periodic rate brackets first, then negative rates
  const positiveGrid = [
    0, 1e-6, 1e-5, 5e-5, 1e-4, 5e-4, 0.001, 0.0025, 0.005, 0.01, 0.02, 0.04,
    0.07, 0.1, 0.15, 0.25, 0.5, 1, 2, 5, 10,
  ];
  for (let idx = 0; idx < positiveGrid.length - 1; idx++) {
    const root = refineBracket(positiveGrid[idx], positiveGrid[idx + 1]);
    if (root !== null) return root;
  }

  const negativeGrid = [-0.99, -0.95, -0.8, -0.6, -0.4, -0.2, -0.1, -0.05, -0.01, -0.001, 0];
  for (let idx = negativeGrid.length - 2; idx >= 0; idx--) {
    const root = refineBracket(negativeGrid[idx], negativeGrid[idx + 1]);
    if (root !== null) return root;
  }

  throw new Error('No real interest rate solution. Check cash flow signs (+ inflow, - outflow).');
}

export function solveTvmVariable(target: TvmVariable, inputs: TvmInputs): TvmSolveResult {
  const { n, iPercent, pv, pmt, fv, py, cy, timing } = inputs;
  const t = timing === 'BEGIN' ? 1 : 0;

  if (py <= 0 || cy <= 0 || !Number.isFinite(py) || !Number.isFinite(cy)) {
    return { ok: false, message: 'P/Y and C/Y must be positive numbers.' };
  }

  try {
    switch (target) {
      case 'FV': {
        const i = getEffectivePeriodicRate(iPercent, py, cy);
        let solved: number;
        if (Math.abs(i) < 1e-12) {
          solved = -(pv + pmt * n);
        } else {
          const growth = Math.exp(n * Math.log1p(i));
          const annuityFactor = Math.expm1(n * Math.log1p(i)) / i;
          solved = -(pv * growth + pmt * (1 + i * t) * annuityFactor);
        }
        const cleaned = roundTo(solved, 6);
        return {
          ok: true,
          value: cleaned,
          updatedInputs: { ...inputs, fv: cleaned },
          message: `Solved FV = ${formatCurrencyOrNumber(cleaned)}`,
        };
      }

      case 'PV': {
        const i = getEffectivePeriodicRate(iPercent, py, cy);
        let solved: number;
        if (Math.abs(i) < 1e-12) {
          solved = -(fv + pmt * n);
        } else {
          const disc = Math.exp(-n * Math.log1p(i));
          const pvAnnuityFactor = (1 - disc) / i;
          solved = -(fv * disc + pmt * (1 + i * t) * pvAnnuityFactor);
        }
        const cleaned = roundTo(solved, 6);
        return {
          ok: true,
          value: cleaned,
          updatedInputs: { ...inputs, pv: cleaned },
          message: `Solved PV = ${formatCurrencyOrNumber(cleaned)}`,
        };
      }

      case 'PMT': {
        if (Math.abs(n) < 1e-12) {
          return { ok: false, message: 'N cannot be 0 when solving for PMT.' };
        }
        const i = getEffectivePeriodicRate(iPercent, py, cy);
        let solved: number;
        if (Math.abs(i) < 1e-12) {
          solved = -(pv + fv) / n;
        } else {
          const growth = Math.exp(n * Math.log1p(i));
          const annuityFactor = (1 + i * t) * (Math.expm1(n * Math.log1p(i)) / i);
          if (Math.abs(annuityFactor) < 1e-14) {
            return { ok: false, message: 'Cannot solve for PMT with the current N and rate.' };
          }
          solved = -(pv * growth + fv) / annuityFactor;
        }
        const cleaned = roundTo(solved, 6);
        return {
          ok: true,
          value: cleaned,
          updatedInputs: { ...inputs, pmt: cleaned },
          message: `Solved PMT = ${formatCurrencyOrNumber(cleaned)}`,
        };
      }

      case 'N': {
        const i = getEffectivePeriodicRate(iPercent, py, cy);
        let solved: number;
        if (Math.abs(i) < 1e-12) {
          if (Math.abs(pmt) < EPSILON) {
            return { ok: false, message: 'PMT cannot be 0 when I:% is 0 to solve for N.' };
          }
          solved = -(pv + fv) / pmt;
        } else {
          const k = (pmt * (1 + i * t)) / i;
          const denom = pv + k;
          const num = k - fv;
          if (Math.abs(denom) < 1e-14 || num / denom <= 0) {
            return {
              ok: false,
              message: 'No solution for N. Check cash flow signs (+ inflow, - outflow) and payment size.',
            };
          }
          solved = Math.log(num / denom) / Math.log1p(i);
        }
        if (!Number.isFinite(solved) || solved < 0) {
          return {
            ok: false,
            message: 'N is negative or undefined. Check cash flow signs and ensure PMT covers interest.',
          };
        }
        const cleaned = roundTo(solved, 4);
        return {
          ok: true,
          value: cleaned,
          updatedInputs: { ...inputs, n: cleaned },
          message: `Solved N = ${roundTo(cleaned, 4)}`,
        };
      }

      case 'I': {
        const periodic = solvePeriodicRate(n, pv, pmt, fv, timing);
        const annualPercent = periodicRateToAnnualPercent(periodic, py, cy);
        if (!Number.isFinite(annualPercent)) {
          return { ok: false, message: 'Interest rate diverged. Check your input values.' };
        }
        const cleaned = roundTo(annualPercent, 4);
        return {
          ok: true,
          value: cleaned,
          updatedInputs: { ...inputs, iPercent: cleaned },
          message: `Solved I:% = ${roundTo(cleaned, 4)}% per year`,
        };
      }
    }
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Unable to solve with the given inputs.',
    };
  }
}

export function computePlanningSummary(inputs: TvmInputs): PlanningSummary {
  let periodicRate = 0;
  let effectiveAnnualRate = 0;
  try {
    periodicRate = getEffectivePeriodicRate(inputs.iPercent, inputs.py, inputs.cy);
    effectiveAnnualRate = Math.expm1(inputs.cy * Math.log1p(inputs.iPercent / 100 / inputs.cy));
  } catch {
    periodicRate = 0;
    effectiveAnnualRate = 0;
  }

  const totalPeriods = Math.max(0, inputs.n);
  const totalYears = inputs.py > 0 ? totalPeriods / inputs.py : 0;
  const totalPayments = inputs.pmt * totalPeriods;
  const netCashFlow = inputs.pv + totalPayments + inputs.fv;
  // Total interest earned/paid across the timeline:
  // Sum of cash inflows + outflows: FV + PV + totalPayments is 0 in TVM identity;
  // Wait: PV + totalPayments + FV = net principal vs interest!
  // Let's double check:
  // Loan: PV = +300,000, PMT = -1,896.20, N = 360, FV = 0.
  // Total paid = 360 * -1,896.20 = -682,632.
  // Net cash flow (interest paid) = PV + totalPayments + FV = +300,000 - 682,632 + 0 = -382,632!
  // Savings: PV = -10,000, PMT = -400, N = 180, FV = +153,000.
  // Net cash flow (interest earned) = -10,000 - 72,000 + 153,000 = +71,000!
  // So `netCashFlow` is literally the exact signed total interest (+ earned / - paid) when equation balances!
  const residual = tvmEquationResidual(
    inputs.n,
    periodicRate,
    inputs.pv,
    inputs.pmt,
    inputs.fv,
    inputs.timing
  );

  return {
    periodicRate,
    effectiveAnnualRate,
    totalPeriods,
    totalYears,
    totalPayments,
    totalInterest: netCashFlow,
    netCashFlow,
    equationResidual: residual,
    isBalanced: Math.abs(residual) < 0.05,
  };
}

export function generateSchedule(inputs: TvmInputs, maxPeriods = 1200): ScheduleRow[] {
  const totalIntPeriods = Math.min(Math.max(0, Math.round(inputs.n)), maxPeriods);
  if (totalIntPeriods <= 0) return [];

  let i = 0;
  try {
    i = getEffectivePeriodicRate(inputs.iPercent, inputs.py, inputs.cy);
  } catch {
    return [];
  }

  const rows: ScheduleRow[] = [];
  let balance = inputs.pv;
  let cumulativeInterest = 0;
  let cumulativePayments = 0;
  const isBegin = inputs.timing === 'BEGIN';

  for (let period = 1; period <= totalIntPeriods; period++) {
    const startingBalance = balance;
    let interest: number;
    let endingBalance: number;

    if (isBegin) {
      const balanceAfterPmt = startingBalance + inputs.pmt;
      interest = balanceAfterPmt * i;
      endingBalance = balanceAfterPmt + interest;
    } else {
      interest = startingBalance * i;
      endingBalance = startingBalance + interest + inputs.pmt;
    }

    const principalChange = endingBalance - startingBalance;
    cumulativeInterest += interest;
    cumulativePayments += inputs.pmt;

    rows.push({
      period,
      year: Math.ceil(period / Math.max(1, inputs.py)),
      startingBalance,
      payment: inputs.pmt,
      interest,
      principalChange,
      endingBalance,
      cumulativeInterest,
      cumulativePayments,
    });

    balance = endingBalance;
  }

  return rows;
}

export function summarizeScheduleByYear(rows: ScheduleRow[]): AnnualSummaryRow[] {
  if (rows.length === 0) return [];
  const map = new Map<number, AnnualSummaryRow>();

  for (const row of rows) {
    const existing = map.get(row.year);
    if (!existing) {
      map.set(row.year, {
        year: row.year,
        startingBalance: row.startingBalance,
        totalPayment: row.payment,
        totalInterest: row.interest,
        principalChange: row.principalChange,
        endingBalance: row.endingBalance,
      });
    } else {
      existing.totalPayment += row.payment;
      existing.totalInterest += row.interest;
      existing.principalChange += row.principalChange;
      existing.endingBalance = row.endingBalance;
    }
  }

  return Array.from(map.values());
}

export function formatCurrencyOrNumber(val: number): string {
  if (!Number.isFinite(val)) return '0.00';
  const sign = val < -1e-9 ? '-' : '';
  const abs = Math.abs(val);
  return `${sign}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Safely evaluates simple arithmetic expressions such as "12*30" (n*t),
 * "4*15", or "-500/12" without using eval().
 */
export function parseMathExpression(raw: string): number {
  const cleaned = raw.replace(/,/g, '').replace(/\$/g, '').replace(/\s+/g, '');
  if (cleaned === '' || cleaned === '-' || cleaned === '.' || cleaned === '-.') {
    return 0;
  }
  if (!/^[0-9+\-*/().]+$/.test(cleaned)) {
    return NaN;
  }

  let pos = 0;

  const parseExpr = (): number => {
    let val = parseTerm();
    while (pos < cleaned.length && (cleaned[pos] === '+' || cleaned[pos] === '-')) {
      const op = cleaned[pos++];
      const rhs = parseTerm();
      val = op === '+' ? val + rhs : val - rhs;
    }
    return val;
  };

  const parseTerm = (): number => {
    let val = parseFactor();
    while (pos < cleaned.length && (cleaned[pos] === '*' || cleaned[pos] === '/')) {
      const op = cleaned[pos++];
      const rhs = parseFactor();
      if (op === '/') {
        if (rhs === 0) return NaN;
        val = val / rhs;
      } else {
        val = val * rhs;
      }
    }
    return val;
  };

  const parseFactor = (): number => {
    if (pos >= cleaned.length) return NaN;
    if (cleaned[pos] === '+') {
      pos++;
      return parseFactor();
    }
    if (cleaned[pos] === '-') {
      pos++;
      return -parseFactor();
    }
    if (cleaned[pos] === '(') {
      pos++;
      const inner = parseExpr();
      if (cleaned[pos] !== ')') return NaN;
      pos++;
      return inner;
    }

    const start = pos;
    let seenDot = false;
    while (pos < cleaned.length) {
      const ch = cleaned[pos];
      if (ch >= '0' && ch <= '9') {
        pos++;
      } else if (ch === '.' && !seenDot) {
        seenDot = true;
        pos++;
      } else {
        break;
      }
    }
    if (pos === start) return NaN;
    const numStr = cleaned.slice(start, pos);
    if (numStr === '.') return NaN;
    return Number(numStr);
  };

  const result = parseExpr();
  if (pos !== cleaned.length || !Number.isFinite(result)) {
    return NaN;
  }
  return result;
}
