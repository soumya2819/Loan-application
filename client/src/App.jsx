import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, Check, CheckCircle2, CircleHelp, Cloud,
  FileText, Home, BriefcaseBusiness, UserRound, ShieldCheck,
  UploadCloud, PenLine, ClipboardCheck, Landmark, RotateCcw
} from "lucide-react";

const STORAGE_KEY = "northstar-loan-application-v1";
const steps = [
  "Loan type", "Personal details", "Identity check", "Address",
  "Work & income", "Loan details", "Documents", "Signature", "Review"
];

const blank = {
  loanType: "Personal",
  fullName: "", email: "", phone: "", dob: "",
  pan: "", aadhaarLast4: "", identityVerified: false,
  address: "", city: "", state: "", pincode: "",
  employment: "Salaried", employer: "", monthlyIncome: "",
  businessName: "", businessVintage: "",
  loanAmount: "", tenure: "36", purpose: "",
  files: [], signature: "", consent: false
};

const money = n => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0
}).format(Number(n || 0));

function validate(step, data) {
  const errors = {};
  const required = (key, label) => {
    if (!String(data[key] ?? "").trim()) errors[key] = `${label} is required`;
  };
  if (step === 1) {
    required("fullName", "Full name");
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email = "Enter a valid email";
    if (!/^[6-9]\d{9}$/.test(data.phone)) errors.phone = "Enter a valid 10-digit Indian mobile number";
    required("dob", "Date of birth");
  }
  if (step === 2) {
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(data.pan.toUpperCase())) errors.pan = "Enter a valid PAN format (ABCDE1234F)";
    if (!/^\d{4}$/.test(data.aadhaarLast4)) errors.aadhaarLast4 = "Enter the last 4 Aadhaar digits";
  }
  if (step === 3) {
    ["address", "city", "state", "pincode"].forEach(k => required(k, k[0].toUpperCase() + k.slice(1)));
    if (data.pincode && !/^\d{6}$/.test(data.pincode)) errors.pincode = "PIN code must be 6 digits";
  }
  if (step === 4) {
    if (data.loanType === "Business") {
      required("businessName", "Business name");
      required("businessVintage", "Business vintage");
    } else {
      required("employment", "Employment type");
      required("monthlyIncome", "Monthly income");
      if (data.employment === "Salaried") required("employer", "Employer name");
    }
  }
  if (step === 5) {
    required("loanAmount", "Loan amount");
    required("purpose", "Loan purpose");
    if (Number(data.loanAmount) < 10000) errors.loanAmount = "Enter an amount of at least ₹10,000";
  }
  if (step === 7 && !data.signature) errors.signature = "Please add your signature";
  if (step === 8 && !data.consent) errors.consent = "Please accept the declaration to continue";
  return errors;
}

function Field({ label, error, hint, children }) {
  return <label className="field">
    <span>{label}</span>{children}
    {hint && <small className="hint">{hint}</small>}
    {error && <small className="error">{error}</small>}
  </label>;
}

function App() {
  const [data, setData] = useState(() => {
    try { return { ...blank, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") }; }
    catch { return blank; }
  });
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [savedAt, setSavedAt] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [toast, setToast] = useState("");
  const [addressOpen, setAddressOpen] = useState(false);
  const canvasRef = useRef(null);
  const drawing = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      setSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    }, 450);
    return () => clearTimeout(timer);
  }, [data]);

  const update = (key, value) => {
    setData(prev => ({ ...prev, [key]: value }));
    setErrors(prev => ({ ...prev, [key]: "" }));
  };

  const monthlyPayment = useMemo(() => {
    const principal = Number(data.loanAmount || 0);
    const months = Number(data.tenure || 36);
    const rate = 0.12 / 12;
    if (!principal || !months) return 0;
    return principal * rate * Math.pow(1 + rate, months) / (Math.pow(1 + rate, months) - 1);
  }, [data.loanAmount, data.tenure]);

  const eligible = useMemo(() => {
    const income = Number(data.monthlyIncome || 0);
    const amount = Number(data.loanAmount || 0);
    return data.loanType === "Business" ? amount <= 20 * Math.max(income, 0) :
      amount <= 20 * Math.max(income, 0);
  }, [data]);

  const goNext = () => {
    const found = validate(step, data);
    setErrors(found);
    if (Object.keys(found).length) {
      setToast("Please fix the highlighted fields.");
      return;
    }
    setStep(s => Math.min(s + 1, steps.length - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const goBack = () => { setErrors({}); setStep(s => Math.max(s - 1, 0)); };

  const verifyIdentity = () => {
    const panOk = /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(data.pan.toUpperCase());
    const aadhaarOk = /^\d{4}$/.test(data.aadhaarLast4);
    if (!panOk || !aadhaarOk) {
      setErrors({ pan: panOk ? "" : "Enter a valid PAN format", aadhaarLast4: aadhaarOk ? "" : "Enter last 4 digits" });
      return;
    }
    update("identityVerified", true);
    setToast("Demo verification successful. No government database was contacted.");
  };

  const handleFiles = async e => {
    const chosen = Array.from(e.target.files || []);
    const valid = chosen.filter(f => f.size <= 8 * 1024 * 1024);
    if (valid.length !== chosen.length) setToast("Files must be 8 MB or smaller.");
    const mapped = await Promise.all(valid.map(file => new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve({
        name: file.name, type: file.type, size: file.size,
        preview: file.type.startsWith("image/") ? reader.result : ""
      });
      reader.readAsDataURL(file);
    })));
    update("files", [...data.files, ...mapped].slice(0, 8));
    e.target.value = "";
  };

  const pointer = e => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext("2d");
    const x = (e.clientX - rect.left) * canvas.width / rect.width;
    const y = (e.clientY - rect.top) * canvas.height / rect.height;
    return { x, y, ctx };
  };
  const startDraw = e => {
    drawing.current = true;
    const { x, y, ctx } = pointer(e);
    ctx.beginPath(); ctx.moveTo(x, y);
    canvasRef.current.setPointerCapture(e.pointerId);
  };
  const draw = e => {
    if (!drawing.current) return;
    const { x, y, ctx } = pointer(e);
    ctx.lineWidth = 2.5; ctx.lineCap = "round"; ctx.strokeStyle = "#17233f";
    ctx.lineTo(x, y); ctx.stroke();
  };
  const endDraw = () => {
    if (!drawing.current) return;
    drawing.current = false;
    update("signature", canvasRef.current.toDataURL("image/png"));
  };
  const clearSignature = () => {
    const c = canvasRef.current;
    c.getContext("2d").clearRect(0, 0, c.width, c.height);
    update("signature", "");
  };

  const submit = async () => {
    const found = validate(8, data);
    setErrors(found);
    if (Object.keys(found).length) return;
    const application = { ...data, applicationId: `NS-${Date.now()}`, submittedAt: new Date().toISOString(), status: "Received" };
    try {
      const response = await fetch("http://localhost:4000/api/applications", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(application)
      });
      if (!response.ok) throw new Error("API unavailable");
    } catch {
      // Local demo fallback: keep the application in this browser.
      localStorage.setItem("northstar-last-submission", JSON.stringify(application));
    }
    setSubmitted(true);
    localStorage.removeItem(STORAGE_KEY);
  };

  const restart = () => {
    setData(blank); setStep(0); setSubmitted(false); setErrors({});
    localStorage.removeItem(STORAGE_KEY);
  };

  const loanFields = data.loanType === "Home"
    ? ["Property value and location are collected in the loan details stage."]
    : data.loanType === "Business"
    ? ["Business name, vintage, turnover and purpose are relevant."]
    : ["Personal income, employment and loan purpose are relevant."];

  if (submitted) return <main className="success-screen">
    <div className="success-card">
      <div className="success-icon"><CheckCircle2 size={42}/></div>
      <p className="eyebrow">APPLICATION RECEIVED</p>
      <h1>Thank you, {data.fullName || "Applicant"}.</h1>
      <p>Your demo loan application has been recorded in this browser. This is not a bank approval or a real credit decision.</p>
      <div className="summary-mini"><span>Loan type</span><b>{data.loanType} loan</b><span>Requested amount</span><b>{money(data.loanAmount)}</b></div>
      <button className="primary full" onClick={restart}>Start another application <ArrowRight size={17}/></button>
    </div>
  </main>;

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#" onClick={e => e.preventDefault()}>
        <span className="brand-mark"><Landmark size={20}/></span>
        <span>NORTHSTAR<span className="brand-light"> LENDING</span></span>
      </a>
      <div className="top-actions"><span className="secure"><ShieldCheck size={15}/> Secure application demo</span><span className="avatar">SK</span></div>
    </header>

    <main className="layout">
      <aside className="sidebar">
        <div className="side-intro"><p className="eyebrow">LOAN APPLICATION</p><h2>A clearer path to your next step.</h2><p>Complete the details below to create an illustrative application.</p></div>
        <div className="progress-label"><span>YOUR PROGRESS</span><b>{Math.round((step / (steps.length - 1)) * 100)}%</b></div>
        <div className="progress-track"><div style={{ width: `${(step / (steps.length - 1)) * 100}%` }}/></div>
        <nav className="step-nav">
          {steps.map((name, i) => <button key={name} className={`step-link ${step === i ? "active" : ""} ${step > i ? "done" : ""}`} onClick={() => {
            if (i < step) setStep(i);
          }} disabled={i > step}>
            <span className="step-number">{step > i ? <Check size={14}/> : i + 1}</span><span>{name}</span>
          </button>)}
        </nav>
        <div className="save-note"><Cloud size={16}/><span><b>Auto-save is on</b><small>{savedAt ? `Saved at ${savedAt}` : "Your progress saves as you go"}</small></span></div>
        <div className="help-note"><CircleHelp size={17}/><span>Need help? Use fictional data only in this demonstration.</span></div>
      </aside>

      <section className="content">
        <div className="content-top"><span>APPLICATION / STEP {step + 1} OF {steps.length}</span><span className="draft-pill">● Draft saved locally</span></div>
        <div className="form-card">
          {step === 0 && <>
            <div className="icon-tile"><Landmark size={22}/></div>
            <p className="eyebrow">LET'S GET STARTED</p><h1>What type of loan are you looking for?</h1>
            <p className="lead">Choose the option that best matches your plans. We'll tailor the questions to your application.</p>
            <div className="loan-options">
              {[
                { type: "Personal", desc: "For life's planned and unplanned moments.", icon: UserRound },
                { type: "Home", desc: "For buying, building or improving a home.", icon: Home },
                { type: "Business", desc: "For working capital or business growth.", icon: BriefcaseBusiness }
              ].map(({type, desc, icon: Icon}) => <button key={type} className={`loan-option ${data.loanType === type ? "selected" : ""}`} onClick={() => update("loanType", type)}>
                <span className="loan-icon"><Icon size={22}/></span><span><b>{type} loan</b><small>{desc}</small></span><span className="radio-dot">{data.loanType === type && <Check size={13}/>}</span>
              </button>)}
            </div>
            <div className="info-banner"><ShieldCheck size={18}/><span>Your information stays in this browser demo unless you connect a backend. Do not enter real identity numbers.</span></div>
          </>}

          {step === 1 && <>
            <p className="eyebrow">ABOUT YOU</p><h1>Let's start with the basics.</h1><p className="lead">Enter the applicant's contact and personal details.</p>
            <div className="form-grid">
              <Field label="Full legal name" error={errors.fullName}><input value={data.fullName} onChange={e => update("fullName", e.target.value)} placeholder="e.g. Aanya Sharma"/></Field>
              <Field label="Email address" error={errors.email}><input type="email" value={data.email} onChange={e => update("email", e.target.value)} placeholder="you@example.com"/></Field>
              <Field label="Mobile number" error={errors.phone}><input inputMode="numeric" maxLength="10" value={data.phone} onChange={e => update("phone", e.target.value.replace(/\D/g,""))} placeholder="10-digit mobile number"/></Field>
              <Field label="Date of birth" error={errors.dob}><input type="date" value={data.dob} onChange={e => update("dob", e.target.value)}/></Field>
            </div>
          </>}

          {step === 2 && <>
            <p className="eyebrow">IDENTITY CHECK</p><h1>Verify your identity details.</h1><p className="lead">This step simulates a verification response for demonstration only. It does not connect to PAN or Aadhaar services.</p>
            <div className="form-grid">
              <Field label="PAN number" error={errors.pan} hint="Demo format: ABCDE1234F"><input value={data.pan} maxLength="10" onChange={e => update("pan", e.target.value.toUpperCase())} placeholder="ABCDE1234F"/></Field>
              <Field label="Aadhaar — last 4 digits" error={errors.aadhaarLast4} hint="Never enter a full Aadhaar number in this demo."><input inputMode="numeric" maxLength="4" value={data.aadhaarLast4} onChange={e => update("aadhaarLast4", e.target.value.replace(/\D/g,""))} placeholder="0000"/></Field>
            </div>
            <button className="secondary verify-btn" onClick={verifyIdentity}><ShieldCheck size={17}/> Run demo verification</button>
            {data.identityVerified && <div className="success-banner"><CheckCircle2 size={18}/> Demo identity check passed.</div>}
          </>}

          {step === 3 && <>
            <p className="eyebrow">WHERE YOU LIVE</p><h1>What's your current address?</h1><p className="lead">Start typing to see sample address suggestions, or enter the address manually.</p>
            <div className="form-grid one">
              <Field label="Street address" error={errors.address}>
                <input value={data.address} onFocus={() => setAddressOpen(true)} onChange={e => {update("address", e.target.value); setAddressOpen(true);}} placeholder="House / flat, street, locality"/>
                {addressOpen && data.address.length > 2 && <div className="suggestions">{[`${data.address}, Hyderabad`, `${data.address}, Bengaluru`, `${data.address}, Chennai`].map(v => <button key={v} onClick={() => {update("address", v); setAddressOpen(false);}}>{v}</button>)}</div>}
              </Field>
            </div>
            <div className="form-grid three">
              <Field label="City" error={errors.city}><input value={data.city} onChange={e => update("city", e.target.value)} placeholder="City"/></Field>
              <Field label="State" error={errors.state}><input value={data.state} onChange={e => update("state", e.target.value)} placeholder="State"/></Field>
              <Field label="PIN code" error={errors.pincode}><input maxLength="6" inputMode="numeric" value={data.pincode} onChange={e => update("pincode", e.target.value.replace(/\D/g,""))} placeholder="6 digits"/></Field>
            </div>
          </>}

          {step === 4 && <>
            <p className="eyebrow">INCOME & EMPLOYMENT</p><h1>{data.loanType === "Business" ? "Tell us about your business." : "A little about your work."}</h1><p className="lead">This helps create an illustrative affordability estimate.</p>
            {data.loanType === "Business" ? <div className="form-grid">
              <Field label="Business / trading name" error={errors.businessName}><input value={data.businessName} onChange={e => update("businessName", e.target.value)} placeholder="Registered business name"/></Field>
              <Field label="Years in operation" error={errors.businessVintage}><select value={data.businessVintage} onChange={e => update("businessVintage", e.target.value)}><option value="">Select</option><option>Less than 1 year</option><option>1–3 years</option><option>3–5 years</option><option>5+ years</option></select></Field>
              <Field label="Average monthly income / turnover (₹)" error={errors.monthlyIncome}><input type="number" min="0" value={data.monthlyIncome} onChange={e => update("monthlyIncome", e.target.value)} placeholder="e.g. 150000"/></Field>
            </div> : <div className="form-grid">
              <Field label="Employment type" error={errors.employment}><select value={data.employment} onChange={e => update("employment", e.target.value)}><option>Salaried</option><option>Self-employed</option><option>Freelancer</option></select></Field>
              {data.employment === "Salaried" && <Field label="Employer name" error={errors.employer}><input value={data.employer} onChange={e => update("employer", e.target.value)} placeholder="Company name"/></Field>}
              <Field label="Monthly take-home income (₹)" error={errors.monthlyIncome}><input type="number" min="0" value={data.monthlyIncome} onChange={e => update("monthlyIncome", e.target.value)} placeholder="e.g. 50000"/></Field>
            </div>}
            <div className="info-banner"><ClipboardCheck size={18}/><span>{loanFields[0]}</span></div>
          </>}

          {step === 5 && <>
            <p className="eyebrow">LOAN REQUIREMENTS</p><h1>What amount would help you move forward?</h1><p className="lead">Choose the amount and repayment period that work for you.</p>
            <div className="form-grid">
              <Field label="Requested loan amount (₹)" error={errors.loanAmount}><input type="number" min="10000" value={data.loanAmount} onChange={e => update("loanAmount", e.target.value)} placeholder="e.g. 500000"/></Field>
              <Field label="Repayment period"><select value={data.tenure} onChange={e => update("tenure", e.target.value)}><option value="12">12 months</option><option value="24">24 months</option><option value="36">36 months</option><option value="60">60 months</option><option value="120">120 months</option><option value="240">240 months</option></select></Field>
              <Field label="Loan purpose" error={errors.purpose}><select value={data.purpose} onChange={e => update("purpose", e.target.value)}><option value="">Choose purpose</option><option>Medical expenses</option><option>Education</option><option>Travel</option><option>Home purchase</option><option>Home renovation</option><option>Working capital</option><option>Equipment purchase</option><option>Other</option></select></Field>
            </div>
            <div className="estimate-card"><span>Illustrative monthly payment</span><strong>{money(monthlyPayment)}</strong><small>Estimate assumes a fixed 12% annual interest rate. Actual lender terms may differ.</small></div>
          </>}

          {step === 6 && <>
            <p className="eyebrow">SUPPORTING INFORMATION</p><h1>Upload your supporting documents.</h1><p className="lead">Add sample documents to demonstrate the upload and preview flow. Use dummy files only.</p>
            <label className="upload-zone"><UploadCloud size={28}/><b>Choose files to upload</b><span>PNG, JPG or PDF · up to 8 MB each · maximum 8 files</span><input type="file" multiple accept="image/*,.pdf" onChange={handleFiles}/></label>
            {data.files.length > 0 && <div className="file-list">{data.files.map((f,i) => <div className="file-row" key={`${f.name}-${i}`}>{f.preview ? <img src={f.preview} alt="Document preview"/> : <FileText size={22}/>}<span><b>{f.name}</b><small>{(f.size/1024).toFixed(0)} KB</small></span><button onClick={() => update("files", data.files.filter((_,j)=>j!==i))}>Remove</button></div>)}</div>}
            <div className="info-banner"><ShieldCheck size={18}/><span>For this prototype, selected image previews are kept in browser storage. Production document uploads require secure server storage, access controls and encryption.</span></div>
          </>}

          {step === 7 && <>
            <p className="eyebrow">E-SIGNATURE</p><h1>Add your signature.</h1><p className="lead">Use your mouse or touchscreen to sign in the box below.</p>
            <div className="signature-wrap"><canvas ref={canvasRef} width="720" height="190" onPointerDown={startDraw} onPointerMove={draw} onPointerUp={endDraw} onPointerLeave={endDraw}/><span>Sign above</span></div>
            {errors.signature && <small className="error">{errors.signature}</small>}
            <button className="text-button" onClick={clearSignature}><RotateCcw size={15}/> Clear signature</button>
            <div className="info-banner"><PenLine size={18}/><span>This is a demonstration signature capture, not a legally validated electronic signature.</span></div>
          </>}

          {step === 8 && <>
            <p className="eyebrow">FINAL REVIEW</p><h1>Review your application.</h1><p className="lead">Check the information below before submitting this demonstration application.</p>
            <div className="review-list">
              <div><span>Loan type</span><b>{data.loanType} loan</b></div>
              <div><span>Applicant</span><b>{data.fullName || "—"}</b></div>
              <div><span>Contact</span><b>{data.email || "—"} · {data.phone || "—"}</b></div>
              <div><span>Address</span><b>{[data.address,data.city,data.state,data.pincode].filter(Boolean).join(", ") || "—"}</b></div>
              <div><span>Income / turnover</span><b>{money(data.monthlyIncome)} per month</b></div>
              <div><span>Requested amount</span><b>{money(data.loanAmount)}</b></div>
              <div><span>Estimated monthly payment</span><b>{money(monthlyPayment)}</b></div>
              <div><span>Documents</span><b>{data.files.length} uploaded</b></div>
              <div><span>Identity demo</span><b>{data.identityVerified ? "Verified (simulation)" : "Not verified"}</b></div>
            </div>
            <div className={`eligibility ${eligible ? "positive" : "caution"}`}><ShieldCheck size={20}/><span><b>{eligible ? "Illustrative affordability check passed" : "Affordability check needs review"}</b><small>This simple demo compares the requested amount with monthly income. It is not a lender decision, credit check or pre-approval.</small></span></div>
            <label className="consent"><input type="checkbox" checked={data.consent} onChange={e => update("consent", e.target.checked)}/><span>I confirm that the information in this demonstration application is fictional and I agree to submit it for project evaluation.</span></label>
            {errors.consent && <small className="error">{errors.consent}</small>}
          </>}

          <div className="form-footer">
            <button className="back-btn" onClick={goBack} disabled={step === 0}><ArrowLeft size={17}/> Back</button>
            <span className="step-caption">Step {step + 1} of {steps.length}</span>
            {step < steps.length - 1
              ? <button className="primary" onClick={goNext}>Continue <ArrowRight size={17}/></button>
              : <button className="primary" onClick={submit}>Submit application <Check size={17}/></button>}
          </div>
        </div>
        <footer className="page-footer"><span>© 2026 Northstar Lending · Demonstration interface</span><span>Privacy · Terms · Help</span></footer>
      </section>
    </main>
    {toast && <div className="toast" role="status" onClick={() => setToast("")}>{toast}<button aria-label="Dismiss">×</button></div>}
  </div>;
}

export default App;
