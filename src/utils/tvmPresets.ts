import { TvmInputs, TvmVariable } from './tvmSolver';

export type PlanningCategory = 'compound' | 'loans' | 'annuities';

export interface TvmPreset {
  id: string;
  category: PlanningCategory;
  name: string;
  summary: string;
  solveTarget: TvmVariable;
  inputs: TvmInputs;
}

export const PLANNING_CATEGORIES: { id: PlanningCategory; label: string }[] = [
  { id: 'compound', label: 'Compound Interest' },
  { id: 'loans', label: 'Loans' },
  { id: 'annuities', label: 'PMT Annuities' },
];

export const TVM_PRESETS: TvmPreset[] = [
  // Compound Interest
  {
    id: 'compound-lump-sum',
    category: 'compound',
    name: 'Lump-Sum Growth',
    summary: '$10,000 invested at 7.5% APR compounded monthly for 10 years',
    solveTarget: 'FV',
    inputs: {
      n: 120,
      iPercent: 7.5,
      pv: -10000,
      pmt: 0,
      fv: 0,
      py: 12,
      cy: 12,
      timing: 'END',
    },
  },
  {
    id: 'compound-monthly-savings',
    category: 'compound',
    name: 'Savings With Deposits',
    summary: '$5,000 initial + $400/mo at 6.8% APR for 15 years',
    solveTarget: 'FV',
    inputs: {
      n: 180,
      iPercent: 6.8,
      pv: -5000,
      pmt: -400,
      fv: 0,
      py: 12,
      cy: 12,
      timing: 'END',
    },
  },
  {
    id: 'compound-rule-of-72',
    category: 'compound',
    name: 'Time to Double',
    summary: 'Periods required to double $10,000 at 7.2% annual compounding',
    solveTarget: 'N',
    inputs: {
      n: 0,
      iPercent: 7.2,
      pv: -10000,
      pmt: 0,
      fv: 20000,
      py: 1,
      cy: 1,
      timing: 'END',
    },
  },

  // Loans
  {
    id: 'loans-mortgage-30',
    category: 'loans',
    name: '30-Year Mortgage',
    summary: '$350,000 home loan at 6.5% APR over 360 monthly payments',
    solveTarget: 'PMT',
    inputs: {
      n: 360,
      iPercent: 6.5,
      pv: 350000,
      pmt: 0,
      fv: 0,
      py: 12,
      cy: 12,
      timing: 'END',
    },
  },
  {
    id: 'loans-auto-60',
    category: 'loans',
    name: '5-Year Auto Loan',
    summary: '$32,000 vehicle financing at 5.9% APR over 60 months',
    solveTarget: 'PMT',
    inputs: {
      n: 60,
      iPercent: 5.9,
      pv: 32000,
      pmt: 0,
      fv: 0,
      py: 12,
      cy: 12,
      timing: 'END',
    },
  },
  {
    id: 'loans-payoff-n',
    category: 'loans',
    name: 'Loan Payoff Duration',
    summary: 'Months to pay off $18,000 at 8.5% APR paying $450/mo',
    solveTarget: 'N',
    inputs: {
      n: 0,
      iPercent: 8.5,
      pv: 18000,
      pmt: -450,
      fv: 0,
      py: 12,
      cy: 12,
      timing: 'END',
    },
  },

  // PMT Annuities
  {
    id: 'annuity-retirement-payout',
    category: 'annuities',
    name: 'Retirement Payout (END)',
    summary: 'Monthly withdrawal from a $600,000 nest egg over 25 years at 5.5%',
    solveTarget: 'PMT',
    inputs: {
      n: 300,
      iPercent: 5.5,
      pv: -600000,
      pmt: 0,
      fv: 0,
      py: 12,
      cy: 12,
      timing: 'END',
    },
  },
  {
    id: 'annuity-due-begin',
    category: 'annuities',
    name: 'Annuity Due (BEGIN)',
    summary: '$750/mo deposited at start of each month for 20 years at 6.0%',
    solveTarget: 'FV',
    inputs: {
      n: 240,
      iPercent: 6.0,
      pv: 0,
      pmt: -750,
      fv: 0,
      py: 12,
      cy: 12,
      timing: 'BEGIN',
    },
  },
  {
    id: 'annuity-sinking-fund',
    category: 'annuities',
    name: 'Sinking Fund Target',
    summary: 'Monthly deposit needed to accumulate $50,000 in 5 years at 4.5%',
    solveTarget: 'PMT',
    inputs: {
      n: 60,
      iPercent: 4.5,
      pv: 0,
      pmt: 0,
      fv: 50000,
      py: 12,
      cy: 12,
      timing: 'END',
    },
  },
];

export const FREQUENCY_OPTIONS: { value: number; label: string }[] = [
  { value: 1, label: '1 (Annual)' },
  { value: 2, label: '2 (Semi-Annual)' },
  { value: 4, label: '4 (Quarterly)' },
  { value: 6, label: '6 (Bi-Monthly)' },
  { value: 12, label: '12 (Monthly)' },
  { value: 24, label: '24 (Semi-Monthly)' },
  { value: 26, label: '26 (Bi-Weekly)' },
  { value: 52, label: '52 (Weekly)' },
  { value: 365, label: '365 (Daily)' },
];
