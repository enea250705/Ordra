import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { documents, contracts } from "@workspace/db";
import { eq } from "drizzle-orm";
import OpenAI from "openai";

const router: IRouter = Router();

const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

const DOCUMENT_SYSTEM_PROMPT = `You are a document analysis assistant for Ordra, a personal life admin app.
Read the provided document text and return ONLY a valid JSON object:
{
  "document_type": "detected document type",
  "plain_summary": "2-3 sentence plain language explanation",
  "expiry_date": "YYYY-MM-DD or null",
  "renewal_date": "YYYY-MM-DD or null",
  "notice_period_days": number or null,
  "key_terms": [{"label": "string", "value": "string"}],
  "flags": [{"title": "string", "severity": "low|medium|high", "quote": "string", "explanation": "string"}],
  "overall_risk": "low|medium|high",
  "risk_explanation": "one sentence"
}
Return ONLY valid JSON. No markdown. No preamble.`;

const CONTRACT_SYSTEM_PROMPT = `You are a contract analysis assistant for Ordra.
Your job is to protect users from contract terms that could cost them money or limit their freedom.
Focus specifically on: auto-renewal clauses, cancellation penalties and early exit fees, notice periods, price increase clauses, liability limitations, data usage permissions, and any clause restricting user freedom.
Return ONLY valid JSON with this structure:
{
  "document_type": "contract type",
  "plain_summary": "2-3 sentence plain language explanation",
  "expiry_date": null,
  "renewal_date": null,
  "notice_period_days": number or null,
  "key_terms": [{"label": "string", "value": "string"}],
  "flags": [{"title": "string", "severity": "low|medium|high", "quote": "string", "explanation": "string"}],
  "overall_risk": "low|medium|high",
  "risk_explanation": "one sentence"
}
No markdown. No preamble. No explanation outside the JSON.`;

router.post("/ai/analyze-document", async (req, res) => {
  try {
    const { documentId, text, category } = req.body;

    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: DOCUMENT_SYSTEM_PROMPT },
        { role: "user", content: `Category: ${category || "general"}\n\nDocument text:\n${text}` },
      ],
    });

    const rawContent = completion.choices[0]?.message?.content ?? "{}";
    let analysis: Record<string, unknown>;
    try {
      analysis = JSON.parse(rawContent);
    } catch {
      analysis = {};
    }

    if (documentId) {
      await db.update(documents).set({
        aiSummary: analysis.plain_summary as string,
        aiFlags: analysis.flags as unknown[],
        aiKeyTerms: analysis.key_terms as unknown[],
        overallRisk: analysis.overall_risk as string,
        expiryDate: analysis.expiry_date as string,
        noticePeriodDays: analysis.notice_period_days as number,
        updatedAt: new Date(),
      }).where(eq(documents.id, documentId));
    }

    res.json({
      documentType: analysis.document_type,
      plainSummary: analysis.plain_summary,
      expiryDate: analysis.expiry_date,
      renewalDate: analysis.renewal_date,
      noticePeriodDays: analysis.notice_period_days,
      keyTerms: analysis.key_terms,
      flags: analysis.flags,
      overallRisk: analysis.overall_risk,
      riskExplanation: analysis.risk_explanation,
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/ai/analyze-contract", async (req, res) => {
  try {
    const { contractId, text } = req.body;

    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: CONTRACT_SYSTEM_PROMPT },
        { role: "user", content: `Contract text:\n${text}` },
      ],
    });

    const rawContent = completion.choices[0]?.message?.content ?? "{}";
    let analysis: Record<string, unknown>;
    try {
      analysis = JSON.parse(rawContent);
    } catch {
      analysis = {};
    }

    if (contractId) {
      await db.update(contracts).set({
        aiSummary: analysis.plain_summary as string,
        aiFlags: analysis.flags as unknown[],
        aiKeyTerms: analysis.key_terms as unknown[],
        overallRisk: analysis.overall_risk as string,
        updatedAt: new Date(),
      }).where(eq(contracts.id, contractId));
    }

    res.json({
      documentType: analysis.document_type,
      plainSummary: analysis.plain_summary,
      expiryDate: analysis.expiry_date,
      renewalDate: analysis.renewal_date,
      noticePeriodDays: analysis.notice_period_days,
      keyTerms: analysis.key_terms,
      flags: analysis.flags,
      overallRisk: analysis.overall_risk,
      riskExplanation: analysis.risk_explanation,
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
