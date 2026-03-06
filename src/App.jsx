import { useState, useRef } from "react";

// ═══════════════════════════════════════════
// DESIGN SYSTEM
// ═══════════════════════════════════════════

const C = {
  bg: "#000000", surface: "#0d0d0d", surface2: "#161616", surface3: "#1c1c1e",
  card: "#1c1c1e", border: "rgba(255,255,255,0.08)", borderLight: "rgba(255,255,255,0.12)",
  text: "#f5f5f7", textSecondary: "#86868b", textTertiary: "#48484a",
  accent: "#0a84ff", green: "#30d158", red: "#ff453a", orange: "#ff9f0a",
  purple: "#bf5af2", teal: "#64d2ff", yellow: "#ffd60a", pink: "#ff375f",
};

const globalCSS = `
  * { margin:0; padding:0; box-sizing:border-box; }
  body { background:${C.bg}; font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue',sans-serif; -webkit-font-smoothing:antialiased; }
  ::selection { background:${C.accent}40; }
  ::-webkit-scrollbar { width:6px; }
  ::-webkit-scrollbar-track { background:transparent; }
  ::-webkit-scrollbar-thumb { background:${C.textTertiary}; border-radius:3px; }
  @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
  @keyframes spin { to{transform:rotate(360deg)} }
  .fade-in { animation:fadeIn 0.4s ease-out forwards; }
`;

// ═══════════════════════════════════════════
// SYSTEM PROMPT
// ═══════════════════════════════════════════

const SYSTEM_PROMPT = `You are an elite eCommerce growth strategist and creative director. $50M+ in managed ad spend. Deep expertise in Breakthrough Advertising (Schwartz), direct response creative, offer architecture, and competitive positioning.

You will receive:
1. WEBSITE TEXT — extracted content from a brand's website
2. META AD SCREENSHOTS — images of their current active Meta ads from the Ad Library
3. OPTIONAL CONTEXT — notes from the user about this brand or the competitive landscape

Your job: Produce a comprehensive Brand Intelligence Audit that gives a creative agency everything they need to build campaigns that outperform this brand — or improve this brand's own performance.

Respond ONLY in valid JSON:
{
  "brand_name": "detected name",
  "website_url": "url",
  "industry": "detected industry/niche",

  "positioning": {
    "summary": "2-3 sentence brand positioning summary",
    "value_proposition": "their core promise to customers",
    "target_audience": "who they're selling to based on site + ads",
    "brand_voice": "tone, style, personality of their messaging",
    "sophistication_stage": "1-5 with explanation",
    "awareness_level_targeted": "what awareness level their messaging targets"
  },

  "offer_teardown": {
    "primary_offer": "main offer (pricing, bundles, guarantees)",
    "offer_strengths": ["what's compelling about the offer"],
    "offer_weaknesses": ["gaps, missing elements, easy improvements"],
    "pricing_strategy": "how they frame/anchor price",
    "risk_reversal": "guarantee/return policy analysis",
    "urgency_scarcity": "what urgency/scarcity mechanisms they use (or don't)"
  },

  "website_analysis": {
    "headline_effectiveness": "grade and analysis of their main headline",
    "hero_section": "what works and what doesn't above the fold",
    "social_proof": "what proof elements they use and what's missing",
    "conversion_path": "how clear is the path from landing to purchase",
    "objection_handling": "do they address objections on the page",
    "mobile_considerations": "any mobile UX concerns visible in the copy",
    "key_claims": ["list of their main product/benefit claims"],
    "missing_elements": ["what their site should have but doesn't"]
  },

  "ad_creative_analysis": {
    "total_ads_reviewed": 0,
    "ad_formats_used": ["static", "video", "carousel"],
    "hook_patterns": ["patterns in their ad hooks — what angles they lead with"],
    "primary_angles": ["the main creative angles/themes across their ads"],
    "awareness_levels_targeted": ["which awareness levels their ads target"],
    "emotional_triggers": ["emotions their ads try to evoke"],
    "cta_patterns": ["what CTAs they use"],
    "creative_strengths": ["what's working in their ads"],
    "creative_weaknesses": ["what's weak, generic, or missing"],
    "ad_to_page_congruence": "do their ads match their landing page messaging?"
  },

  "competitive_gaps": [
    {
      "gap": "specific gap or weakness identified",
      "opportunity": "how to exploit this gap",
      "priority": "high/medium/low"
    }
  ],

  "angle_opportunities": [
    {
      "angle": "specific creative angle to test",
      "why": "why this would work based on the analysis",
      "hook_example": "example hook line for this angle",
      "awareness_level": "what awareness level this targets",
      "format": "recommended format (UGC, brand, skit, etc)"
    }
  ],

  "sales_improvement_plan": {
    "quick_wins": ["changes that could improve conversion within a week"],
    "medium_term": ["improvements requiring 2-4 weeks of work"],
    "strategic_shifts": ["bigger strategic changes for sustained growth"],
    "offer_improvements": ["specific offer changes to test"],
    "creative_priorities": ["what creative to build first and why"]
  },

  "executive_summary": "3-4 sentence summary a founder could read in 30 seconds and understand the key insight"
}

Be specific and actionable. Reference actual text from the website and specific elements from the ad screenshots. Don't give generic advice — every recommendation should tie back to something concrete you observed. Think like someone who needs to build winning ads against (or for) this brand starting tomorrow.`;

// ═══════════════════════════════════════════
// IMAGE UTILS
// ═══════════════════════════════════════════

function compressImage(file, maxSize = 1000) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let w = img.width, h = img.height;
        if (w > maxSize || h > maxSize) {
          const r = Math.min(maxSize / w, maxSize / h);
          w = Math.round(w * r); h = Math.round(h * r);
        }
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve({
          base64: canvas.toDataURL("image/jpeg", 0.7).split(",")[1],
          mimeType: "image/jpeg",
          preview: canvas.toDataURL("image/jpeg", 0.3),
          name: file.name,
        });
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// ═══════════════════════════════════════════
// UI COMPONENTS
// ═══════════════════════════════════════════

function Button({ children, onClick, variant = "secondary", size = "md", disabled, fullWidth }) {
  const variants = {
    primary: { background: C.accent, color: "#fff", border: "none" },
    secondary: { background: C.surface3, color: C.text, border: `1px solid ${C.border}` },
    ghost: { background: "transparent", color: C.textSecondary, border: "none" },
    danger: { background: C.red + "18", color: C.red, border: `1px solid ${C.red}30` },
  };
  const sizes = {
    sm: { padding: "6px 14px", fontSize: 12 },
    md: { padding: "10px 20px", fontSize: 14 },
    lg: { padding: "14px 28px", fontSize: 15 },
  };
  const v = variants[variant]; const s = sizes[size];
  return (
    <button onClick={onClick} disabled={disabled} style={{
      ...s, fontFamily: "inherit", fontWeight: 500, borderRadius: 10,
      cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.35 : 1,
      transition: "all 0.2s ease", width: fullWidth ? "100%" : "auto",
      display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8,
      background: v.background, color: v.color, border: v.border || "none",
      letterSpacing: "-0.01em",
    }}>{children}</button>
  );
}

function Input({ label, value, onChange, placeholder, type = "text", textarea, rows = 3, hint }) {
  const shared = {
    width: "100%", fontFamily: "inherit", fontSize: 14, color: C.text,
    background: C.surface2, border: `1px solid ${C.border}`, borderRadius: 10,
    padding: "12px 16px", outline: "none", transition: "border-color 0.2s ease",
  };
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <label style={{ display: "block", fontSize: 12, fontWeight: 500, color: C.textSecondary, marginBottom: hint ? 2 : 6 }}>{label}</label>}
      {hint && <div style={{ fontSize: 11, color: C.textTertiary, marginBottom: 6, lineHeight: 1.4 }}>{hint}</div>}
      {textarea
        ? <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows} style={{ ...shared, resize: "vertical", lineHeight: 1.6 }} onFocus={e => e.target.style.borderColor = C.accent} onBlur={e => e.target.style.borderColor = C.border} />
        : <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={shared} onFocus={e => e.target.style.borderColor = C.accent} onBlur={e => e.target.style.borderColor = C.border} />}
    </div>
  );
}

function Spinner() {
  return <div style={{ width: 20, height: 20, border: `2px solid ${C.accent}`, borderTopColor: "transparent", borderRadius: 10, animation: "spin 0.8s linear infinite", display: "inline-block" }} />;
}

function Section({ title, children, color }) {
  return (
    <div style={{ background: C.card, borderRadius: 16, padding: 20, border: `1px solid ${C.border}`, marginBottom: 12 }}>
      <div style={{ fontSize: 14, fontWeight: 600, color: color || C.text, marginBottom: 14, letterSpacing: "-0.02em" }}>{title}</div>
      {children}
    </div>
  );
}

function InfoRow({ label, value }) {
  if (!value) return null;
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: C.textTertiary, marginBottom: 3, letterSpacing: "0.02em" }}>{label}</div>
      <div style={{ fontSize: 13, color: C.textSecondary, lineHeight: 1.6 }}>{value}</div>
    </div>
  );
}

function ListBlock({ label, items, color }) {
  if (!items?.length) return null;
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: C.textTertiary, marginBottom: 6, letterSpacing: "0.02em" }}>{label}</div>
      {items.map((item, i) => (
        <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 4 }}>
          <span style={{ color: color || C.accent, fontSize: 12, fontWeight: 600, marginTop: 2, flexShrink: 0 }}>-</span>
          <span style={{ fontSize: 13, color: C.textSecondary, lineHeight: 1.5 }}>{item}</span>
        </div>
      ))}
    </div>
  );
}

function Pill({ children, color }) {
  return (
    <span style={{ fontSize: 11, fontWeight: 600, color: color || C.accent, background: (color || C.accent) + "15", padding: "3px 10px", borderRadius: 12, whiteSpace: "nowrap" }}>{children}</span>
  );
}

// ═══════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════

export default function App() {
  const [step, setStep] = useState("input");
  const [url, setUrl] = useState("");
  const [adScreenshots, setAdScreenshots] = useState([]);
  const [context, setContext] = useState("");
  const [siteData, setSiteData] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("");
  const fileRef = useRef(null);
  const resultRef = useRef(null);

  const handleAdUpload = async (files) => {
    const processed = [];
    for (const file of files) {
      if (!file.type.startsWith("image/")) continue;
      processed.push(await compressImage(file));
    }
    setAdScreenshots(prev => [...prev, ...processed]);
  };

  const removeAd = (index) => {
    setAdScreenshots(prev => { const n = [...prev]; n.splice(index, 1); return n; });
  };

  const canAnalyze = url.trim().length > 3 || adScreenshots.length > 0;

  const runAudit = async () => {
    setLoading(true); setError(null);

    let fetchedSite = null;

    // Step 1: Fetch website
    if (url.trim()) {
      setLoadingMsg("Fetching website...");
      try {
        const res = await fetch("/api/fetch-site", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: url.trim() }),
        });
        const data = await res.json();
        if (data.error) throw new Error(data.error);
        fetchedSite = data;
        setSiteData(data);
      } catch (e) {
        // Non-fatal — continue with ads only
        console.warn("Site fetch failed:", e.message);
        setSiteData({ error: e.message });
      }
    }

    // Step 2: Build Claude message
    setLoadingMsg("Analyzing brand (30-60 seconds)...");
    try {
      const content = [];

      // Add site text
      if (fetchedSite?.text) {
        content.push({ type: "text", text: `[WEBSITE CONTENT from ${fetchedSite.url}]\nTitle: ${fetchedSite.meta?.title || "N/A"}\nMeta Description: ${fetchedSite.meta?.description || "N/A"}\n\n${fetchedSite.text}` });
      } else if (fetchedSite?.error) {
        content.push({ type: "text", text: `[WEBSITE FETCH FAILED: ${fetchedSite.error}. Analyze based on ad screenshots only.]` });
      }

      // Add ad screenshots
      for (let i = 0; i < adScreenshots.length; i++) {
        content.push({ type: "image", source: { type: "base64", media_type: adScreenshots[i].mimeType, data: adScreenshots[i].base64 } });
        content.push({ type: "text", text: `[META AD SCREENSHOT ${i + 1} of ${adScreenshots.length}]` });
      }

      // Add context
      let prompt = "Analyze this brand and produce a complete Brand Intelligence Audit.";
      if (url.trim()) prompt += `\nWebsite: ${url.trim()}`;
      prompt += `\nMeta Ad Screenshots Provided: ${adScreenshots.length}`;
      if (context.trim()) prompt += `\n\nADDITIONAL CONTEXT FROM ANALYST:\n${context.trim()}`;
      content.push({ type: "text", text: prompt });

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 6000,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content }],
        }),
      });
      const ct = res.headers.get("content-type") || "";
      if (!ct.includes("application/json")) {
        const t = await res.text();
        throw new Error("Server error (" + res.status + "): " + t.substring(0, 200));
      }
      const data = await res.json();
      if (data.error) throw new Error(typeof data.error === "string" ? data.error : data.error.message || JSON.stringify(data.error));
      const text = (data.content?.[0]?.text || "").replace(/```json|```/g, "").trim();
      if (!text) throw new Error("Empty response.");
      setResult(JSON.parse(text));
      setStep("results");
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    } catch (e) { setError(e.message); }

    setLoading(false); setLoadingMsg("");
  };

  const reset = () => {
    setStep("input"); setUrl(""); setAdScreenshots([]); setContext("");
    setSiteData(null); setResult(null); setError(null);
  };

  const r = result;

  return (
    <div style={{ background: C.bg, minHeight: "100vh", color: C.text }}>
      <style>{globalCSS}</style>

      <nav style={{
        position: "sticky", top: 0, zIndex: 100,
        background: "rgba(0,0,0,0.72)", backdropFilter: "blur(20px) saturate(180%)",
        borderBottom: `1px solid ${C.border}`, padding: "0 28px",
      }}>
        <div style={{ maxWidth: 960, margin: "0 auto", height: 52, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 15, fontWeight: 600, letterSpacing: "-0.02em" }}>Brand Auditor</span>
            <span style={{ fontSize: 12, color: C.textTertiary }}>D-DOUBLEU MEDIA</span>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {step === "results" && <Button variant="secondary" size="sm" onClick={() => setStep("input")}>New Audit</Button>}
            {(url || adScreenshots.length > 0 || result) && <Button variant="ghost" size="sm" onClick={reset}>Reset</Button>}
          </div>
        </div>
      </nav>

      {error && (
        <div style={{ background: C.red + "10", borderBottom: `1px solid ${C.red}25`, padding: "12px 28px" }}>
          <div style={{ maxWidth: 960, margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 13, color: C.red }}>{error}</span>
            <Button variant="ghost" size="sm" onClick={() => setError(null)}>Dismiss</Button>
          </div>
        </div>
      )}

      <div style={{ maxWidth: 960, margin: "0 auto", padding: "40px 28px" }}>

        {/* ═══ INPUT ═══ */}
        {step === "input" && (
          <div className="fade-in">
            <h1 style={{ fontSize: 36, fontWeight: 700, letterSpacing: "-0.03em", marginBottom: 4 }}>Brand Intelligence Audit</h1>
            <p style={{ fontSize: 15, color: C.textSecondary, marginBottom: 32, lineHeight: 1.5 }}>
              Enter a website URL and upload Meta Ad Library screenshots. Claude analyzes both and outputs a full competitive audit with actionable opportunities.
            </p>

            {/* URL */}
            <Section title="Website URL">
              <Input value={url} onChange={setUrl} placeholder="https://brandname.com"
                hint="The brand's main website or landing page. We'll extract all copy, claims, offer, and positioning." />
            </Section>

            {/* Ad Screenshots */}
            <Section title="Meta Ad Library Screenshots">
              <p style={{ fontSize: 13, color: C.textTertiary, marginBottom: 12, lineHeight: 1.5 }}>
                Go to <a href="https://www.facebook.com/ads/library" target="_blank" rel="noopener noreferrer" style={{ color: C.accent, textDecoration: "none" }}>facebook.com/ads/library</a>, search the brand, screenshot their active ads, and upload here. More screenshots = better analysis.
              </p>

              {adScreenshots.length > 0 && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
                  {adScreenshots.map((ad, i) => (
                    <div key={i} style={{ position: "relative", width: 80, height: 80, borderRadius: 10, overflow: "hidden", border: `1px solid ${C.border}` }}>
                      <img src={ad.preview || ("data:image/jpeg;base64," + ad.base64)} alt="" style={{ width: 80, height: 80, objectFit: "cover", display: "block" }} />
                      <button onClick={() => removeAd(i)} style={{
                        position: "absolute", top: -1, right: -1, width: 20, height: 20, borderRadius: 10,
                        background: C.red, color: "#fff", border: `2px solid ${C.card}`, fontSize: 11,
                        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700,
                      }}>×</button>
                      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "rgba(0,0,0,0.7)", fontSize: 9, color: C.textSecondary, padding: "2px 4px", textAlign: "center" }}>Ad {i + 1}</div>
                    </div>
                  ))}
                </div>
              )}

              <input ref={fileRef} type="file" accept="image/*" multiple style={{ display: "none" }}
                onChange={e => handleAdUpload(Array.from(e.target.files))} />
              <Button variant="secondary" onClick={() => fileRef.current?.click()}>
                {adScreenshots.length > 0 ? `Add More (${adScreenshots.length} uploaded)` : "Upload Ad Screenshots"}
              </Button>
            </Section>

            {/* Context */}
            <Section title="Additional Context (optional)">
              <Input value={context} onChange={setContext} textarea rows={3}
                placeholder="Anything you already know: their top competitors, market position, what angles you think they're missing, your client's perspective on this brand..."
                hint="Your analyst notes help Claude produce more specific recommendations." />
            </Section>

            {/* CTA */}
            <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
              <Button variant="primary" size="lg" onClick={runAudit} disabled={!canAnalyze || loading}>
                {loading ? "Analyzing..." : "Run Audit"}
              </Button>
            </div>
            {!canAnalyze && <p style={{ fontSize: 13, color: C.textTertiary, marginTop: 8 }}>Enter a URL or upload at least one ad screenshot.</p>}

            {loading && (
              <div style={{ marginTop: 24, display: "flex", alignItems: "center", gap: 12 }}>
                <Spinner />
                <span style={{ fontSize: 14, color: C.textSecondary }}>{loadingMsg}</span>
              </div>
            )}
          </div>
        )}

        {/* ═══ RESULTS ═══ */}
        {step === "results" && r && (
          <div ref={resultRef} className="fade-in">

            {/* Header */}
            <div style={{ marginBottom: 28 }}>
              <h1 style={{ fontSize: 32, fontWeight: 700, letterSpacing: "-0.03em", marginBottom: 4 }}>{r.brand_name || "Brand Audit"}</h1>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                {r.website_url && <Pill color={C.textSecondary}>{r.website_url}</Pill>}
                {r.industry && <Pill color={C.purple}>{r.industry}</Pill>}
              </div>
            </div>

            {/* Executive Summary */}
            {r.executive_summary && (
              <div style={{
                background: C.accent + "08", borderRadius: 16, padding: 20,
                border: `1px solid ${C.accent}20`, marginBottom: 20,
              }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: C.accent, marginBottom: 8 }}>Executive Summary</div>
                <div style={{ fontSize: 15, color: C.text, lineHeight: 1.6 }}>{r.executive_summary}</div>
              </div>
            )}

            {/* Positioning */}
            {r.positioning && (
              <Section title="Brand Positioning">
                <InfoRow label="POSITIONING" value={r.positioning.summary} />
                <InfoRow label="VALUE PROPOSITION" value={r.positioning.value_proposition} />
                <InfoRow label="TARGET AUDIENCE" value={r.positioning.target_audience} />
                <InfoRow label="BRAND VOICE" value={r.positioning.brand_voice} />
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                  {r.positioning.sophistication_stage && <Pill color={C.orange}>Sophistication: {r.positioning.sophistication_stage}</Pill>}
                  {r.positioning.awareness_level_targeted && <Pill color={C.purple}>Targeting: {r.positioning.awareness_level_targeted}</Pill>}
                </div>
              </Section>
            )}

            {/* Offer Teardown */}
            {r.offer_teardown && (
              <Section title="Offer Teardown">
                <InfoRow label="PRIMARY OFFER" value={r.offer_teardown.primary_offer} />
                <InfoRow label="PRICING STRATEGY" value={r.offer_teardown.pricing_strategy} />
                <InfoRow label="RISK REVERSAL" value={r.offer_teardown.risk_reversal} />
                <InfoRow label="URGENCY / SCARCITY" value={r.offer_teardown.urgency_scarcity} />
                <ListBlock label="STRENGTHS" items={r.offer_teardown.offer_strengths} color={C.green} />
                <ListBlock label="WEAKNESSES" items={r.offer_teardown.offer_weaknesses} color={C.red} />
              </Section>
            )}

            {/* Website Analysis */}
            {r.website_analysis && (
              <Section title="Website Analysis">
                <InfoRow label="HEADLINE" value={r.website_analysis.headline_effectiveness} />
                <InfoRow label="HERO SECTION" value={r.website_analysis.hero_section} />
                <InfoRow label="SOCIAL PROOF" value={r.website_analysis.social_proof} />
                <InfoRow label="CONVERSION PATH" value={r.website_analysis.conversion_path} />
                <InfoRow label="OBJECTION HANDLING" value={r.website_analysis.objection_handling} />
                <ListBlock label="KEY CLAIMS" items={r.website_analysis.key_claims} color={C.teal} />
                <ListBlock label="MISSING ELEMENTS" items={r.website_analysis.missing_elements} color={C.orange} />
              </Section>
            )}

            {/* Ad Creative Analysis */}
            {r.ad_creative_analysis && (
              <Section title="Ad Creative Analysis">
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
                  {r.ad_creative_analysis.total_ads_reviewed > 0 && <Pill>{r.ad_creative_analysis.total_ads_reviewed} ads reviewed</Pill>}
                  {r.ad_creative_analysis.ad_formats_used?.map((f, i) => <Pill key={i} color={C.teal}>{f}</Pill>)}
                </div>
                <ListBlock label="HOOK PATTERNS" items={r.ad_creative_analysis.hook_patterns} color={C.accent} />
                <ListBlock label="PRIMARY ANGLES" items={r.ad_creative_analysis.primary_angles} color={C.purple} />
                <ListBlock label="AWARENESS LEVELS TARGETED" items={r.ad_creative_analysis.awareness_levels_targeted} color={C.orange} />
                <ListBlock label="EMOTIONAL TRIGGERS" items={r.ad_creative_analysis.emotional_triggers} color={C.pink} />
                <ListBlock label="CTA PATTERNS" items={r.ad_creative_analysis.cta_patterns} color={C.teal} />
                <ListBlock label="STRENGTHS" items={r.ad_creative_analysis.creative_strengths} color={C.green} />
                <ListBlock label="WEAKNESSES" items={r.ad_creative_analysis.creative_weaknesses} color={C.red} />
                <InfoRow label="AD-TO-PAGE CONGRUENCE" value={r.ad_creative_analysis.ad_to_page_congruence} />
              </Section>
            )}

            {/* Competitive Gaps */}
            {r.competitive_gaps?.length > 0 && (
              <Section title="Competitive Gaps">
                {r.competitive_gaps.map((g, i) => (
                  <div key={i} style={{
                    background: C.surface2, borderRadius: 12, padding: 14, marginBottom: 8,
                    borderLeft: `3px solid ${g.priority === "high" ? C.red : g.priority === "medium" ? C.orange : C.teal}`,
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{g.gap}</div>
                      <Pill color={g.priority === "high" ? C.red : g.priority === "medium" ? C.orange : C.teal}>{g.priority}</Pill>
                    </div>
                    <div style={{ fontSize: 13, color: C.textSecondary, lineHeight: 1.5 }}>{g.opportunity}</div>
                  </div>
                ))}
              </Section>
            )}

            {/* Angle Opportunities */}
            {r.angle_opportunities?.length > 0 && (
              <Section title="Creative Angle Opportunities" color={C.green}>
                {r.angle_opportunities.map((a, i) => (
                  <div key={i} style={{
                    background: C.surface2, borderRadius: 12, padding: 14, marginBottom: 8,
                  }}>
                    <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{a.angle}</div>
                    <div style={{ fontSize: 13, color: C.textSecondary, lineHeight: 1.5, marginBottom: 8 }}>{a.why}</div>
                    {a.hook_example && (
                      <div style={{
                        background: C.surface3, borderRadius: 8, padding: "10px 14px",
                        borderLeft: `3px solid ${C.green}`, marginBottom: 6,
                      }}>
                        <div style={{ fontSize: 11, color: C.green, fontWeight: 600, marginBottom: 2 }}>EXAMPLE HOOK</div>
                        <div style={{ fontSize: 13, color: C.text, fontStyle: "italic" }}>"{a.hook_example}"</div>
                      </div>
                    )}
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {a.awareness_level && <Pill color={C.purple}>{a.awareness_level}</Pill>}
                      {a.format && <Pill color={C.teal}>{a.format}</Pill>}
                    </div>
                  </div>
                ))}
              </Section>
            )}

            {/* Sales Improvement Plan */}
            {r.sales_improvement_plan && (
              <Section title="Sales Improvement Plan" color={C.accent}>
                <ListBlock label="QUICK WINS (this week)" items={r.sales_improvement_plan.quick_wins} color={C.green} />
                <ListBlock label="MEDIUM TERM (2-4 weeks)" items={r.sales_improvement_plan.medium_term} color={C.orange} />
                <ListBlock label="STRATEGIC SHIFTS" items={r.sales_improvement_plan.strategic_shifts} color={C.purple} />
                <ListBlock label="OFFER IMPROVEMENTS TO TEST" items={r.sales_improvement_plan.offer_improvements} color={C.pink} />
                <ListBlock label="CREATIVE PRIORITIES" items={r.sales_improvement_plan.creative_priorities} color={C.accent} />
              </Section>
            )}

            {/* Actions */}
            <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
              <Button variant="primary" size="lg" onClick={reset}>New Audit</Button>
            </div>
          </div>
        )}
      </div>

      <footer style={{ padding: "24px 28px", textAlign: "center", marginTop: 40 }}>
        <p style={{ fontSize: 12, color: C.textTertiary }}>Brand Auditor · Claude-Powered · D-DOUBLEU MEDIA</p>
      </footer>
    </div>
  );
}
