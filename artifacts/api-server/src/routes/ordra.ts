import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { profiles, documents, contracts, healthCheckups, alerts } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

// ─── PROFILES ───────────────────────────────────────────────────────────────

router.post("/profiles", async (req, res) => {
  try {
    const { id, fullName, country } = req.body;
    const [profile] = await db.insert(profiles).values({ id, fullName, country }).onConflictDoNothing().returning();
    if (!profile) {
      const [existing] = await db.select().from(profiles).where(eq(profiles.id, id));
      return res.status(201).json(existing);
    }
    res.status(201).json(profile);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get("/profiles/:userId", async (req, res) => {
  try {
    const [profile] = await db.select().from(profiles).where(eq(profiles.id, req.params.userId));
    if (!profile) return res.status(404).json({ error: "Not found" });
    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.put("/profiles/:userId", async (req, res) => {
  try {
    const { fullName, country, lifeSituation, onboardingComplete } = req.body;
    const [profile] = await db
      .update(profiles)
      .set({ fullName, country, lifeSituation, onboardingComplete })
      .where(eq(profiles.id, req.params.userId))
      .returning();
    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// ─── DOCUMENTS ───────────────────────────────────────────────────────────────

router.get("/documents", async (req, res) => {
  try {
    const userId = req.query.userId as string;
    const docs = await db.select().from(documents).where(eq(documents.userId, userId));
    res.json(docs);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/documents", async (req, res) => {
  try {
    const { userId, name, type, category, expiryDate, notes } = req.body;
    const [doc] = await db.insert(documents).values({ userId, name, type, category, expiryDate, notes }).returning();
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get("/documents/:id", async (req, res) => {
  try {
    const [doc] = await db.select().from(documents).where(eq(documents.id, req.params.id));
    if (!doc) return res.status(404).json({ error: "Not found" });
    res.json(doc);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.put("/documents/:id", async (req, res) => {
  try {
    const { name, type, category, expiryDate, notes, aiSummary, aiFlags, aiKeyTerms, overallRisk } = req.body;
    const [doc] = await db
      .update(documents)
      .set({ name, type, category, expiryDate, notes, aiSummary, aiFlags, aiKeyTerms, overallRisk, updatedAt: new Date() })
      .where(eq(documents.id, req.params.id))
      .returning();
    res.json(doc);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete("/documents/:id", async (req, res) => {
  try {
    await db.delete(documents).where(eq(documents.id, req.params.id));
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// ─── CONTRACTS ───────────────────────────────────────────────────────────────

router.get("/contracts", async (req, res) => {
  try {
    const userId = req.query.userId as string;
    const rows = await db.select().from(contracts).where(eq(contracts.userId, userId));
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/contracts", async (req, res) => {
  try {
    const { userId, name } = req.body;
    const [row] = await db.insert(contracts).values({ userId, name }).returning();
    res.status(201).json(row);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get("/contracts/:id", async (req, res) => {
  try {
    const [row] = await db.select().from(contracts).where(eq(contracts.id, req.params.id));
    if (!row) return res.status(404).json({ error: "Not found" });
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete("/contracts/:id", async (req, res) => {
  try {
    await db.delete(contracts).where(eq(contracts.id, req.params.id));
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// ─── HEALTH CHECKUPS ─────────────────────────────────────────────────────────

router.get("/health-checkups", async (req, res) => {
  try {
    const userId = req.query.userId as string;
    const rows = await db.select().from(healthCheckups).where(eq(healthCheckups.userId, userId));
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/health-checkups", async (req, res) => {
  try {
    const { userId, checkupType, lastVisitDate, recommendedIntervalMonths, notes } = req.body;
    const [row] = await db.insert(healthCheckups).values({
      userId, checkupType, lastVisitDate, recommendedIntervalMonths: recommendedIntervalMonths ?? 12, notes
    }).returning();
    res.status(201).json(row);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.put("/health-checkups/:id", async (req, res) => {
  try {
    const { lastVisitDate, recommendedIntervalMonths, notes } = req.body;
    const [row] = await db
      .update(healthCheckups)
      .set({ lastVisitDate, recommendedIntervalMonths, notes, updatedAt: new Date() })
      .where(eq(healthCheckups.id, req.params.id))
      .returning();
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete("/health-checkups/:id", async (req, res) => {
  try {
    await db.delete(healthCheckups).where(eq(healthCheckups.id, req.params.id));
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// ─── ALERTS ──────────────────────────────────────────────────────────────────

router.get("/alerts", async (req, res) => {
  try {
    const userId = req.query.userId as string;
    const rows = await db.select().from(alerts).where(eq(alerts.userId, userId));
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.put("/alerts/:id/read", async (req, res) => {
  try {
    const [row] = await db
      .update(alerts)
      .set({ isRead: true })
      .where(eq(alerts.id, req.params.id))
      .returning();
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.put("/alerts/mark-all-read", async (req, res) => {
  try {
    const { userId } = req.body;
    await db.update(alerts).set({ isRead: true }).where(eq(alerts.userId, userId));
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
