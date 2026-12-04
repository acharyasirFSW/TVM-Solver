# Time Value of Money (TVM) Solver

A clean, responsive Time Value of Money calculator built with React, TypeScript, Vite, and Tailwind CSS for financial planning across **compound interest**, **loans & mortgages**, and **PMT annuities**.

## Features

- **Classic TVM Solver Interface**: Solve directly for `N`, `I:%`, `PV`, `PMT`, or `FV` using individual **Solve** buttons, configurable `P/Y` and `C/Y` frequencies, and `END` / `BEGIN` payment timing.
- **Financial Planning Scenarios**: One-click presets for Compound Interest, Loans & Mortgages, and Ordinary / Due Annuities.
- **Live Breakdown & Amortization Schedule**: Real-time calculation of Effective Annual Rate (EAR), total payments, total interest, period-by-period or annual schedule, balance growth chart, and CSV export.
- **Cash Flow Sign Convention**: Standard financial sign convention (inflows positive `+`, outflows negative `-`).

## Local Development

```bash
npm install --legacy-peer-deps
npm run dev
```

Build for production:

```bash
npm run build
```

## Hosting on GitHub Pages

This repository is pre-configured with `base: './'` in `vite.config.ts` and a GitHub Actions workflow in `.github/workflows/deploy.yml`.

1. Create a new repository on GitHub (or import this project).
2. Push this codebase to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: TVM Solver"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
3. In your GitHub repository, open **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to **GitHub Actions**.
5. GitHub will automatically build and publish the site at `https://<your-username>.github.io/<your-repo>/`.
