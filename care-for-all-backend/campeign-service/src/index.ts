import express, { Request, Response } from "express";
import cors from "cors";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const app = express();
const PORT = process.env.PORT;

app.use(cors());
app.use(express.json());

// health
app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", service: "campaign-service" });
});

// create campaign (admin - later protect)
app.post("/campaigns", async (req: Request, res: Response) => {
  try {
    const { title, description, targetAmount, ownerId } = req.body;

    if (!title || !targetAmount || !ownerId) {
      return res.status(400).json({
        message: "title, targetAmount, ownerId required"
      });
    }

    const campaign = await prisma.campaign.create({
      data: {
        title,
        description: description ?? "",
        targetAmount: Number(targetAmount),
        ownerId,
        status: "ACTIVE"
      }
    });

    res.status(201).json(campaign);
  } catch (err) {
    console.error("Error creating campaign", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

// list campaigns
app.get("/campaigns", async (_req: Request, res: Response) => {
  try {
    const campaigns = await prisma.campaign.findMany({
      orderBy: { createdAt: "desc" }
    });
    res.json(campaigns);
  } catch (err) {
    console.error("Error listing campaigns", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

// get single campaign
app.get("/campaigns/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const campaign = await prisma.campaign.findUnique({
      where: { id }
    });

    if (!campaign) {
      return res.status(404).json({ message: "Campaign not found" });
    }

    // later: attach totals from Totals service
    res.json(campaign);
  } catch (err) {
    console.error("Error getting campaign", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.listen(PORT, () => {
  console.log(`Campaign service running on port ${PORT}`);
});
