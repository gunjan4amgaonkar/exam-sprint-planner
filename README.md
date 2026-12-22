# Exam Sprint Planner (PS-03)

Priority-weighted day-by-day revision planner. No backend or login; data stays in LocalStorage.

## Run
    npm install
    npm run dev      # start
    npm test         # scheduler tests
    npm run build    # production build (Vercel detects Vite automatically)

## How it works
- Hours per subject = difficulty x 3, unless you enter your own
- 30-minute blocks go to the highest (hours left / days left) x (1 + difficulty / 5)
- When time before an exam has no slack, that exam's work goes first
- Risk Radar: Safe = can miss today and still finish, Tight = cannot, At Risk = does not fit
- Recovery = smallest daily study time at which everything fits
