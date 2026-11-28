import { NextRequest, NextResponse } from "next/server";

type Evidence = { url: string; markdown?: string; title?: string };

export async function POST(request: NextRequest) {
  const { project, evidenceUrls = [] } = await request.json();
  const firecrawlKey = process.env.FIRECRAWL_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  if (!firecrawlKey || !geminiKey) {
    return NextResponse.json({ error: "Assessment is not configured. Add FIRECRAWL_API_KEY and GEMINI_API_KEY on the server." }, { status: 503 });
  }

  const evidence: Evidence[] = [];
  for (const url of evidenceUrls.filter((value: unknown) => typeof value === "string").slice(0, 5)) {
    const response = await fetch("https://api.firecrawl.dev/v1/scrape", {
      method: "POST",
      headers: { Authorization: `Bearer ${firecrawlKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ url, formats: ["markdown"] }),
    });
    if (response.ok) {
      const body = await response.json();
      evidence.push({ url, title: body.data?.metadata?.title, markdown: body.data?.markdown?.slice(0, 12000) });
    }
  }

  const prompt = `You are an advisory reviewer for a community-funding platform. Assess this project and evidence. Return strict JSON with keys summary, risk_level (low|medium|high), findings (array of {title, detail, status}), recommendation. Do not make approval decisions; human reviewers decide.\nProject: ${JSON.stringify(project)}\nEvidence: ${JSON.stringify(evidence)}`;
  const model = "gemini-2.0-flash";
  const geminiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } }),
  });
  if (!geminiResponse.ok) return NextResponse.json({ error: "Gemini assessment failed." }, { status: 502 });
  const generated = await geminiResponse.json();
  const text = generated.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return NextResponse.json({ error: "Gemini returned no assessment." }, { status: 502 });
  return NextResponse.json({ report: JSON.parse(text), evidence });
}
