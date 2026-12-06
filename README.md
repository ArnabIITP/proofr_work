# FounderSignal

A candidate-to-founder discovery and safe outreach workspace for the Indian startup ecosystem.

- **Live app:** https://foundersignal-mu.vercel.app
- **Engineering methodology:** [Read the nine-section methodology](https://docs.google.com/document/d/1UGOG8lhMCjZWailMWs3Gi1uPmjkMTGFmkU7gDJEqZKI/edit?usp=sharing)
- **Repository:** https://github.com/ArnabIITP/proofr_work

## Product

- Candidate profile with education, experience, skills, interests, sectors and stage preferences.
- Upload a selectable-text PDF, TXT or Markdown CV. The server extracts education, experience, skills and domain interests; candidates review and edit the results.
- Source-linked 32-record founder directory, loaded at runtime from the canonical CSV.
- Explainable matching: 60% structured overlap and 40% TF-IDF cosine similarity.
- Founder profiles with source links, published-email status and domain DNS status.
- Grounded, editable email drafts and a local outreach tracker.
- Ethereal sandbox email preview. Founder addresses are blocked from the test route; no real founder email is sent.

## Run locally

Node.js 24 or later is required.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The demo does not require API keys or environment variables.

## Engineering checks

```bash
npm run typecheck
npm test
npm run verify:domains
npm run build
```

The passive DNS check records MX, SPF and DMARC data for company domains. It does not connect to SMTP or validate individual mailboxes. Use `npm run verify:domains:apply` to write refreshed domain-level results to a local CSV working copy, then review the diff before committing.

GitHub Actions runs the dependency audit, TypeScript checks, unit tests, passive DNS verification and production build on Node 24.

## Evaluation walkthrough

1. Open My profile and upload a text-based PDF resume; review the extracted details.
2. Edit skills and interests and see founder match scores update.
3. Search and filter the founder directory; save a founder.
4. Open a founder profile and inspect its sources, email status, DNS status and score breakdown.
5. Create and edit a grounded email draft.
6. Send a sandbox test to an address you control, confirm the own-inbox checkbox, and open the Ethereal preview URL.
7. Check the outreach tracker and reload to verify browser-local persistence.
8. Export the 32-record founder CSV.

## Data quality and safety

The sample contains 28 UGC Bharat Innovates 2026 delegate records and four official Y Combinator company/founder records. Public contacts are marked published / deliverability untested. The SatSure address is transcribed exactly as printed by the UGC source, and `founders@lab0.ai` is identified as a company-level contact inbox. Phone numbers were not imported, and no guessed addresses are included.

MX/SPF/DMARC results are domain-level evidence, not proof that an individual's mailbox exists. Founder addresses are hard-blocked from the Ethereal test endpoint. Public listing is not consent to unsolicited mail; this assignment build has no real founder-send route.

## Limitations

- The dataset is a finite, source-attributed 32-record sample, not a continuously refreshed hiring feed.
- Published emails have not been mailbox-deliverability verified.
- Ethereal is a preview sandbox, not production email OAuth.
- Scanned/image-only PDFs are not OCR processed.
- Profile and outreach data remain in browser localStorage, not a shared multi-user database.
- Ranking uses explainable TF-IDF and structured matching, not a trained reranker.

## Project structure

- `app/`: Next.js routes, API endpoints and global styles.
- `components/`: modular workspace views.
- `data/founders.csv`: canonical founder dataset.
- `lib/`: types, CSV loading, ranking, email composition, CV parsing and email guard.
- `scripts/`: passive DNS verification.
- `tests/`: unit and regression tests.
