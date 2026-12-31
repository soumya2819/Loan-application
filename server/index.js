import express from "express";
import cors from "cors";
import mongoose from "mongoose";

const app = express();
app.use(cors());
app.use(express.json({ limit: "12mb" }));

const applicationSchema = new mongoose.Schema({
  applicationId: { type: String, required: true, unique: true },
  loanType: { type: String, enum: ["Personal", "Home", "Business"], required: true },
  fullName: String,
  email: String,
  phone: String,
  loanAmount: Number,
  tenure: Number,
  status: { type: String, default: "Received" },
  submittedAt: Date
}, { timestamps: true });

const Application = mongoose.models.Application ||
  mongoose.model("Application", applicationSchema);

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "loan-application-api" }));

app.post("/api/applications", async (req, res) => {
  try {
    const { applicationId, loanType, fullName, email, phone, loanAmount, tenure, submittedAt } = req.body;
    if (!applicationId || !["Personal", "Home", "Business"].includes(loanType) || !fullName || !email || !phone) {
      return res.status(400).json({ error: "Missing or invalid required application fields." });
    }
    const record = await Application.create({
      applicationId, loanType, fullName, email, phone,
      loanAmount: Number(loanAmount || 0), tenure: Number(tenure || 0),
      submittedAt: submittedAt ? new Date(submittedAt) : new Date()
    });
    return res.status(201).json({ message: "Application received", applicationId: record.applicationId });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: "Duplicate application ID." });
    console.error(error);
    return res.status(500).json({ error: "Could not save application." });
  }
});

const port = process.env.PORT || 4000;
const start = async () => {
  if (process.env.MONGODB_URI) {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB");
  } else {
    console.warn("MONGODB_URI not set. API will start but database writes will fail.");
  }
  app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
};
start().catch(err => { console.error(err); process.exit(1); });
