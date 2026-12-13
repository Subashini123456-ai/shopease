import mongoose from 'mongoose';
const { Schema, model } = mongoose;

export const User = model('User', new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true }
}, { timestamps: true }));

export const Product = model('Product', new Schema({
  name: { type: String, required: true },
  brand: String,
  description: String,
  category: { type: String, required: true },
  image: String,                     // main picture (first of images)
  images: [String],                  // all pictures (gallery)
  mrp: Number,                       // original price (struck through)
  price: { type: Number, required: true },
  rating: { type: Number, default: 4 },
  reviews: { type: Number, default: 0 },
  stock: { type: Number, default: 50 }
}, { timestamps: true }));

export const Order = model('Order', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  items: [{ product: Schema.Types.ObjectId, name: String, image: String, price: Number, qty: Number }],
  total: Number,
  address: { name: String, line: String, city: String, pincode: String },
  paid: { type: Boolean, default: false },
  paymentRef: String
}, { timestamps: true }));

// uploaded pictures are stored in MongoDB, so they survive free-hosting restarts
export const Image = model('Image', new Schema({
  data: Buffer,
  contentType: String
}, { timestamps: true }));
