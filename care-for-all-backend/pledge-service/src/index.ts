import express, { Request, Response } from "express";
import cors from "cors";
import axios from "axios";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const app = express();
const PORT = process.env.PORT || 5004;

const CAMPAIGN_SERVICE_URL = process.env.CAMPAIGN_SERVICE_URL || "http://localhost:5002";
const PAYMENT_SERVICE_URL = process.env.PAYMENT_SERVICE_URL || "http://localhost:5003";


export enum PledgeStatusEnum {
  PENDING = "PENDING",
  PAID = "PAID",
  FAILED = "FAILED",
  REFUNDED = "REFUNDED"
}

app.use(cors());
app.use(express.json());

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", service: "pledge-service" });
});

// create pledge
app.post("/pledges", async (req: Request, res: Response) => {
  try {
    const { campaignId, amount, userId, guestEmail } = req.body;

    if (!campaignId || !amount || (!userId && !guestEmail)) {
      return res.status(400).json({
        message: "campaignId, amount and (userId or guestEmail) required"
      });
    }

    // 1. check campaign is ACTIVE
    const campaignResp = await axios.get(`${CAMPAIGN_SERVICE_URL}/campaigns/${campaignId}`);
    const campaign = campaignResp.data;
    if (!campaign || campaign.status !== "ACTIVE") {
      return res.status(400).json({ message: "Campaign not active" });
    }

    // 2. create pledge
    const pledge = await prisma.pledge.create({
      data: {
        campaignId,
        amount: Number(amount),
        userId: userId ?? null,
        guestEmail: guestEmail ?? null,
        status: PledgeStatusEnum.PENDING
      }
    });

    // 3. init payment in payment-service
    const paymentResp = await axios.post(`${PAYMENT_SERVICE_URL}/payments/init`, {
      pledgeId: pledge.id,
      amount: pledge.amount
    });

    const payment = paymentResp.data;

    res.status(201).json({ pledge, payment });
  } catch (err: any) {
    console.error("Error creating pledge", err.message || err);
    res.status(500).json({ message: "Internal server error" });
  }
});

// user donation history
app.get("/users/:userId/pledges", async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const pledges = await prisma.pledge.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" }
    });

    res.json(pledges);
  } catch (err) {
    console.error("Error listing pledges", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

// webhook from payment service to update pledge status (internal use)
app.post("/internal/pledges/:id/status", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body as { status: PledgeStatusEnum };

    const pledge = await prisma.pledge.update({
      where: { id },
      data: { status }
    });

    res.json(pledge);
  } catch (err) {
    console.error("Error updating pledge status", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.listen(PORT, () => {
  console.log(`Pledge service running on port ${PORT}`);
});
