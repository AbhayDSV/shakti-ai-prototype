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
  A[WhatsApp enquiry] --> O[Customer gives consent]
  O --> B[Lead]
  B --> C[AI document check]
  C --> D[Credit review]
  D --> E[Vehicle inspection]
  E --> F[AI valuation]
  F --> G[Credit officer recommends]
  G --> L[Approval by 2 or 3 senior officers]
  L -->|Approved| H[WhatsApp offer]
  L -->|Sent back one step| L
  L -->|Level 1 sends back| G
  L -->|Rejected| X
  H -->|Accepts| M[Final documents cleared]
  M --> N[Loan letter on WhatsApp]
  N --> I[Disbursement]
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
| Credit Officer | Credit officer | First review, recommended loan amount, rejection and follow-up |
| Vehicle Inspection | Investigating officer | Inspection form, photos and an optional AI assistant |
| Loan Valuation | Credit officer | Vehicle value, three loan scenarios and AI insights from the inspection |
| Loan Approvals | Senior officers | Multi-level approval, AI anomaly check and audit trail |
| Deal Management | Loan servicing | Final documents, loan letter, disbursement and payment history |
| EMI and Payments | Loan servicing | Due and overdue EMIs, reminders and collections |

The WhatsApp assistant replies in English, Hindi, Hinglish and Tamil, based on the language the customer writes in.

After the name and mobile number, the assistant explains what it collects and why, and asks for consent. It asks about the vehicle, income and documents only if the customer agrees. If the customer does not agree, the enquiry stops and no lead is created. The time and method of consent are shown on the lead.

## Demo script (about 10 minutes)

When an officer passes a case on, a signing box opens. The demo PIN or OTP is shown there; click **Fill in**, then **Confirm and sign**.

The bar at the top always shows the next step and a button that takes you there.

1. **WhatsApp Assistant:** tap a suggested message, then answer the questions. After the name and mobile number, the assistant asks for consent. Tap **I agree** (shown in the customer's language) to continue, then send the sample documents. To save time, use **Fill in the rest of the enquiry**. Finish by creating the loan application.
2. **Document Verification:** starts by itself after a few seconds. The report then goes to the credit officer.
3. **Credit Officer:** review the report, choose an investigating officer and click **Approve and assign inspection**.
4. **Vehicle Inspection:** click **Fill with a problem vehicle**, then **Analyse with AI**. Submit the report. For a healthy vehicle, use **Fill with sample data** instead.
5. **Loan Valuation:** three loan scenarios appear after a few seconds.
6. **Credit Officer:** choose or change the amount, then click **Sign and send for approval**.
7. **Loan Approvals:** read the AI anomaly check, then approve, send back or reject at each level. After the last approval, the offer goes to the customer on WhatsApp.
8. **Customer phone:** accept or reject the offer. If it is rejected, the credit officer can follow up and send a revised offer.
9. **Deal Management:** click **Complete all and send loan letter**. The customer gets the letter on WhatsApp and can download it as a PDF. Then disburse the loan. Send an EMI reminder, then pay it on the customer's phone.

### Presenter tips

- **Customer's documents:** *Presenter controls* on the WhatsApp page set what the next customer sends: small mismatches, clean or high risk.
- **Customer phone beside any page:** use the phone icon in the top bar.
- **Customer phone in its own window:** open `#/customer`. It stays in sync with the portal in the same browser.
- **Start again:** use **Reset demo** in the sidebar. This clears all demo activity.
- **Skip ahead:** the app starts with 16 sample customers at different stages, so you can open any step directly.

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

5. **Recommendation.** The credit officer picks an amount and signs. Going above the Worst-Case amount needs a written reason.
6. **Approval.** The Branch Credit Manager and the Regional Credit Head approve and sign. The AI finds nothing unusual, and the loan is below ₹10,00,000, so a third approval is not needed.
7. **Deal.** The offer goes out, Abhay accepts on WhatsApp and gets the loan letter once the final documents are cleared. The loan is then disbursed, and the first EMI is paid from a reminder.

For a detailed example of the AI inspection step, see [AI_INSPECTION_README.md](AI_INSPECTION_README.md).

## Loan approval and AI anomaly check

No single officer can approve a loan. After the credit officer's recommendation, senior officers review it in order:

| Level | Officer | When |
| --- | --- | --- |
| 1 | Branch Credit Manager | Every loan |
| 2 | Regional Credit Head | Every loan |
| 3 | Chief Credit Officer | The loan is ₹10,00,000 or more, is above the Worst-Case limit, or the AI marked a decision as highly unusual |

Each senior officer can approve, reject, or send the case back with a comment. A case that is sent back goes one step back, to the previous officer, for further verification. It is not rejected. That officer checks again and approves with a comment, or sends it back one more step. Level 1 sends it back to the credit officer, who can change the amount.

**What the AI checks.** Every recommendation, approval and rejection is compared with 60 past decisions by the same officer and with decisions by other officers. The check runs for a few seconds on screen when the case is passed on, and shows what it is comparing. The next officer can decide only after it ends. The AI points out when:

- the officer usually decided the opposite way on similar applications
- other officers usually decided the opposite way
- the loan amount, scenario or vehicle value is higher than usual
- the inspection findings do not match the officer's ratings, or high risks have no comment
- an officer approved after an earlier AI warning
- there are too few similar past cases to compare

The AI never blocks or changes a decision. If it marks a decision as highly unusual, the next officer must write a comment to approve. When there is no next officer, internal audit gets the notification.

**Example.** Open **Loan Approvals** and choose **Manoj Tiwari**. Priya Raman recommended ₹3,70,000, although Priya had rejected 7 of 8 similar applications for reasons such as a low bureau score and failed document checks. The AI marks this as highly unusual, so the Chief Credit Officer must also approve. **Selvi Arumugam** is a normal case to compare with.

**Signing and audit trail.** Officers sign with an approval PIN, an OTP or a signature drawn on screen. Three wrong tries lock signing for 30 seconds. The audit trail keeps the officer's name, role and employee number, the decision, comments, time, signing method, reference number and AI result. PINs and codes are not saved in it.

## What is simulated

| Area | In this prototype | A live system would need |
| --- | --- | --- |
| WhatsApp | A chat screen inside the app | WhatsApp Business API |
| Customer consent | Sample wording, saved in the browser with the time | Wording approved by the legal team, a full privacy notice, a secure consent record and a working way to withdraw consent |
| Voice notes | Three ready-made notes; nothing is recorded | Speech-to-text service |
| Understanding messages | Keyword rules | A language model |
| Document reading | Results are generated. Uploaded files are shown but not read | OCR and KYC services |
| Vehicle registry and bureau score | Dummy values | Vehicle registry and credit bureau access |
| Vehicle photos | Damage is marked only on the sample photos | An image recognition model |
| Valuation, interest and loan limits | Demo formulas | Sakthi Finance's own lending rules |
| Anomaly check | Fixed rules on made-up past decisions | Real loan history and tested models |
| Officer signing | Demo PINs and codes shown on screen; a drawn signature with no certificate | Secure sign-in, SMS OTP and certificate-based digital signatures |
| Audit trail | Kept in the browser and cleared by **Reset demo** | A protected server log that cannot be changed |
| Loan letter | A PDF made in the browser and marked as a demo | An approved letter format, a certificate-based signature and the Key Facts Statement |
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
| `src/lib/approval.js` | Approval levels, sign-off and audit entries |
| `src/lib/letter.js` | Loan letter layout and PDF |
| `src/lib/anomaly.js` | AI anomaly check |
| `src/data/seed.js` | Sample customers and loans |
| `src/data/officers.js` | Officers, roles and demo PINs |
| `src/data/history.js` | Made-up past decisions for the anomaly check |
| `src/pages/` | One file for each page |
| `src/components/` | Shared parts, including the phone and the inspection assistant |
| `src/styles.css` | All styling and brand colours |

- **State:** saved in the browser's `localStorage` under `shakti-demo`, and shared between open tabs.
- **Sample data changes:** after editing `src/data/seed.js`, use **Reset demo** to see them.
- **Loan rules:** interest, loan-to-value limits and scenario margins are in `runValuation` in `src/lib/engine.js`.
