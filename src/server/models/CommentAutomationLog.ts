import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface ICommentAutomationLog extends Document {
  creatorId: Types.ObjectId;
  platform: "instagram" | "facebook" | "youtube";
  commentId?: string;
  commenterHandle: string;
  commentText: string;
  matchedKeyword: string;
  replyStatus: "sent" | "queued" | "skipped" | "failed";
  detail?: string;
  createdAt: Date;
}

const CommentAutomationLogSchema = new Schema<ICommentAutomationLog>(
  {
    creatorId: {
      type: Schema.Types.ObjectId,
      ref: "Creator",
      required: true,
      index: true,
    },
    platform: {
      type: String,
      enum: ["instagram", "facebook", "youtube"],
      required: true,
    },
    commentId: { type: String },
    commenterHandle: { type: String, required: true },
    commentText: { type: String, required: true },
    matchedKeyword: { type: String, required: true },
    replyStatus: {
      type: String,
      enum: ["sent", "queued", "skipped", "failed"],
      required: true,
    },
    detail: { type: String },
  },
  { timestamps: true }
);

export const CommentAutomationLog: Model<ICommentAutomationLog> =
  mongoose.models.CommentAutomationLog ||
  mongoose.model<ICommentAutomationLog>(
    "CommentAutomationLog",
    CommentAutomationLogSchema
  );
