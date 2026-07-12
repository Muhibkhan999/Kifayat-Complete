import mongoose, { Document, Schema } from "mongoose";

export interface ISettings extends Document {
  periodNumber: number;
  periodStart: Date | null;
  periodEnd: Date | null;
  salesSnapshot: Record<string, number>;
  categoryPricing: Map<string, number>;
  globalPricing: number | null;
}

const settingsSchema = new Schema<ISettings>(
  {
    periodNumber: { type: Number, default: 1 },
    periodStart: { type: Date, default: null },
    periodEnd: { type: Date, default: null },
    salesSnapshot: { type: Schema.Types.Mixed, default: {} },
    categoryPricing: { type: Map, of: Number, default: {} },
    globalPricing: { type: Number, default: null },
  },
  { timestamps: true, collection: "settings" }
);

export default mongoose.model<ISettings>("Settings", settingsSchema);
