# Sakthi Finance – commercial vehicle loan prototype

React front end only. There is no backend, database or external API. All people, documents, scores and calculations are dummy data.

```
npm install
npm run dev      # http://localhost:5173
npm run build    # static files in dist/
```

## Demo script (about 8 minutes)

The yellow button at the top always shows the next step.

1. **WhatsApp AI Assistant** – tap a suggested message (Hindi, English or Tamil), type your own, or use the microphone. Answer the questions and send the documents. To save time, use *Fill in the rest of the enquiry*. Finish with *Create Loan Application*.
2. **AI Document Verification** – starts by itself. The default documents contain a PAN/Aadhaar name mismatch and a 2015/2016 year mismatch.
3. **Credit Officer** – review the report, then approve and assign an investigating officer.
4. **Vehicle Inspection** – use *Fill with a problem vehicle*, then *Analyse with AI* to see observations, suggestions, risks, guided checks and valuation support. *Fill with sample data* gives a healthy vehicle. The AI step is optional.
5. **AI Loan Valuation** – three scenarios appear after a few seconds, in rising order: Safe (comfortable to lend), Medium (can extend to) and Worst-Case (the most we can push).
6. **Credit Officer** – choose or change the amount, then send the offer.
7. **Customer phone** – accept or reject. Rejecting opens the follow-up and revised-offer path.
8. **Deal Management** – complete documents and disburse, then send an EMI reminder and pay it on the phone.

*Presenter controls* on the WhatsApp page switch the next customer's documents between small mismatches, clean and high risk. The phone icon in the top bar shows the customer's phone beside any page. `#/customer` opens it alone in a second window, in sync. *Reset demo* in the sidebar restores the starting data.

The inspection assistant matches keywords in the officer’s English notes and knows what is drawn in the sample photos. Photos you upload get a real sharpness and light check, but damage in them is not detected. See [AI_INSPECTION_README.md](AI_INSPECTION_README.md) for a worked example.

## Where things are

| File | Purpose |
| --- | --- |
| `src/store.js` | Shared state and every workflow step |
| `src/lib/bot.js` | WhatsApp conversation logic |
| `src/lib/i18n.js` | Replies in English, Hindi (both scripts) and Tamil |
| `src/lib/inspectAI.js` | Simulated inspection assistant: fault rules, checks and dummy repair costs |
| `src/lib/engine.js` | Simulated verification, valuation and EMI maths |
| `src/data/seed.js` | Dummy customers and loans |
| `src/pages/` | One file per module |
