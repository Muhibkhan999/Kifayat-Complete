import mongoose, { Document, Schema } from "mongoose";

export interface IProduct extends Document {
  productId: string;
  sku: string;
  name: string;
  slug: string;
  description: string;
  wholesalePrice: number;
  retailPrice: number;
  stock: number;
  originalStock: number;
  category: string;
  imageUrl: string;
  weight: number;
  salesCount: number;
  uploadBatch: string;
  stockOutAt: Date | null;
  pendingDeleteAt: Date | null;
  toPublicObject(): Record<string, unknown>;
}

const productSchema = new Schema<IProduct>(
  {
    productId: { type: String, default: "", trim: true },
    sku: { type: String, default: "", trim: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, default: "", trim: true },
    description: { type: String, default: "", trim: true },
    wholesalePrice: { type: Number, default: 0, min: 0 },
    retailPrice: { type: Number, default: 0, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
    originalStock: { type: Number, default: 0, min: 0 },
    category: { type: String, default: "Uncategorized", trim: true },
    imageUrl: { type: String, default: "", trim: true },
    weight: { type: Number, default: 0, min: 0 },
    salesCount: { type: Number, default: 0, min: 0 },
    uploadBatch: { type: String, default: "" },
    stockOutAt: { type: Date, default: null },
    pendingDeleteAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "products" }
);

productSchema.index({ category: 1 });
productSchema.index({ sku: 1 });

productSchema.methods.toPublicObject = function () {
  const obj = this.toObject();
  delete obj.wholesalePrice;
  delete obj.uploadBatch;
  delete obj.__v;
  return obj;
};

export default mongoose.model<IProduct>("Product", productSchema);
