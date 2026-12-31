# AI vehicle inspection

The investigating officer fills in the usual inspection form. An optional AI step then reads the photos and notes, points out problems, suggests what to check next, and gives the valuation team a second opinion.

**This is a prototype.** The AI is simulated with rules and the repair costs are dummy figures. See [What is simulated](#what-is-simulated).

## Try it

1. Run `npm install` and `npm run dev`, then open http://localhost:5173.
2. Click **Reset demo** in the sidebar to load the latest sample data.
3. Open **Vehicle Inspection** and choose **Gurmeet Kaur Dhillon** (PB 10 HK 1993, Tata Signa 4018).
4. Click **Fill with a problem vehicle**, then **Analyse with AI**.
5. Mark some checks as **OK** or **Problem**, then click **Submit inspection report**.
6. Open **Loan Valuation** to see the AI insights beside the three loan scenarios.

*Fill with sample data* gives a healthy vehicle instead.

## What the AI gives the officer

| Output | What it shows |
| --- | --- |
| 1. AI observations | Numbered marks on the sample photos, and problems found in the officer's words |
| 2. Smart suggestions | Areas not covered yet, such as engine oil, brakes or suspension |
| 3. Risk identification | High, Medium or Low risk, the reason, and a likely repair cost |
| 4. Inspection guidance | Checks to do on site, marked **OK** or **Problem** |
| 5. Valuation support | Total repair cost, and ratings that look too generous |

The officer stays in control. The AI step can be skipped, a wrong finding can be marked **Not correct**, and a rating changes only when the officer clicks the button.

## Worked example

This uses the sample case above. The vehicle's age is part of the calculation, so the rupee values change when the calendar year changes. The values below are for 2026.

### 1. What the officer enters

- **Description:** "Engine condition is poor. Unusual knocking noise when idling. Black smoke on acceleration."
- **Notes:** "Oil leakage near the sump." and "Dent on the front panel."
- **Photos:** front, side, engine bay, odometer, tyres and chassis
- **Ratings:** Engine Fair, Chassis Good, Body Fair, Tyres Fair, Brakes Good, Transmission Good

### 2. What the AI finds

11 possible issues, 6 of them high risk, with 17 checks to do.

| Issue | Risk | Found in | Likely repair cost |
| --- | --- | --- | --- |
| Oil leakage | High | Photo and note | ₹8,000 to ₹25,000 |
| Cut or bulge in a tyre | High | Photo | ₹18,000 to ₹40,000 |
| Crack or bend in the chassis | High | Photo | ₹35,000 to ₹1,20,000 |
| Unusual engine noise | High | Description | ₹60,000 to ₹2,00,000 |
| Exhaust smoke | High | Description | ₹40,000 to ₹1,50,000 |
| Engine reported in poor condition | High | Description | Not added, because the exact engine faults are listed above |
| Cracked or broken glass | Medium | Photo | ₹6,000 to ₹18,000 |
| Body damage or damaged parts | Medium | Photo and note | ₹8,000 to ₹30,000 |
| Worn tyres | Medium | Photo | ₹35,000 to ₹75,000 |
| Rust | Medium | Photo | ₹8,000 to ₹30,000 |
| Broken lamp | Low | Photo | ₹3,000 to ₹10,000 |
| **Total** | | | **₹2,21,000 to ₹6,98,000** |

### 3. What the officer checks

For the oil leakage, the AI asks the officer to:

1. Wipe the leak area clean, run the engine for 10 minutes and look for fresh oil.
2. Check the oil level and colour on the dipstick.

| Result | What happens |
| --- | --- |
| Either check is a **Problem** | The risk is shown as confirmed and stays High |
| Both checks are **OK** | The risk drops to Medium and the repair cost to about ₹8,000 |

### 4. What the valuation team sees

The findings point to lower ratings than the officer gave for three parts:

| Part | Officer | AI |
| --- | --- | --- |
| Engine | Fair | Poor |
| Chassis | Good | Poor |
| Tyres | Fair | Poor |

The same valuation is then worked out with each set of ratings:

| Step | Officer's ratings | AI's ratings |
| --- | --- | --- |
| Market value before inspection | ₹19,33,081 | ₹19,33,081 |
| Engine condition | −₹1,35,000 | −₹3,48,000 |
| Physical condition | −₹97,000 | −₹3,14,000 |
| Kilometres driven | +₹19,000 | +₹19,000 |
| Accident history (minor) | −₹77,000 | −₹77,000 |
| **Vehicle value** | **₹16,43,081** | **₹12,13,081** |

The AI's value is ₹4,30,000 lower. That matters for the loan amount:

| Scenario | Loan amount | Share of officer's value | Share of AI's value |
| --- | --- | --- | --- |
| Safe | ₹8,80,000 | 54% | 73% |
| Medium | ₹11,20,000 | 68% | 92% |
| Worst-Case | ₹12,80,000 | 78% | 106% |

If the AI is right, the Worst-Case loan would be more than the vehicle is worth.

## Why there are two values

- **The officer's value decides the loan.** All three scenarios are based on it.
- **The AI's value is a second opinion.** It does not change the scenarios. The credit officer sees a warning and decides.
- **The repair cost is for information.** It is not deducted, because lower ratings already reduce the value.

If the officer accepts the AI's ratings before submitting, both values become the same.

## What is simulated

- **Sample photos:** the damage and its position are fixed in the code.
- **Uploaded photos:** only sharpness and light are really checked. Damage is not detected, so the officer should add a caption such as "Oil dripping from the bottom".
- **Notes:** the AI matches keywords in English. It understands "No smoke or oil leak" as no problem, but unusual wording can be missed.
- **Repair costs and valuation rules:** dummy figures, not Sakthi Finance rules.

## Where the code is

| File | Purpose |
| --- | --- |
| `src/lib/inspectAI.js` | Fault rules, checks, repair costs and the AI's value |
| `src/components/InspectionAI.jsx` | The assistant, the report and the valuation insights |
| `src/pages/Inspection.jsx` | Inspection form and photo slots |
| `src/lib/engine.js` | Vehicle valuation and loan scenarios |

To change a repair cost or a check, edit the `ISSUES` list in `src/lib/inspectAI.js`.
