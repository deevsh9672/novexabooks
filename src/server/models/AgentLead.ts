import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IAgentLead extends Document {
  name: string;
  aadhaarMasked: string;
  aadhaarHash: string;
  phone: string;
  city?: string;
  status: "new" | "contacted" | "approved";
  createdAt: Date;
  updatedAt: Date;
}

const AgentLeadSchema = new Schema<IAgentLead>(
  {
    name: { type: String, required: true, trim: true },
    aadhaarMasked: { type: String, required: true },
    aadhaarHash: { type: String, required: true, index: true },
    phone: { type: String, required: true, trim: true },
    city: { type: String, trim: true },
    status: {
      type: String,
      enum: ["new", "contacted", "approved"],
      default: "new",
      index: true,
    },
  },
  { timestamps: true }
);

export const AgentLead: Model<IAgentLead> =
  mongoose.models.AgentLead ||
  mongoose.model<IAgentLead>("AgentLead", AgentLeadSchema);
