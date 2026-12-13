import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Stripe from 'stripe';
import multer from 'multer';
import { User, Product, Order, Image } from './models.js';

const app = express();
const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;
const CLIENT = process.env.CLIENT_URL || 'http://localhost:5173';
const isAdminEmail = (e) => !!process.env.ADMIN_EMAIL && e === process.env.ADMIN_EMAIL.toLowerCase();
app.use(cors({ origin: CLIENT === '*' ? true : CLIENT.split(',') }));
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024, files: 8 },          // 3 MB each, up to 8 at once
  fileFilter: (req, file, cb) => cb(null, /^image\/(png|jpe?g|webp|gif)$/.test(file.mimetype))
});

const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const pub = (u) => ({ id: u._id, name: u.name, email: u.email, isAdmin: isAdminEmail(u.email) });
const auth = (req, res, next) => {
  try {
    const t = (req.headers.authorization || '').replace('Bearer ', '');
    req.userId = jwt.verify(t, process.env.JWT_SECRET).id;
    next();
  } catch { res.status(401).json({ message: 'Please log in' }); }
};
const admin = async (req, res, next) => {
  const u = await User.findById(req.userId);
  if (!u || !isAdminEmail(u.email)) return res.status(403).json({ message: 'Admin only' });
  next();
};

// ---------- Auth ----------
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 6)
    return res.status(400).json({ message: 'Name, email and a password of 6+ characters are required' });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email already registered' });
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  res.json({ token: sign(user), user: pub(user) });
});

app.post('/api/auth/login', async (req, res) => {
  const user = await User.findOne({ email: (req.body.email || '').toLowerCase() });
  if (!user || !(await bcrypt.compare(req.body.password || '', user.password)))
    return res.status(401).json({ message: 'Invalid email or password' });
  res.json({ token: sign(user), user: pub(user) });
});

// ---------- Products ----------
app.get('/api/products', async (req, res) => {
  const { category, q, min, max, rating, sort } = req.query;
  const filter = {};
  if (category && category !== 'All') filter.category = category;
  if (q) filter.name = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (min || max) filter.price = { ...(min && { $gte: +min }), ...(max && { $lte: +max }) };
  if (rating) filter.rating = { $gte: +rating };
  const sorts = { low: { price: 1 }, high: { price: -1 }, rating: { rating: -1 }, new: { createdAt: -1 } };
  res.json(await Product.find(filter).sort(sorts[sort] || { reviews: -1 }));
});
app.get('/api/categories', async (_, res) => res.json(await Product.distinct('category')));
app.get('/api/products/:id', async (req, res) => {
  try {
    const p = await Product.findById(req.params.id);
    p ? res.json(p) : res.status(404).json({ message: 'Product not found' });
  } catch { res.status(404).json({ message: 'Product not found' }); }
});

// admin: upload pictures, add / edit / delete products
app.post('/api/upload', auth, admin, upload.array('images', 8), async (req, res) => {
  if (!req.files?.length) return res.status(400).json({ message: 'Choose image files (png, jpg, webp, gif) up to 3 MB each' });
  const docs = await Image.insertMany(req.files.map(f => ({ data: f.buffer, contentType: f.mimetype })));
  res.json(docs.map(d => `/api/images/${d._id}`));
});
app.get('/api/images/:id', async (req, res) => {
  try {
    const im = await Image.findById(req.params.id);
    if (!im) return res.sendStatus(404);
    res.set('Content-Type', im.contentType);
    res.set('Cache-Control', 'public, max-age=31536000');
    res.send(im.data);
  } catch { res.sendStatus(404); }
});

app.post('/api/products', auth, admin, async (req, res) => {
  const { name, brand, description, category, image, images, mrp, price, stock } = req.body;
  if (!name || !category || !(+price > 0)) return res.status(400).json({ message: 'Name, category and a valid price are required' });
  const pics = Array.isArray(images) && images.length ? images : (image ? [image] : []);
  const p = await Product.create({
    name, brand, description, category,
    images: pics,
    image: pics[0] || `https://picsum.photos/seed/${encodeURIComponent(name)}/400/400`,
    price: +price, mrp: +mrp > +price ? +mrp : +price,
    stock: +stock || 50, rating: 4, reviews: 0
  });
  res.json(p);
});
app.put('/api/products/:id', auth, admin, async (req, res) => {
  const { name, brand, description, category, mrp, price, stock, images } = req.body;
  const upd = { name, brand, description, category, stock: +stock || 0 };
  if (+price > 0) { upd.price = +price; upd.mrp = +mrp > +price ? +mrp : +price; }
  if (Array.isArray(images) && images.length) { upd.images = images; upd.image = images[0]; }
  try {
    const p = await Product.findByIdAndUpdate(req.params.id, upd, { new: true });
    p ? res.json(p) : res.status(404).json({ message: 'Product not found' });
  } catch { res.status(404).json({ message: 'Product not found' }); }
});
app.delete('/api/products/:id', auth, admin, async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

// ---------- Orders + payment ----------
app.post('/api/orders', auth, async (req, res) => {
  const { items, address } = req.body;
  if (!items?.length || !address?.line) return res.status(400).json({ message: 'Cart and address are required' });
  const products = await Product.find({ _id: { $in: items.map(i => i.id) } });
  const lines = items.map(i => {
    const p = products.find(x => String(x._id) === i.id);
    return p && { product: p._id, name: p.name, image: p.image, price: p.price, qty: Math.max(1, +i.qty || 1) }; // price comes from DB, never the client
  }).filter(Boolean);
  if (!lines.length) return res.status(400).json({ message: 'Products in your cart are no longer available' });
  const total = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const order = await Order.create({ user: req.userId, items: lines, total, address });

  if (!stripe) { // demo payment
    order.paid = true; order.paymentRef = 'DEMO-' + Date.now(); await order.save();
    return res.json({ order, demo: true });
  }
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: lines.map(l => ({
      quantity: l.qty,
      price_data: { currency: 'inr', unit_amount: Math.round(l.price * 100), product_data: { name: l.name } }
    })),
    success_url: `${CLIENT.split(',')[0]}/?paid=${order._id}`,
    cancel_url: `${CLIENT.split(',')[0]}/?cancelled=1`
  });
  order.paymentRef = session.id; await order.save();
  res.json({ order, url: session.url });
});

app.post('/api/orders/:id/confirm', auth, async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.userId });
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (stripe && !order.paid) {
    const s = await stripe.checkout.sessions.retrieve(order.paymentRef);
    if (s.payment_status === 'paid') { order.paid = true; await order.save(); }
  }
  res.json(order);
});

app.get('/api/orders/mine', auth, async (req, res) =>
  res.json(await Order.find({ user: req.userId }).sort({ createdAt: -1 })));

app.get('/', (_, res) => res.send('ShopEase API running'));

// readable errors (e.g. file too large)
app.use((err, req, res, next) => {
  res.status(400).json({ message: err.code === 'LIMIT_FILE_SIZE' ? 'Each image must be under 3 MB' : err.message });
});

// creates the admin account automatically (email/password from .env)
async function ensureAdmin() {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) return;
  const email = process.env.ADMIN_EMAIL.toLowerCase();
  if (!(await User.findOne({ email })))
    await User.create({ name: 'Admin', email, password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 10) });
}

mongoose.connect(process.env.MONGO_URI).then(async () => {
  await ensureAdmin();
  app.listen(process.env.PORT || 5000, () => console.log('API on port', process.env.PORT || 5000));
}).catch(e => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
