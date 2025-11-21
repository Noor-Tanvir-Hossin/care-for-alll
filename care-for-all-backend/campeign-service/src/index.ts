import express, { Request, Response } from "express";
const app = express();
const PORT = process.env.PORT || 5002 ;

app.get("/", (req: Request, res: Response) => {
    res.send("Server is running");
  });

app.listen(PORT, () => {
    console.log(`Auth service running on port ${PORT}`);
  });