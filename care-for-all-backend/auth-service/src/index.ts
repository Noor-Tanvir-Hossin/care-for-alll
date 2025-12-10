import express, { Request, Response } from "express";
import cors from "cors";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { authMiddleware, AuthedRequest } from "./authMiddleware";
import { JwtPayload } from "./types";

const prisma = new PrismaClient();
const app = express();
const PORT = process.env.PORT || 5001;
const JWT_SECRET = process.env.JWT_SECRET || "2342134secret2342%^#$%^%2";

app.use(cors());
app.use(express.json());

export const UserType = {
  REGULAR: 'REGULAR',
  GUEST: 'GUEST',
  ADMIN: 'ADMIN'
} as const

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", service: "auth-service" });
});

app.post("/auth/register", async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body as {
      name: string;
      email: string;
      password: string;
    };

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "name, email, password required" });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const hash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: hash,
        type: UserType.REGULAR
      }
    });

    const payload: JwtPayload = {
      userId: user.id,
      email: user.email,
      type: user.type
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "12h" });

    res.status(201).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        type: user.type
      },
      token
    });
  } catch (err) {
    console.error("Error in register", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Login
app.post("/auth/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body as {
      email: string;
      password: string;
    };

    if (!email || !password) {
      return res.status(400).json({ message: "email and password required" });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const payload: JwtPayload = {
      userId: user.id,
      email: user.email,
      type: user.type
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "12h" });

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        type: user.type
      },
      token
    });
  } catch (err) {
    console.error("Error in login", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Current user (for frontend "who am I")
app.get("/users/me", authMiddleware, async (req: AuthedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        name: true,
        email: true,
        type: true,
        createdAt: true
      }
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (err) {
    console.error("Error getting current user", err);
    res.status(500).json({ message: "Internal server error" });
  }
});


app.get("/internal/users/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        type: true
      }
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (err) {
    console.error("Error internal get user", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.listen(PORT, () => {
  console.log(`Auth service running on port ${PORT}`);
});
