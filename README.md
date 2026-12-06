# FounderSignal

A candidate-to-founder discovery and safe outreach workspace for the Indian startup ecosystem.

- **Live app:** https://foundersignal-mu.vercel.app
- **Engineering methodology:** [Read the nine-section methodology](https://docs.google.com/document/d/1UGOG8lhMCjZWailMWs3Gi1uPmjkMTGFmkU7gDJEqZKI/edit?usp=sharing)
- **Repository:** https://github.com/ArnabIITP/proofr_work

## Product

- First-run CV onboarding followed by a reviewable candidate profile; no account login is needed for this assignment demo.
- PDF, TXT and Markdown CV import. The parser extracts contact fields, headline, profile summary, education and experience timelines, selected projects, skills and domain interests. PDF link annotations are inspected to recover LinkedIn and GitHub URLs when present.
- A source-linked 32-record founder directory, loaded at runtime from the canonical CSV.
- Explainable matching: 60% structured overlap and 40% TF-IDF cosine similarity, with profile summaries, work history and projects included in the text signal.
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

1. Upload a text-based PDF resume or build a profile manually.
2. Review the prefilled name, contact links, education, experience and timeline entries; correct anything that was not extracted accurately.
3. Edit skills and interests and see founder match scores update.
4. Search the founder cards, filter by sector and fit score, and save founders.
5. Open a founder profile and inspect its sources, email status, DNS status and score breakdown.
6. Create and edit a grounded email draft.
7. Send a sandbox test to an address you control, confirm the own-inbox checkbox, and open the Ethereal preview URL.
8. Check the outreach tracker and reload to verify browser-local persistence. Export the 32-record founder CSV.

## Data quality and safety

The sample contains 28 UGC Bharat Innovates 2026 delegate records and four official Y Combinator company/founder records. Public contacts are marked published / deliverability untested. The SatSure address is transcribed exactly as printed by the UGC source, and `founders@lab0.ai` is identified as a company-level contact inbox. Phone numbers were not imported into the founder dataset, and no guessed addresses are included.

MX/SPF/DMARC results are domain-level evidence, not proof that an individual's mailbox exists. Founder addresses are hard-blocked from the Ethereal test endpoint. Public listing is not consent to unsolicited mail; this assignment build has no real founder-send route.

## Limitations

- The dataset is a finite, source-attributed 32-record sample, not a continuously refreshed hiring feed.
- Published emails have not been mailbox-deliverability verified.
- Ethereal is a preview sandbox, not production email OAuth.
- Scanned/image-only PDFs are not OCR processed; this prototype expects selectable text. Embedded hyperlink annotations can be extracted from text-based PDFs.
- Profile, saved-founder and outreach data remain in browser localStorage, not a shared multi-user database.
- Ranking uses explainable structured overlap and TF-IDF, not a trained reranker.

## Project structure

- `app/`: Next.js routes, API endpoints and global styles.
- `components/`: onboarding, workspace views, profile review and founder cards.
- `data/founders.csv`: canonical founder dataset.
- `lib/`: types, CSV loading, ranking, email composition, CV parser and email guard.
- `scripts/`: passive DNS verification.
- `tests/`: unit and regression tests.
