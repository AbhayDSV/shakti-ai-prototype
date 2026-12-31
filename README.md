# Sakthi Finance: commercial vehicle loan prototype

A clickable prototype of the full loan journey for second-hand commercial vehicles. The customer applies and pays on WhatsApp, and Sakthi Finance staff handle everything else in one portal.

**This is a demo, not a working loan system.** It runs entirely in the browser with no backend, database or external service. All people, documents, scores and calculations are dummy data, and the AI is simulated with rules.

## Run it

You need Node.js 20.19 or later (or 22.12 or later).

```
npm install
npm run dev      # open http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app for development |
| `npm run build` | Creates static files in `dist/`, which can be hosted from any folder |
| `npm run preview` | Serves the built files locally |

## The loan journey

```mermaid
flowchart LR
  A[WhatsApp enquiry] --> B[Lead]
  B --> C[AI document check]
  C --> D[Credit review]
  D --> E[Vehicle inspection]
  E --> F[AI valuation]
  F --> G[Final decision]
  G --> H[WhatsApp offer]
  H -->|Accepts| I[Deal and disbursement]
  I --> J[EMI reminders and payment]
  H -->|Rejects| K[Follow-up]
  K -->|Revised offer| G
  D -->|Rejected| X[Closed]
  G -->|Rejected| X
```

## What is in the app

| Page | Who uses it | What it does |
| --- | --- | --- |
| Overview | Branch operations | Open applications, pipeline, overdue EMIs and recent activity |
| WhatsApp Assistant | Customer and presenter | The customer's chat, and what the AI understands from it |
| Lead Management | Branch operations | All applications as a list or a board, with search and filters |
| Document Verification | Branch operations | Compares the customer's answers, documents and a dummy vehicle registry |
| Credit Officer | Credit officer | First review, final loan amount, rejection and follow-up |
| Vehicle Inspection | Investigating officer | Inspection form, photos and an optional AI assistant |
| Loan Valuation | Credit officer | Vehicle value, three loan scenarios and AI insights from the inspection |
| Deal Management | Loan servicing | Final documents, disbursement and payment history |
| EMI and Payments | Loan servicing | Due and overdue EMIs, reminders and collections |

The WhatsApp assistant replies in English, Hindi, Hinglish and Tamil, based on the language the customer writes in.

## Demo script (about 8 minutes)

The bar at the top always shows the next step and a button that takes you there.

1. **WhatsApp Assistant:** tap a suggested message, then answer the questions and send the sample documents. To save time, use **Fill in the rest of the enquiry**. Finish by creating the loan application.
2. **Document Verification:** starts by itself after a few seconds. The report then goes to the credit officer.
3. **Credit Officer:** review the report, choose an investigating officer and click **Approve and assign inspection**.
4. **Vehicle Inspection:** click **Fill with a problem vehicle**, then **Analyse with AI**. Submit the report. For a healthy vehicle, use **Fill with sample data** instead.
5. **Loan Valuation:** three loan scenarios appear after a few seconds.
6. **Credit Officer:** choose or change the amount, then click **Generate offer and send on WhatsApp**.
7. **Customer phone:** accept or reject the offer. If it is rejected, the credit officer can follow up and send a revised offer.
8. **Deal Management:** complete the documents and disburse the loan. Send an EMI reminder, then pay it on the customer's phone.

### Presenter tips

- **Customer's documents:** *Presenter controls* on the WhatsApp page set what the next customer sends: small mismatches, clean or high risk.
- **Customer phone beside any page:** use the phone icon in the top bar.
- **Customer phone in its own window:** open `#/customer`. It stays in sync with the portal in the same browser.
- **Start again:** use **Reset demo** in the sidebar. This clears all demo activity.
- **Skip ahead:** the app starts with 14 sample customers at different stages, so you can open any step directly.

## Example: Abhay Singh

This is the first customer suggested in the demo. The vehicle's age is part of the calculation, so the rupee values change when the calendar year changes. The values below are for 2026, with **Small mismatches** and **Fill with sample data**.

1. **Enquiry.** Abhay asks for ₹8,00,000 against a Tata LPT 2518 (TN 37 BX 4521). He earns ₹95,000 a month and pays ₹12,000 in existing EMIs.
2. **Document check.** The AI finds two warnings and gives a risk score of 41 out of 100, which is moderate:
   - The PAN says "Abhay Singh Patel" but the Aadhaar says "Abhay Singh".
   - Abhay said the vehicle is from 2015, but the RC says 2016.
3. **Inspection.** The officer confirms 2016 from the chassis plate and rates most parts Good.
4. **Valuation.** The vehicle is valued at ₹10,90,779, and the AI suggests the Medium scenario:

   | Scenario | Meaning | Loan amount | EMI (36 months at 14%) |
   | --- | --- | --- | --- |
   | Safe | We can lend this comfortably | ₹5,40,000 | ₹18,456 |
   | Medium | We can extend up to this | ₹6,90,000 | ₹23,583 |
   | Worst-Case | The most we can push | ₹7,90,000 | ₹27,000 |

5. **Offer.** The credit officer picks an amount. Going above the Worst-Case amount needs a written reason.
6. **Deal.** Abhay accepts on WhatsApp, the loan is disbursed, and the first EMI is paid from a reminder.

For a detailed example of the AI inspection step, see [AI_INSPECTION_README.md](AI_INSPECTION_README.md).

## What is simulated

| Area | In this prototype | A live system would need |
| --- | --- | --- |
| WhatsApp | A chat screen inside the app | WhatsApp Business API |
| Voice notes | Three ready-made notes; nothing is recorded | Speech-to-text service |
| Understanding messages | Keyword rules | A language model |
| Document reading | Results are generated. Uploaded files are shown but not read | OCR and KYC services |
| Vehicle registry and bureau score | Dummy values | Vehicle registry and credit bureau access |
| Vehicle photos | Damage is marked only on the sample photos | An image recognition model |
| Valuation, interest and loan limits | Demo formulas | Sakthi Finance's own lending rules |
| Payments | A dummy payment screen; no money moves | Payment gateway |
| Sign-in | None. Anyone can open every page | User accounts and access rights |

**Do not enter real customer details or upload real documents.** Everything is stored unprotected in the browser. The prototype has not been built for lending or data protection rules, so it must not be used for real loans.

## For developers

Built with React 19 and Vite 8, in JavaScript. There are no automated tests in the project.

| File | Purpose |
| --- | --- |
| `src/App.jsx` | Layout, navigation, search and notifications |
| `src/store.js` | Shared state, every workflow step and the timers that drive the demo |
| `src/lib/bot.js` | WhatsApp conversation logic |
| `src/lib/i18n.js` | Replies in English, Hindi, Hinglish and Tamil |
| `src/lib/engine.js` | Document checks, risk score, valuation, scenarios and EMI maths |
| `src/lib/inspectAI.js` | Inspection assistant: fault rules, checks and repair costs |
| `src/data/seed.js` | Sample customers and loans |
| `src/pages/` | One file for each page |
| `src/components/` | Shared parts, including the phone and the inspection assistant |
| `src/styles.css` | All styling and brand colours |

- **State:** saved in the browser's `localStorage` under `shakti-demo`, and shared between open tabs.
- **Sample data changes:** after editing `src/data/seed.js`, use **Reset demo** to see them.
- **Loan rules:** interest, loan-to-value limits and scenario margins are in `runValuation` in `src/lib/engine.js`.
