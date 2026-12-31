# Northstar Lending — Multi-Step Loan Application (Project Prototype)

A React + Vite multi-step loan application prototype with a responsive interface, three loan types, field validation, conditional work/business details, simulated identity verification, sample address suggestions, document preview, signature capture, local auto-save/resume, an illustrative eligibility calculation, an Express API and Playwright end-to-end tests.

## Important project and privacy notes

- This is a prototype for learning and evaluation, not a production banking product.
- Use fictional test data only. Do not enter real PAN, Aadhaar, bank or financial information.
- PAN/Aadhaar verification is simulated locally. No government or third-party identity service is contacted.
- Address suggestions are local examples, not a live geocoding service.
- The eligibility calculation is illustrative only; it is not credit underwriting, a pre-approval or a lender decision.
- Browser localStorage is not secure storage. Do not store real identity documents or signatures there.
- The Express API schema is intentionally minimal. Production deployment needs authentication, authorization, encryption, secure document storage, audit logs, rate limiting, consent/legal review and robust server-side validation.
- Follow the project owner's confidentiality, repository and submission rules. Do not make this project public if the assignment requires a private repository.

## Requirements

- Node.js 18+
- npm
- Optional: MongoDB running locally or a MongoDB connection string

## Run the frontend

```bash
npm install
npm run dev
```

Open http://localhost:5173.

The frontend works as a browser-only demonstration. It auto-saves draft data in localStorage and can resume after refresh in the same browser.

## Run the backend (optional)

1. Copy `.env.example` to `.env`.
2. Set `MONGODB_URI` to your MongoDB connection string.
3. Start the API:

```bash
npm run server
```

API health check: http://localhost:4000/api/health

The frontend attempts to POST a completed application to `http://localhost:4000/api/applications`. If the API is unavailable, it stores the demo submission locally in the browser.

## Run end-to-end tests

```bash
npx playwright install
npm run test:e2e
```

## Main implementation map

- `client/src/App.jsx`: steps, state, conditional fields, validation, simulated identity check, upload preview, signature capture, auto-save/resume and summary.
- `client/src/styles.css`: responsive banking-style visual design.
- `server/index.js`: Express health and application submission endpoints with MongoDB model.
- `tests/loan-application.spec.js`: initial browser E2E checks.

## Suggested next enhancements before any formal evaluation

1. Read the assignment PDF and align each screen and deliverable to its exact acceptance criteria.
2. Add a dedicated Home-loan property section and Business-loan turnover/registration fields if specified.
3. Add server-side validation for every field and secure file upload handling (for example, MIME sniffing, size limits, malware scanning and private object storage).
4. Add real image compression using a reviewed library and preserve original PDFs where required.
5. Add signature consent wording and a legally appropriate e-sign provider only if the assignment explicitly requires it.
6. Expand E2E tests to cover full successful Personal, Home and Business workflows, resume after reload, invalid values, file limits and signature capture.
7. Confirm the private repository invitation and push only to the repository created by the project owner.
