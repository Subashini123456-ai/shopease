# ShopEase – MERN E-Commerce (CODSOFT Level 3 Task 1)

Features: user authentication (JWT), product browsing, filtering (category, search, price, sort),
shopping cart, checkout, payment integration (Stripe Checkout, with a demo-payment fallback), order history.

## Run locally
1. MongoDB: install locally or create a free MongoDB Atlas cluster.
2. Server
   cd server && cp .env.example .env   (edit values)
   npm install && npm run seed && npm start      -> http://localhost:5000
3. Client
   cd client && cp .env.example .env
   npm install && npm run dev                    -> http://localhost:5173

## Adding your own products / uploading photos
- Log in as the admin -> "+ Add Product". Use the file box to select one or many pictures from your computer
  (png/jpg/webp, up to 3 MB each). The first picture is the main one; use "Make main" to change it.
  Pictures are stored in MongoDB, so they also work after hosting.
- To change photos/price of an existing product: Add Product page -> right-hand list -> "Edit".
- Option 1 (website): in server/.env set ADMIN_EMAIL, register an account with that same email, log in -> an
  "+ Add Product" link appears in the menu bar. Fill the form (paste any image URL) and save. You can delete products there too.
- Option 2 (code): open server/seed.js, add a line to the `rows` list, then run `npm run seed`
  (note: seeding resets the product list to what is in seed.js).

## Payment
- Add STRIPE_SECRET_KEY (test key, sk_test_...) in server/.env -> real Stripe Checkout (use card 4242 4242 4242 4242).
- Leave it empty -> demo payment (order is marked paid instantly), good for a quick demo.

## Free hosting
- Database: MongoDB Atlas (free M0)
- Server: Render.com (Web Service, root = server, start = npm start; set env vars)
- Client: Netlify (base = client, build = npm run build, publish = dist; set VITE_API_URL = your Render URL + /api)
- Code: push to GitLab/GitHub (optional)
