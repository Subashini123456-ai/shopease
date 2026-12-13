import { useEffect, useMemo, useState } from 'react';
import { api, imgUrl } from './api.js';

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const off = (p) => (p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0);
const fallback = (e) => { e.currentTarget.onerror = null; e.currentTarget.src = 'https://picsum.photos/seed/shopease/400/400'; };

function Stars({ value = 0, count }) {
  const full = Math.round(value);
  return (
    <span className="stars" title={value + ' out of 5'}>
      {'★'.repeat(full)}<span className="dim">{'★'.repeat(5 - full)}</span>
      {count !== undefined && <span className="blue"> {count.toLocaleString('en-IN')}</span>}
    </span>
  );
}

export default function App() {
  const [view, setView] = useState({ name: 'home' });          // { name, id? }
  const [auth, setAuth] = useState(load('auth', null));        // { token, user }
  const [cart, setCart] = useState(load('cart', []));
  const [filters, setFilters] = useState({ category: 'All', q: '', min: '', max: '', rating: '', sort: '' });
  const [cats, setCats] = useState([]);
  const [toast, setToast] = useState('');

  useEffect(() => localStorage.setItem('cart', JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.setItem('auth', JSON.stringify(auth)), [auth]);
  useEffect(() => { api('/categories').then(setCats).catch(() => {}); }, [view.name]);

  const go = (name, id) => { setView({ name, id }); window.scrollTo(0, 0); };
  const say = (m) => { setToast(m); setTimeout(() => setToast(''), 2200); };
  const count = cart.reduce((s, i) => s + i.qty, 0);

  const add = (p, qty = 1) => {
    setCart((c) => c.find((i) => i._id === p._id)
      ? c.map((i) => i._id === p._id ? { ...i, qty: i.qty + qty } : i)
      : [...c, { ...p, qty }]);
    say('Added to cart');
  };
  const setQty = (id, q) => setCart((c) => q < 1 ? c.filter((i) => i._id !== id) : c.map((i) => i._id === id ? { ...i, qty: q } : i));
  const logout = () => { setAuth(null); go('home'); };
  const search = (patch) => { setFilters({ ...filters, ...patch }); go('home'); };

  // coming back from Stripe Checkout
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('paid');
    if (id && auth) {
      api(`/orders/${id}/confirm`, { method: 'POST', token: auth.token })
        .then((o) => { if (o.paid) { setCart([]); say('Payment successful!'); } go('orders'); })
        .catch((e) => say(e.message));
      history.replaceState({}, '', '/');
    }
  }, []);

  return (
    <>
      <Header {...{ auth, count, cats, filters, search, go, logout }} />
      <nav className="subnav">
        <a onClick={() => search({ category: 'All', q: '' })}>☰ All</a>
        {cats.map((c) => <a key={c} onClick={() => search({ category: c, q: '' })}>{c}</a>)}
        {auth?.user.isAdmin && <a className="gold" onClick={() => go('admin')}>＋ Add Product</a>}
      </nav>

      <main>
        {view.name === 'home' && <Home {...{ filters, setFilters, cats, add, go }} />}
        {view.name === 'product' && <Detail id={view.id} add={add} go={go} auth={auth} />}
        {view.name === 'cart' && <Cart {...{ cart, setQty, auth, go }} />}
        {view.name === 'login' && <Login onDone={(a) => { setAuth(a); go(cart.length ? 'cart' : 'home'); say('Welcome, ' + a.user.name); }} />}
        {view.name === 'checkout' && <Checkout cart={cart} auth={auth} onPaid={() => { setCart([]); go('orders'); say('Order placed & paid!'); }} />}
        {view.name === 'orders' && <Orders auth={auth} />}
        {view.name === 'admin' && <Admin auth={auth} say={say} />}
      </main>

      <footer onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Back to top ↑</footer>
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}

/* ---------------- Header (Amazon style) ---------------- */
function Header({ auth, count, cats, filters, search, go, logout }) {
  const [q, setQ] = useState(filters.q);
  const [cat, setCat] = useState(filters.category);
  const submit = (e) => { e.preventDefault(); search({ q, category: cat }); };
  return (
    <header className="top">
      <div className="logo" onClick={() => search({ q: '', category: 'All' })}>shop<b>ease</b><small>.in</small></div>
      <form className="searchbar" onSubmit={submit}>
        <select value={cat} onChange={(e) => setCat(e.target.value)}>
          <option>All</option>{cats.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input placeholder="Search ShopEase" value={q} onChange={(e) => setQ(e.target.value)} />
        <button aria-label="Search">🔍</button>
      </form>
      <div className="acct" onClick={() => (auth ? logout() : go('login'))}>
        <small>Hello, {auth ? auth.user.name.split(' ')[0] : 'sign in'}</small>
        <b>{auth ? 'Sign out' : 'Account & Lists'}</b>
      </div>
      <div className="acct" onClick={() => (auth ? go('orders') : go('login'))}><small>Returns</small><b>& Orders</b></div>
      <div className="cartbtn" onClick={() => go('cart')}><span className="n">{count}</span>🛒<b>Cart</b></div>
    </header>
  );
}

/* ---------------- Home: banner + sidebar filters + grid ---------------- */
function Home({ filters: f, setFilters, cats, add, go }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [range, setRange] = useState({ min: f.min, max: f.max });

  useEffect(() => {
    const qs = new URLSearchParams(Object.entries(f).filter(([k, v]) => v && !(k === 'category' && v === 'All'))).toString();
    setLoading(true);
    api('/products?' + qs).then((d) => { setProducts(d); setErr(''); }).catch((e) => setErr(e.message)).finally(() => setLoading(false));
  }, [f]);

  const set = (patch) => setFilters({ ...f, ...patch });
  const browsing = f.q || f.category !== 'All' || f.min || f.max || f.rating;

  return (
    <>
      {!browsing && (
        <section className="hero">
          <div><h2>Great Savings Sale</h2><p>Up to 70% off on electronics, fashion, home & more</p>
            <button className="yellow" onClick={() => set({ sort: 'low' })}>Shop deals</button></div>
          <div className="tiles">
            {cats.slice(0, 4).map((c) => <div key={c} className="tile" onClick={() => set({ category: c })}><b>{c}</b><span>Explore →</span></div>)}
          </div>
        </section>
      )}

      <div className="layout">
        <aside className="side">
          <h4>Category</h4>
          {['All', ...cats].map((c) => <a key={c} className={f.category === c ? 'on' : ''} onClick={() => set({ category: c })}>{c}</a>)}
          <h4>Customer Reviews</h4>
          {[4, 3].map((r) => <a key={r} className={f.rating == r ? 'on' : ''} onClick={() => set({ rating: f.rating == r ? '' : r })}><Stars value={r} /> &amp; up</a>)}
          <h4>Price (₹)</h4>
          <div className="range">
            <input type="number" placeholder="Min" value={range.min} onChange={(e) => setRange({ ...range, min: e.target.value })} />
            <input type="number" placeholder="Max" value={range.max} onChange={(e) => setRange({ ...range, max: e.target.value })} />
            <button onClick={() => set(range)}>Go</button>
          </div>
          {browsing && <a className="clear" onClick={() => { setRange({ min: '', max: '' }); setFilters({ category: 'All', q: '', min: '', max: '', rating: '', sort: '' }); }}>✕ Clear all filters</a>}
        </aside>

        <section className="results">
          <div className="bar">
            <span>{loading ? 'Loading…' : `${products.length} result${products.length === 1 ? '' : 's'}`}{f.q && <> for <b>"{f.q}"</b></>}</span>
            <select value={f.sort} onChange={(e) => set({ sort: e.target.value })}>
              <option value="">Sort by: Featured</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="rating">Avg. Customer Review</option>
              <option value="new">Newest Arrivals</option>
            </select>
          </div>
          {err && <p className="error">{err} — is the server running?</p>}
          {!loading && !err && !products.length && <p className="muted">No results. Try different filters.</p>}
          <div className="grid">
            {products.map((p) => (
              <article key={p._id} className="card">
                <div className="img" onClick={() => go('product', p._id)}><img src={imgUrl(p.image)} alt={p.name} loading="lazy" onError={fallback} /></div>
                <div className="info">
                  <h3 onClick={() => go('product', p._id)}>{p.name}</h3>
                  <Stars value={p.rating} count={p.reviews} />
                  <div className="price"><sup>₹</sup>{Math.round(p.price).toLocaleString('en-IN')}
                    {off(p) > 0 && <><s>{inr(p.mrp)}</s><em>({off(p)}% off)</em></>}</div>
                  <div className="muted">FREE delivery by ShopEase</div>
                  <button className="yellow" onClick={() => add(p)}>Add to Cart</button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

/* ---------------- Product detail page ---------------- */
function Detail({ id, add, go, auth }) {
  const [p, setP] = useState(null);
  const [qty, setQty] = useState(1);
  const [cur, setCur] = useState(0);
  const [err, setErr] = useState('');
  useEffect(() => { setCur(0); api('/products/' + id).then(setP).catch((e) => setErr(e.message)); }, [id]);
  if (err) return <p className="error">{err}</p>;
  if (!p) return <p className="muted">Loading…</p>;
  const pics = p.images?.length ? p.images : [p.image];
  const buyNow = () => { add(p, qty); go(auth ? 'checkout' : 'login'); };
  return (
    <section className="detail">
      <div className="pic">
        {pics.length > 1 && (
          <div className="thumbs">
            {pics.map((s, k) => <img key={k} src={imgUrl(s)} alt="" className={k === cur ? 'on' : ''} onMouseEnter={() => setCur(k)} onClick={() => setCur(k)} onError={fallback} />)}
          </div>
        )}
        <img className="main" src={imgUrl(pics[cur])} alt={p.name} onError={fallback} />
      </div>
      <div className="desc">
        <h2>{p.name}</h2>
        <div className="blue">Brand: {p.brand || 'ShopEase'}</div>
        <Stars value={p.rating} count={p.reviews} />
        <hr />
        {off(p) > 0 && <div className="red big">-{off(p)}%</div>}
        <div className="price large"><sup>₹</sup>{Math.round(p.price).toLocaleString('en-IN')}</div>
        {off(p) > 0 && <div className="muted">M.R.P.: <s>{inr(p.mrp)}</s></div>}
        <p className="muted">Inclusive of all taxes</p>
        <hr />
        <h4>About this item</h4>
        <p>{p.description || 'No description available.'}</p>
        <div className="muted">Category: {p.category}</div>
      </div>
      <div className="buybox">
        <div className="price large"><sup>₹</sup>{Math.round(p.price).toLocaleString('en-IN')}</div>
        <p className="muted">FREE delivery. Easy 7-day returns.</p>
        {p.stock > 0 ? <p className="green">In stock</p> : <p className="red">Out of stock</p>}
        <label>Quantity: <select value={qty} onChange={(e) => setQty(+e.target.value)}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></label>
        <button className="yellow wide" disabled={p.stock < 1} onClick={() => add(p, qty)}>Add to Cart</button>
        <button className="orange wide" disabled={p.stock < 1} onClick={buyNow}>Buy Now</button>
        <p className="muted small">🔒 Secure transaction</p>
      </div>
    </section>
  );
}

/* ---------------- Cart ---------------- */
function Cart({ cart, setQty, auth, go }) {
  const total = useMemo(() => cart.reduce((s, i) => s + i.price * i.qty, 0), [cart]);
  const items = cart.reduce((s, i) => s + i.qty, 0);
  if (!cart.length) return <div className="box center"><h2>Your ShopEase Cart is empty</h2><button className="yellow" onClick={() => go('home')}>Continue shopping</button></div>;
  return (
    <div className="cartpage">
      <section className="box">
        <h2>Shopping Cart</h2>
        <div className="muted right">Price</div>
        {cart.map((i) => (
          <div className="line" key={i._id}>
            <img src={imgUrl(i.image)} alt="" onError={fallback} onClick={() => go('product', i._id)} />
            <div className="grow">
              <h3 onClick={() => go('product', i._id)}>{i.name}</h3>
              <p className="green">In stock</p>
              <div className="qty">
                <button onClick={() => setQty(i._id, i.qty - 1)}>{i.qty === 1 ? '🗑' : '−'}</button>
                <span>{i.qty}</span>
                <button onClick={() => setQty(i._id, i.qty + 1)}>+</button>
                <a onClick={() => setQty(i._id, 0)}>Delete</a>
              </div>
            </div>
            <b>{inr(i.price * i.qty)}</b>
          </div>
        ))}
        <div className="right big">Subtotal ({items} item{items > 1 ? 's' : ''}): <b>{inr(total)}</b></div>
      </section>
      <aside className="box summary">
        <p className="green">✔ Your order is eligible for FREE delivery.</p>
        <div className="big">Subtotal ({items} items): <b>{inr(total)}</b></div>
        <button className="yellow wide" onClick={() => go(auth ? 'checkout' : 'login')}>{auth ? 'Proceed to Buy' : 'Sign in to Buy'}</button>
      </aside>
    </div>
  );
}

/* ---------------- Login / Register ---------------- */
function Login({ onDone }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { onDone(await api('/auth/' + mode, { method: 'POST', body: form })); }
    catch (x) { setErr(x.message); }
    setBusy(false);
  };
  return (
    <form className="box narrow" onSubmit={submit}>
      <h2>{mode === 'login' ? 'Sign in' : 'Create account'}</h2>
      {mode === 'register' && <><label>Your name</label><input value={form.name} onChange={set('name')} /></>}
      <label>Email</label><input type="email" value={form.email} onChange={set('email')} />
      <label>Password</label><input type="password" placeholder="At least 6 characters" value={form.password} onChange={set('password')} />
      {err && <p className="error">{err}</p>}
      <button className="yellow wide" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create your account'}</button>
      <p className="muted center">{mode === 'login' ? 'New to ShopEase? ' : 'Already have an account? '}
        <a onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }}>{mode === 'login' ? 'Create your account' : 'Sign in'}</a></p>
    </form>
  );
}

/* ---------------- Checkout + payment ---------------- */
function Checkout({ cart, auth, onPaid }) {
  const [addr, setAddr] = useState({ name: auth.user.name, line: '', city: '', pincode: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const set = (k) => (e) => setAddr({ ...addr, [k]: e.target.value });

  const pay = async () => {
    if (!addr.line || !addr.city || !addr.pincode) return setErr('Please fill in the full delivery address');
    setBusy(true); setErr('');
    try {
      const r = await api('/orders', { method: 'POST', token: auth.token, body: { items: cart.map((i) => ({ id: i._id, qty: i.qty })), address: addr } });
      if (r.url) location.href = r.url; else onPaid();
    } catch (e) { setErr(e.message); setBusy(false); }
  };

  return (
    <div className="cartpage">
      <section className="box">
        <h2>1. Delivery address</h2>
        <label>Full name</label><input value={addr.name} onChange={set('name')} />
        <label>Address</label><input value={addr.line} onChange={set('line')} />
        <label>City</label><input value={addr.city} onChange={set('city')} />
        <label>Pincode</label><input value={addr.pincode} onChange={set('pincode')} />
        <h2>2. Review items</h2>
        {cart.map((i) => <div key={i._id} className="line small"><img src={imgUrl(i.image)} alt="" onError={fallback} /><div className="grow">{i.name}<div className="muted">Qty: {i.qty}</div></div><b>{inr(i.price * i.qty)}</b></div>)}
      </section>
      <aside className="box summary">
        <button className="yellow wide" disabled={busy} onClick={pay}>{busy ? 'Processing…' : 'Place your order & pay'}</button>
        <h4>Order Summary</h4>
        <div className="row"><span>Items:</span><span>{inr(total)}</span></div>
        <div className="row"><span>Delivery:</span><span className="green">FREE</span></div>
        <div className="row big red"><b>Order Total:</b><b>{inr(total)}</b></div>
        {err && <p className="error">{err}</p>}
      </aside>
    </div>
  );
}

/* ---------------- Orders ---------------- */
function Orders({ auth }) {
  const [orders, setOrders] = useState(null);
  useEffect(() => { auth && api('/orders/mine', { token: auth.token }).then(setOrders).catch(() => setOrders([])); }, []);
  if (!auth) return <p className="muted">Please sign in to see your orders.</p>;
  if (!orders) return <p className="muted">Loading…</p>;
  if (!orders.length) return <div className="box center"><h2>No orders yet</h2></div>;
  return (
    <section>
      <h2>Your Orders</h2>
      {orders.map((o) => (
        <div className="order" key={o._id}>
          <div className="ohead">
            <div>ORDER PLACED<br /><b>{new Date(o.createdAt).toLocaleDateString()}</b></div>
            <div>TOTAL<br /><b>{inr(o.total)}</b></div>
            <div>STATUS<br /><b className={o.paid ? 'green' : 'red'}>{o.paid ? 'Paid' : 'Payment pending'}</b></div>
            <div className="grow right">ORDER # {o._id.slice(-8).toUpperCase()}</div>
          </div>
          {o.items.map((i, k) => <div key={k} className="line small"><img src={imgUrl(i.image)} alt="" onError={fallback} /><div className="grow">{i.name}<div className="muted">Qty: {i.qty}</div></div><b>{inr(i.price * i.qty)}</b></div>)}
        </div>
      ))}
    </section>
  );
}

/* ---------------- Admin: add / edit / delete products, upload pictures ---------------- */
function Admin({ auth, say }) {
  const blank = { name: '', brand: '', category: '', mrp: '', price: '', stock: '50', description: '' };
  const [form, setForm] = useState(blank);
  const [pics, setPics] = useState([]);            // picture paths; the first one is the main picture
  const [editId, setEditId] = useState(null);
  const [list, setList] = useState([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [linkText, setLinkText] = useState('');
  const reload = () => api('/products?sort=new').then(setList).catch(() => {});
  useEffect(() => { reload(); }, []);
  if (!auth?.user.isAdmin) return <p className="error">Admin only. Log in with the ADMIN_EMAIL account.</p>;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const parseLinks = (text) => text.split(/\s+/).filter(Boolean).map((u) => {
    try { return new URL(u).searchParams.get('imgurl') || u; } catch { return u; }   // also accepts Google "imgres" links
  }).filter((u) => /^https?:\/\//i.test(u));
  const addLinks = () => {
    const urls = parseLinks(linkText);
    if (!urls.length) return setErr('Paste an image link that starts with http:// or https://');
    setErr(''); setPics((p) => [...p, ...urls]); setLinkText('');
  };
  const makeMain = (k) => setPics((p) => [p[k], ...p.filter((_, i) => i !== k)]);
  const removePic = (k) => setPics((p) => p.filter((_, i) => i !== k));

  const edit = (p) => {
    setEditId(p._id); setErr('');
    setForm({ name: p.name || '', brand: p.brand || '', category: p.category || '', mrp: p.mrp || '', price: p.price || '', stock: String(p.stock ?? 50), description: p.description || '' });
    setPics(p.images?.length ? p.images : [p.image].filter(Boolean));
    window.scrollTo(0, 0);
  };
  const cancel = () => { setEditId(null); setForm(blank); setPics([]); setLinkText(''); setErr(''); };

  const save = async (e) => {
    e.preventDefault(); setErr('');
    const body = { ...form, images: [...pics, ...parseLinks(linkText)] };
    try {
      if (editId) await api('/products/' + editId, { method: 'PUT', token: auth.token, body });
      else await api('/products', { method: 'POST', token: auth.token, body });
      say(editId ? 'Product updated' : 'Product added'); cancel(); reload();
    } catch (x) { setErr(x.message); }
  };
  const del = async (id) => {
    if (!confirm('Delete this product?')) return;
    await api('/products/' + id, { method: 'DELETE', token: auth.token }); reload();
  };

  return (
    <div className="cartpage">
      <form className="box" onSubmit={save}>
        <h2>{editId ? 'Edit product' : 'Add a new product'}</h2>
        <label>Product name *</label><input value={form.name} onChange={set('name')} />
        <div className="two">
          <div><label>Brand</label><input value={form.brand} onChange={set('brand')} /></div>
          <div><label>Category * (type new or existing)</label><input list="cats" value={form.category} onChange={set('category')} />
            <datalist id="cats">{[...new Set(list.map((p) => p.category))].map((c) => <option key={c} value={c} />)}</datalist></div>
        </div>
        <div className="two">
          <div><label>MRP (₹)</label><input type="number" value={form.mrp} onChange={set('mrp')} /></div>
          <div><label>Selling price (₹) *</label><input type="number" value={form.price} onChange={set('price')} /></div>
        </div>
        <label>Product image links (paste one or many, one per line)</label>
        <textarea rows="3" placeholder="https://example.com/photo1.jpg&#10;https://example.com/photo2.jpg" value={linkText} onChange={(e) => setLinkText(e.target.value)} />
        <button type="button" className="wide" onClick={addLinks}>Add image link(s)</button>
        <div className="pics">
          {pics.map((s, k) => (
            <div key={s + k} className="pic-item">
              <img src={imgUrl(s)} alt="" onError={fallback} />
              {k === 0 ? <span className="main-tag">Main</span> : <a onClick={() => makeMain(k)}>Make main</a>}
              <a className="red" onClick={() => removePic(k)}>Remove</a>
            </div>
          ))}
        </div>
        <label>Stock</label><input type="number" value={form.stock} onChange={set('stock')} />
        <label>Description</label><textarea rows="3" value={form.description} onChange={set('description')} />
        {err && <p className="error">{err}</p>}
        <button className="yellow wide" disabled={busy}>{editId ? 'Save changes' : 'Add product'}</button>
        {editId && <button type="button" className="wide" onClick={cancel}>Cancel editing</button>}
      </form>
      <aside className="box">
        <h4>All products ({list.length})</h4>
        <div className="scroll">
          {list.map((p) => (
            <div key={p._id} className="line small">
              <img src={imgUrl(p.image)} alt="" onError={fallback} />
              <div className="grow">{p.name}<div className="muted">{inr(p.price)}</div></div>
              <div><a onClick={() => edit(p)}>Edit</a> · <a className="red" onClick={() => del(p._id)}>Delete</a></div>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
