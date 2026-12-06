"use client";

import {ExternalLink} from "lucide-react";

interface Props {founderCount:number;ugcCount:number;ycCount:number;}

const METHODOLOGY_URL="https://docs.google.com/document/d/1UGOG8lhMCjZWailMWs3Gi1uPmjkMTGFmkU7gDJEqZKI/edit?usp=sharing";

export default function MethodologyView({founderCount,ugcCount,ycCount}:Props) {
  return (
    <>
      <div className="methodology-doc-link">
        <div>
          <span className="eyebrow">PROJECT DOCUMENTATION</span>
          <b>Want the full methodology?</b>
          <small>Open the nine-section research and engineering note.</small>
        </div>
        <a className="btn" href={METHODOLOGY_URL} target="_blank" rel="noreferrer">Open Google Doc <ExternalLink size={13}/></a>
      </div>

      <div className="heading">
        <div>
          <div className="eyebrow">HOW FOUNDER SIGNAL WORKS</div>
          <h1>Methodology and transparency.</h1>
          <p>What the data means, how matches are made and where the prototype draws its boundaries.</p>
        </div>
      </div>

      <section className="card method">
        <h2>1. Approach</h2>
        <p>FounderSignal helps a candidate discover founders whose public work may overlap with their background. The workflow is simple: create a profile, explore the ranked founder directory, inspect the reasons behind a match, prepare a message and keep track of follow-up. The product is designed around relevance and context, not bulk outreach.</p>
      </section>

      <section className="card method">
        <h2>2. Data sourcing</h2>
        <p>The directory contains <b>{founderCount} source-linked profiles</b>: <b>{ugcCount} records</b> from the UGC Bharat Innovates 2026 delegate document and <b>{ycCount} records</b> from official Y Combinator company pages. Each record keeps its source URL. Public details are transcribed from the source rather than inferred from a naming pattern.</p>
        <p>Founder roles, company descriptions and domains are included where the source supports them. Phone numbers were not imported. A financing stage is marked undisclosed when a reviewed primary source does not state a round. An accelerator batch is not treated as a financing stage.</p>
        <div className="source-links">
          <a href="https://www.ugc.gov.in/pdfnews/9774173_Bharat-Innovates-2026.pdf#page=143" target="_blank" rel="noreferrer">UGC delegate directory <ExternalLink size={11}/></a>
          <a href="https://www.ycombinator.com/companies/location/india" target="_blank" rel="noreferrer">YC India directory <ExternalLink size={11}/></a>
        </div>
      </section>

      <section className="card method">
        <h2>3. Email-finding method</h2>
        <p>An email address is included only when a reviewed public source explicitly publishes it. The interface labels these contacts as published and untested. This is not a mailbox verification. The SatSure address is reproduced as it appears in the UGC source, and founders@lab0.ai is labelled as a company contact inbox rather than a personal address.</p>
        <p>The passive DNS check looks up MX, SPF and DMARC records for company domains. It can describe a domain's mail configuration, but it cannot confirm that a named person's mailbox exists or accepts mail. Founder addresses from the directory are blocked by the Ethereal test endpoint.</p>
      </section>

      <section className="card method">
        <h2>4. Matching and personalisation</h2>
        <p>The score combines two explainable signals. Structured overlap contributes up to 60 points: skills (22), interests (12), experience and domain (10), education (6), sector (6), known stage (2) and location (2). Undisclosed stages receive no stage points.</p>
        <p>Text similarity contributes up to 40 points using TF-IDF cosine similarity. Candidate summaries, education, work history, projects, skills and interests are compared with a founder's public background, company description, focus and tags. Each profile shows the reasons contributing to its score. These are relevance signals, not predictions that a founder is hiring.</p>
        <p>Message drafts use public founder facts and details supplied in the candidate profile. They remain editable and require human review before use.</p>
      </section>

      <section className="card method">
        <h2>5. Tools and development process</h2>
        <p>I used ChatGPT only during planning to clarify the brief, organise the product scope and outline the development approach. I wrote all application source code, tests, parser logic, matching logic, API routes and configuration myself. ChatGPT was not used to generate, modify, review, debug or test the code. The deployed application runs its own TypeScript implementation and does not call an external AI service.</p>
        <p>The project uses open source libraries and built-in platform capabilities for the interface, CV text extraction, CSV handling, DNS checks and sandbox email previews.</p>
      </section>

      <section className="card method">
        <h2>6. Tech stack and architecture</h2>
        <p>The application uses Next.js App Router, React and TypeScript. A server component loads and validates the canonical founder CSV before passing typed records to the workspace. The interface is split into onboarding, profile review, overview, discovery, founder details, outreach and methodology views.</p>
        <p>The CV endpoint uses PDF.js to rebuild selectable PDF text into visual lines using text coordinates. It then extracts contact details, education, experience, projects, skills and domain interests. PDF hyperlink annotations are read to recover LinkedIn and GitHub links where available.</p>
        <p>Candidate profile data, saved founders and outreach drafts are stored in browser localStorage. Email testing uses Nodemailer and Ethereal. The sandbox produces a preview only. There is no route that sends a real email to a founder.</p>
      </section>

      <section className="card method">
        <h2>7. Costs</h2>
        <p>The current assignment demo uses no paid model or enrichment API and requires no secret keys. The founder sample is stored as a CSV file, and the CV parser runs inside the application. A larger production service would incur costs for persistent user storage, verified contact enrichment, monitoring and a compliant email provider. Those costs should be measured against actual usage before selecting paid services.</p>
      </section>

      <section className="card method">
        <h2>8. Limitations and trade-offs</h2>
        <ul>
          <li>The 32 records are a source-attributed sample, not a complete or continuously refreshed startup database.</li>
          <li>Published founder emails are not mailbox-verified. DNS results apply to domains, not individual addresses.</li>
          <li>The CV parser supports selectable text PDFs. Scanned image-only PDFs are not OCR processed, and extracted fields must be reviewed.</li>
          <li>Profile and outreach data remain in the current browser. They are not synced across accounts or devices.</li>
          <li>TF-IDF is an explainable lexical baseline. It is not a trained reranker or a measure of hiring likelihood.</li>
          <li>Ethereal is a sandbox preview. The prototype does not deliver messages to founders.</li>
        </ul>
      </section>

      <section className="card method">
        <h2>9. Beyond the product</h2>
        <ol>
          <li>Grow the founder dataset with more sources and field-level provenance, while keeping every record traceable.</li>
          <li>Add dated public signals such as product launches, new funding, research releases and openly advertised roles.</li>
          <li>Improve matching with candidate feedback and human-labelled examples before introducing more complex models.</li>
          <li>Move from browser storage to a privacy-controlled database with account access, export and deletion support when the product needs shared workspaces.</li>
          <li>Make outreach a permission-aware workflow with opt-in mail connections, suppression lists, unsubscribe handling and audit records.</li>
        </ol>
      </section>
    </>
  );
}
