import express, { Request, Response } from "express";
const app = express();
const PORT = process.env.PORT || 5005 ;

app.get("/", (req: Request, res: Response) => {
    res.send("Server is running");
  });

app.listen(PORT, () => {
    console.log(`Total service running on port ${PORT}`);
  });