import 'dotenv/config';
import mongoose from 'mongoose';
import { Product } from './models.js';

/*
  HOW TO ADD YOUR OWN PRODUCTS HERE:
  add a new line in the list below, in this order:
  [name, brand, category, image keyword, MRP, selling price, rating, reviews, description]
  then run:  npm run seed
  (Or log in as the admin and use the "Add Product" page in the website.)
*/
const rows = [
  // ---------- Electronics ----------
  ['Wireless Bluetooth Headphones, 30H Battery', 'SoundMax', 'Electronics', 'headphones', 4999, 1999, 4.4, 18234, 'Over-ear headphones with deep bass, foldable design and a built-in mic.'],
  ['Smart Watch with Heart-Rate & SpO2 Monitor', 'FitPulse', 'Electronics', 'smartwatch', 6999, 2499, 4.1, 9821, '1.8" display, 100+ sports modes, 7-day battery and IP68 water resistance.'],
  ['Portable Bluetooth Speaker, Waterproof', 'BoomBox', 'Electronics', 'speaker', 3499, 1299, 4.3, 12044, 'Powerful 20W sound with 12 hours of playtime.'],
  ['Power Bank 20000mAh, Fast Charging', 'ChargeUp', 'Electronics', 'powerbank', 2499, 1399, 4.2, 25317, 'Dual USB output with 22.5W fast charging and a LED indicator.'],
  ['True Wireless Earbuds with Charging Case', 'SoundMax', 'Electronics', 'earbuds', 3999, 1499, 4.0, 15602, 'Touch controls, noise cancellation and 40 hours of total playtime.'],
  ['Wireless Optical Mouse, Silent Click', 'ClickPro', 'Electronics', 'computer mouse', 999, 499, 4.5, 31870, 'Compact ergonomic mouse with a 2.4GHz receiver.'],
  ['Mechanical Gaming Keyboard, RGB', 'KeyForge', 'Electronics', 'keyboard', 3499, 1899, 4.3, 7410, 'Blue switches, 10 RGB lighting modes and an anti-ghosting layout.'],
  ['Full HD Webcam with Microphone', 'ViewCam', 'Electronics', 'webcam', 2999, 1199, 3.9, 4310, '1080p camera for online classes and meetings with auto light correction.'],
  // ---------- Fashion ----------
  ['Men\'s Cotton Round-Neck T-Shirt (Pack of 3)', 'UrbanWear', 'Fashion', 'tshirt', 1499, 599, 4.2, 40211, 'Soft breathable 100% cotton, regular fit, available in multiple colours.'],
  ['Women\'s Printed Cotton Kurti', 'Ethnica', 'Fashion', 'kurti', 1899, 699, 4.1, 11980, 'Comfortable straight-fit kurti for daily and festive wear.'],
  ['Men\'s Slim-Fit Stretch Denim Jeans', 'DenimCo', 'Fashion', 'jeans', 2499, 999, 4.0, 22450, 'Mid-rise stretch jeans with a modern slim fit.'],
  ['Running Shoes, Lightweight & Breathable', 'StrideX', 'Fashion', 'running shoes', 3299, 1499, 4.4, 17800, 'Cushioned sole with a mesh upper that keeps your feet cool.'],
  ['Women\'s Casual Handbag with Sling', 'ChicBag', 'Fashion', 'handbag', 1999, 799, 4.2, 6320, 'Spacious faux-leather handbag with a detachable shoulder strap.'],
  ['Unisex Laptop Backpack 30L, Water-Resistant', 'TrekPack', 'Fashion', 'backpack', 2199, 899, 4.5, 28640, 'Padded laptop compartment, USB charging port and anti-theft pocket.'],
  ['Polarized UV400 Sunglasses', 'ShadeKing', 'Fashion', 'sunglasses', 1299, 449, 4.0, 5120, 'Lightweight frame with full UV protection.'],
  ['Men\'s Analog Wrist Watch, Leather Strap', 'TimeCraft', 'Fashion', 'wrist watch', 2999, 1199, 4.3, 9030, 'Classic dial with a date window and a water-resistant case.'],
  // ---------- Home & Kitchen ----------
  ['Non-Stick Cookware Set, 5 Pieces', 'CookWell', 'Home & Kitchen', 'cookware', 3999, 1799, 4.3, 13560, 'Induction-friendly pans with cool-touch handles.'],
  ['Electric Kettle 1.5L, Stainless Steel', 'HeatUp', 'Home & Kitchen', 'electric kettle', 1699, 699, 4.2, 38904, 'Auto shut-off, boil-dry protection and a fast-boil element.'],
  ['Ceramic Coffee Mug Set of 6', 'HomeNest', 'Home & Kitchen', 'coffee mug', 999, 549, 4.4, 8740, 'Glossy finish, microwave and dishwasher safe.'],
  ['Cotton Double Bedsheet with 2 Pillow Covers', 'SleepWell', 'Home & Kitchen', 'bedsheet', 1999, 749, 4.1, 21377, 'Soft 144 TC cotton with a floral print that doesn\'t fade.'],
  ['LED Desk Lamp with Touch Dimmer', 'BrightLite', 'Home & Kitchen', 'desk lamp', 1499, 649, 4.3, 7611, '3 colour modes, 5 brightness levels and a USB charging port.'],
  ['Mixer Grinder 750W, 3 Jars', 'SpinPro', 'Home & Kitchen', 'blender', 4499, 2699, 4.2, 15203, 'Powerful motor for wet, dry and chutney grinding.'],
  ['Stainless Steel Water Bottle 1L', 'HydroKeep', 'Home & Kitchen', 'water bottle', 899, 399, 4.4, 33120, 'Keeps drinks hot for 12 hours and cold for 24 hours.'],
  ['Wall Clock, Silent Sweep Movement', 'TickTock', 'Home & Kitchen', 'wall clock', 899, 349, 4.1, 4980, 'Modern 12-inch clock with a silent mechanism.'],
  // ---------- Books ----------
  ['Data Structures and Algorithms Made Easy', 'Tech Press', 'Books', 'programming book', 899, 549, 4.6, 5412, 'Beginner-friendly guide to data structures with solved problems.'],
  ['Python Programming for Beginners', 'Code Books', 'Books', 'python book', 699, 399, 4.5, 8921, 'Learn Python step by step with practical projects.'],
  ['Atomic Habits', 'Self Growth', 'Books', 'book reading', 799, 449, 4.7, 96012, 'An easy way to build good habits and break bad ones.'],
  ['The Psychology of Money', 'Finance Reads', 'Books', 'books stack', 399, 299, 4.6, 54310, 'Timeless lessons on wealth, greed and happiness.'],
  ['Aptitude & Reasoning Guide for Placements', 'Career Prep', 'Books', 'study book', 599, 349, 4.4, 12780, 'Practice questions for campus recruitment and competitive exams.'],
  ['Wings of Fire (Autobiography)', 'Classic Reads', 'Books', 'bookshelf', 350, 215, 4.7, 41290, 'The inspiring story of Dr. A.P.J. Abdul Kalam.'],
  // ---------- Stationery ----------
  ['Ruled Notebooks, Pack of 6 (200 pages)', 'PaperPlus', 'Stationery', 'notebook', 599, 329, 4.4, 14320, 'Smooth paper with a sturdy cover, ideal for college notes.'],
  ['Gel Pen Set of 20, Assorted Colours', 'InkFlow', 'Stationery', 'gel pens', 299, 149, 4.3, 22890, 'Smudge-free ink with a comfortable grip.'],
  ['Scientific Calculator, 240 Functions', 'CalcMate', 'Stationery', 'calculator', 1299, 699, 4.5, 9850, 'Ideal for engineering and science students.'],
  ['Geometry Box and Drawing Set', 'DrawRight', 'Stationery', 'geometry box', 399, 199, 4.2, 6210, 'Complete set with compass, divider and protractor.'],
  ['A4 Spiral Sketchbook (100 sheets)', 'ArtLine', 'Stationery', 'sketchbook', 499, 259, 4.3, 3980, 'Thick sheets that suit pencil, ink and light colours.'],
  // ---------- Sports & Fitness ----------
  ['Yoga Mat 6mm, Anti-Slip', 'FlexFit', 'Sports & Fitness', 'yoga mat', 1499, 549, 4.3, 17400, 'Cushioned mat with a carry strap, ideal for yoga and workouts.'],
  ['Adjustable Dumbbell Set, 20 kg', 'IronCore', 'Sports & Fitness', 'dumbbells', 3999, 1999, 4.2, 5230, 'Adjustable weights with a secure locking system.'],
  ['Skipping Rope with Counter', 'JumpFit', 'Sports & Fitness', 'skipping rope', 599, 249, 4.1, 9120, 'Tangle-free rope with an LCD jump counter.'],
  ['Badminton Racket Set of 2 with Shuttles', 'SmashPro', 'Sports & Fitness', 'badminton', 1799, 799, 4.2, 11340, 'Lightweight aluminium rackets with a carry bag.'],
  ['Football, Size 5', 'KickStar', 'Sports & Fitness', 'football', 999, 549, 4.3, 7860, 'Durable stitched football for grass and turf.'],
  // ---------- Beauty ----------
  ['Vitamin C Face Serum, 30ml', 'GlowLab', 'Beauty', 'skincare', 999, 399, 4.2, 28340, 'Brightening serum for an even skin tone.'],
  ['Aloe Vera Gel, 300ml', 'PureLeaf', 'Beauty', 'aloe vera', 499, 199, 4.3, 45600, 'Soothing multipurpose gel for face, hair and body.'],
  ['Hair Dryer 1600W with Cool Shot', 'StyleAir', 'Beauty', 'hair dryer', 1799, 749, 4.0, 10420, 'Fast drying with 3 heat settings and a concentrator nozzle.'],
  ['Herbal Shampoo with Argan Oil, 650ml', 'SilkRoot', 'Beauty', 'shampoo', 699, 349, 4.2, 18900, 'Gentle daily shampoo for smooth, frizz-free hair.']
];

const data = rows.map(([name, brand, category, kw, mrp, price, rating, reviews, description, img], i) => {
  const image = img || `https://picsum.photos/seed/shopease${i + 1}/400/400`;   // placeholder; replace via Admin > Edit
  return { name, brand, category, mrp, price, rating, reviews, description, image, images: [image] };
});

await mongoose.connect(process.env.MONGO_URI);
await Product.deleteMany({});
await Product.insertMany(data);
console.log('Seeded', data.length, 'products');
process.exit(0);
