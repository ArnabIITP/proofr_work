"use client";

import {useRef,useState} from "react";
import {ArrowRight,FileText,ShieldCheck,Sparkles,Upload} from "lucide-react";
import BrandMark from "./BrandMark";

interface Props {
  onUpload:(file:File)=>Promise<void>;
  onManual:()=>void;
  onSample:()=>void;
}

export default function WelcomeView({onUpload,onManual,onSample}:Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy,setBusy] = useState(false);
  const [dragging,setDragging] = useState(false);
  const [error,setError] = useState("");

  async function selectFile(file?:File) {
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      await onUpload(file);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "We could not read this CV. Try another PDF or continue manually.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="welcome-page">
      <header className="welcome-top">
        <div className="brand"><BrandMark /><span>FounderSignal</span></div>
        <span className="welcome-top-note">A better first conversation starts with context.</span>
      </header>
      <main className="welcome-main">
        <section className="welcome-copy">
          <div className="eyebrow"><Sparkles size={13}/> FOUNDER DISCOVERY FOR YOUR NEXT CHAPTER</div>
          <h1>Find founders<br/><em>worth knowing.</em></h1>
          <p className="welcome-lede">Bring your experience. We’ll surface Indian startups where your background has something meaningful in common with the people building them.</p>
          <div className="welcome-points">
            <div><span>01</span><p><b>Start with your story</b><small>Upload a CV or build your profile in a few minutes.</small></p></div>
            <div><span>02</span><p><b>See the reason behind every match</b><small>Skills, experience and interests — not just a mystery score.</small></p></div>
            <div><span>03</span><p><b>Write with context</b><small>Review every draft. Nothing is sent to a founder.</small></p></div>
          </div>
        </section>
        <section className="welcome-upload-card">
          <div className="upload-card-kicker">YOUR PROFILE · STEP 01 / 03</div>
          <h2>Let’s start with your CV.</h2>
          <p>We’ll prefill the details we can identify. You’ll review and edit everything before seeing matches.</p>
          <input ref={inputRef} type="file" accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown" hidden onChange={(event)=>void selectFile(event.target.files?.[0])}/>
          <button
            type="button"
            className={"dropzone "+(dragging?"is-dragging":"")}
            onClick={()=>inputRef.current?.click()}
            onDragOver={(event)=>{event.preventDefault();setDragging(true);}}
            onDragLeave={()=>setDragging(false)}
            onDrop={(event)=>{event.preventDefault();setDragging(false);void selectFile(event.dataTransfer.files?.[0]);}}
            disabled={busy}
          >
            <span className="upload-icon"><Upload size={20}/></span>
            <b>{busy?"Reading your CV…":"Drop your CV here"}</b>
            <small>or <span>browse files</span></small>
            <small className="file-hint">PDF, TXT or Markdown, up to 8 MB</small>
          </button>
          {error&&<p className="error-text" role="alert">{error}</p>}
          <div className="welcome-separator"><span>OR</span></div>
          <button type="button" className="btn btn-wide" onClick={onManual}>Build my profile manually <ArrowRight size={15}/></button>
          <button type="button" className="sample-link" onClick={onSample}>Explore with an illustrative sample profile</button>
          <div className="privacy-note"><ShieldCheck size={15}/><span>Your CV is processed for extraction and is not retained as an uploaded file. Your reviewed profile is saved in this browser.</span></div>
          <div className="welcome-foot"><FileText size={13}/> No account or API key required for this assignment demo.</div>
        </section>
      </main>
      <footer className="welcome-footer"><span>FounderSignal · India startup network</span><span>Relevance before outreach.</span></footer>
    </div>
  );
}
