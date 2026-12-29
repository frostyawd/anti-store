import { useEffect, useState } from 'react'
import {
  Package, KeyRound, ShoppingBag, Users, Settings,
  LayoutDashboard, Plus, ArrowLeft, ImagePlus, Trash2,
  Minus, ChevronRight, ShoppingCart, Check, Star, MessageSquare, ShieldCheck
} from 'lucide-react'
import './App.css'
import { supabase } from './supabase'

const starterProducts = [
  {
    id: 1,
    name: 'Hooked Rob Run',
    description: 'Premium digital product.',
    image: '',
    gallery: [],
    variants: [
      { id: 101, name: '1 Day Key', price: '3.99', stock: 4 },
      { id: 102, name: '3 Day Key', price: '8.99', stock: 0 },
      { id: 103, name: '1 Week Key', price: '17.99', stock: 4 },
      { id: 104, name: '1 Month Key', price: '29.99', stock: 0 },
      { id: 105, name: '1 Year Key', price: '58.99', stock: 1 }
    ]
  }
]

function normalizeProducts(items) {
  return items.map(product => ({
    ...product,
    variants: Array.isArray(product.variants) && product.variants.length
      ? product.variants
      : [{ id: Date.now() + Math.random(), name: 'Default Key', price: String(product.price || '0').replace('$', ''), stock: Number(product.stock || 0) }]
  }))
}

function readSavedProducts() {
  try {
    const saved = localStorage.getItem('anti-products')
    return saved ? normalizeProducts(JSON.parse(saved)) : starterProducts
  } catch {
    return starterProducts
  }
}

const totalStock = product => (product.variants || []).reduce((sum, variant) => sum + Number(variant.stock || 0), 0)

function Admin({ products, setProducts }) {
  const [page, setPage] = useState('Dashboard')
  const [editingId, setEditingId] = useState(null)
  const [draft, setDraft] = useState({ name: '', description: '', image: '', variants: [] })

  const navigation = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Products', icon: Package },
    { name: 'Key Inventory', icon: KeyRound },
    { name: 'Orders', icon: ShoppingBag },
    { name: 'Customers', icon: Users },
    { name: 'Reviews', icon: MessageSquare },
    { name: 'Settings', icon: Settings }
  ]

  const openNewProduct = () => {
    setDraft({ name: '', description: '', image: '', variants: [{ id: Date.now(), name: '1 Day Key', price: '3.99', stock: 0 }] })
    setEditingId('new')
  }

  const openEditProduct = product => {
    setDraft({ ...product, variants: product.variants.map(v => ({ ...v })) })
    setEditingId(product.id)
  }

  const updateVariant = (id, field, value) => {
    setDraft(old => ({
      ...old,
      variants: old.variants.map(v => v.id === id ? { ...v, [field]: value } : v)
    }))
  }

  const addVariant = () => {
    setDraft(old => ({
      ...old,
      variants: [...old.variants, { id: Date.now() + Math.random(), name: '', price: '', stock: 0 }]
    }))
  }

  const removeVariant = id => {
    setDraft(old => ({ ...old, variants: old.variants.filter(v => v.id !== id) }))
  }

  const saveProduct = () => {
    const productName = String(draft.name || '').trim()
    if (!productName) {
      alert('Please enter a product name.')
      return
    }
    if (!Array.isArray(draft.variants) || draft.variants.length === 0) {
      alert('Add at least one key variant.')
      return
    }

    const invalidVariant = draft.variants.some(v => {
      const price = Number(v.price)
      const stock = Number(v.stock)
      return !String(v.name || '').trim() ||
        v.price === '' || !Number.isFinite(price) || price < 0 ||
        v.stock === '' || !Number.isFinite(stock) || stock < 0
    })
    if (invalidVariant) {
      alert('Please enter a name, a valid price and a stock quantity of 0 or more for every variant.')
      return
    }

    const clean = {
      ...draft,
      name: productName,
      description: String(draft.description || '').trim(),
      variants: draft.variants.map(v => ({
        ...v,
        name: String(v.name || '').trim(),
        price: Number(v.price).toFixed(2),
        stock: Math.floor(Number(v.stock))
      }))
    }

    if (editingId === 'new') {
      setProducts(old => [...old, { ...clean, id: Date.now() }])
    } else {
      setProducts(old => old.map(p => String(p.id) === String(editingId) ? clean : p))
    }
    setEditingId(null)
    alert('Product saved.')
  }

  const chooseImage = event => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) return alert('Please choose an image file.')
    if (file.size > 3 * 1024 * 1024) return alert('Please choose an image smaller than 3 MB.')
    const reader = new FileReader()
    reader.onload = () => setDraft(old => ({ ...old, image: String(reader.result) }))
    reader.readAsDataURL(file)
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <a href="/" className="admin-logo">ANTI<span>.</span></a>
        <p className="sidebar-label">MANAGEMENT</p>
        {navigation.map(item => {
          const Icon = item.icon
          return <button key={item.name} onClick={() => { setPage(item.name); setEditingId(null) }}
            className={`sidebar-link ${page === item.name ? 'selected' : ''}`}>
            <Icon size={18} />{item.name}
          </button>
        })}
        <a href="/" className="sidebar-back"><ArrowLeft size={17} /> Back to Store</a>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div><p className="admin-eyebrow">ANTI MANAGEMENT</p>
            <h1>{editingId !== null ? (editingId === 'new' ? 'Add Product' : 'Edit Product') : page}</h1></div>
          <div className="admin-profile">A</div>
        </header>

        {editingId !== null && (
          <section className="admin-panel product-editor">
            <div className="panel-heading"><div><h2>Product details</h2><p>Manage the product and each key duration separately.</p></div></div>
            <label className="admin-label">Product name</label>
            <input className="admin-field" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Hooked Rob Run" />
            <label className="admin-label">Description</label>
            <input className="admin-field" value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} placeholder="Short product description" />
            <label className="admin-label">Main product picture</label>
            <label className="image-upload">
              {draft.image ? <img src={draft.image} alt="Product preview" /> : <ImagePlus size={25} />}
              <span>{draft.image ? 'Choose a different picture' : 'Upload product picture'}</span>
              <small>PNG, JPG or WEBP · up to 3 MB</small>
              <input type="file" accept="image/*" onChange={chooseImage} />
            </label>
            {draft.image && <button className="text-button" onClick={() => setDraft({ ...draft, image: '' })}>Remove picture</button>}

            <div className="variant-admin-heading">
              <div><h2>Key variants</h2><p>Each duration has its own price and stock.</p></div>
              <button className="silver-button" onClick={addVariant}><Plus size={15}/> Add Variant</button>
            </div>
            {draft.variants.map((variant, index) => (
              <div className="variant-editor-row" key={variant.id}>
                <div className="variant-editor-top"><strong>Variant {index + 1}</strong>
                  <button className="delete-button" onClick={() => removeVariant(variant.id)} aria-label="Remove variant"><Trash2 size={14}/></button></div>
                <label className="admin-label">Variant name</label>
                <input className="admin-field" value={variant.name} onChange={e => updateVariant(variant.id, 'name', e.target.value)} placeholder="e.g. 1 Week Key"/>
                <div className="variant-input-grid">
                  <div><label className="admin-label">Price (USD)</label><input className="admin-field" type="number" min="0" step="0.01" value={variant.price} onChange={e => updateVariant(variant.id, 'price', e.target.value)}/></div>
                  <div><label className="admin-label">Stock quantity</label><input className="admin-field" type="number" min="0" step="1" value={variant.stock} onChange={e => updateVariant(variant.id, 'stock', e.target.value)}/></div>
                </div>
              </div>
            ))}
            <div className="editor-actions">
              <button className="cancel-button" onClick={() => setEditingId(null)}>Cancel</button>
              <button className="silver-button" onClick={saveProduct}>Save Product</button>
            </div>
          </section>
        )}

        {editingId === null && page === 'Dashboard' && <>
          <div className="admin-welcome"><h2>Welcome back, Admin.</h2><p>Here's an overview of your ANTI store.</p></div>
          <div className="admin-stats">
            {[['Total Sales', '$0.00'], ['Orders', '0'], ['Available Keys', products.reduce((n, p) => n + totalStock(p), 0)], ['Products', products.length]].map(([label, value]) =>
              <div className="admin-stat" key={label}><span>{label}</span><strong>{value}</strong><small>Demo data</small></div>)}
          </div>
        </>}

        {editingId === null && page === 'Products' && <section className="admin-panel">
          <div className="panel-heading"><div><h2>Your Products</h2><p>Manage products, key durations, prices and stock.</p></div>
            <button className="silver-button" onClick={openNewProduct}><Plus size={16}/> Add Product</button></div>
          {products.length === 0 && <div className="empty-state">No products yet. Add your first product.</div>}
          {products.map(product => <div className="admin-product product-row" key={product.id}>
            {product.image ? <img className="admin-product-thumb" src={product.image} alt=""/> : <div className="admin-product-placeholder"><Package size={20}/></div>}
            <div className="product-row-details"><strong>{product.name}</strong><p>{product.variants.length} variants · {totalStock(product)} total in stock</p></div>
            <button className="edit-button" onClick={() => openEditProduct(product)}>Edit</button>
            <button className="delete-button" onClick={() => { if (confirm(`Remove ${product.name}?`)) setProducts(old => old.filter(p => p.id !== product.id)) }}><Trash2 size={15}/></button>
          </div>)}
        </section>}

        {editingId === null && page === 'Key Inventory' && <section className="admin-panel">
          <h2>Key Inventory</h2><p>Stock is managed separately for each product variant in Products.</p>
          {products.map(product => <div className="inventory-product inventory-stack" key={product.id}>
            <div className="inventory-product-title"><KeyRound size={20}/><strong>{product.name}</strong></div>
            {product.variants.map(variant => <div className="inventory-variant" key={variant.id}><span>{variant.name}</span><strong>{variant.stock} in stock</strong></div>)}
            <button className="edit-button" onClick={() => { setPage('Products'); openEditProduct(product) }}>Manage variants</button>
          </div>)}
        </section>}

        {editingId === null && page === 'Reviews' && <AdminReviews />}

        {editingId === null && ['Orders', 'Customers', 'Settings'].includes(page) && <section className="admin-panel"><h2>{page}</h2><p>This section will be connected to the ANTI backend next.</p><div className="empty-state">No live data connected yet.</div></section>}
      </main>
    </div>
  )
}


function ReviewStars({ rating }) {
  return <span style={{ color: '#d6d6d6', letterSpacing: 2 }}>{'★'.repeat(Number(rating) || 0)}{'☆'.repeat(5 - (Number(rating) || 0))}</span>
}

function ReviewSection({ productName, session }) {
  const [reviews, setReviews] = useState([])
  const [rating, setRating] = useState(5)
  const [message, setMessage] = useState('')
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const loadReviews = async () => {
    let query = supabase.from('reviews').select('id, display_name, product_name, rating, message, image_url, created_at').eq('approved', true).order('created_at', { ascending: false }).limit(30)
    if (productName) query = query.eq('product_name', productName)
    const { data, error } = await query
    if (error) setError(error.message)
    else { setReviews(data || []); setError('') }
  }
  useEffect(() => { loadReviews() }, [productName])

  const submitReview = async event => {
    event.preventDefault()
    if (!session?.user) { setError('Please sign in to leave a review.'); return }
    if (!message.trim()) { setError('Please write a review first.'); return }
    setBusy(true); setError(''); setNotice('')
    let imageUrl = null
    try {
      if (file) {
        if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.')
        if (file.size > 3 * 1024 * 1024) throw new Error('Screenshot must be smaller than 3 MB.')
        const ext = (file.name.split('.').pop() || 'png').replace(/[^a-z0-9]/gi, '').toLowerCase() || 'png'
        const path = `${session.user.id}/${crypto.randomUUID()}.${ext}`
        const { error: uploadError } = await supabase.storage.from('review-images').upload(path, file, { contentType: file.type, upsert: false })
        if (uploadError) throw uploadError
        imageUrl = supabase.storage.from('review-images').getPublicUrl(path).data.publicUrl
      }
      const displayName = session.user.user_metadata?.display_name || session.user.email?.split('@')[0] || 'Customer'
      const { error: insertError } = await supabase.from('reviews').insert({
        user_id: session.user.id, display_name: displayName, product_name: productName || 'ANTI Store',
        rating, message: message.trim(), image_url: imageUrl, approved: false
      })
      if (insertError) throw insertError
      setMessage(''); setFile(null); setRating(5)
      setNotice('Review submitted! It will appear after admin approval.')
    } catch (err) { setError(err.message || 'Could not submit your review.') }
    finally { setBusy(false) }
  }

  return <section style={{ marginTop: 36, padding: 24, background: '#101010', border: '1px solid #303030', borderRadius: 12, color: '#eee' }}>
    <div style={{ marginBottom: 18 }}><span style={{ color: '#aaa', fontSize: 11, letterSpacing: 3 }}>COMMUNITY</span><h2 style={{ margin: '6px 0' }}>Customer Reviews</h2><p style={{ color: '#999', margin: 0 }}>Verified customer feedback shared with the ANTI community.</p></div>
    {session ? <form onSubmit={submitReview} style={{ display: 'grid', gap: 12, marginBottom: 24 }}>
      <label style={{ color: '#bbb', fontSize: 13 }}>Your rating</label>
      <select value={rating} onChange={e => setRating(Number(e.target.value))} className="admin-field" style={{ maxWidth: 180 }}>{[5,4,3,2,1].map(n => <option key={n} value={n}>{n} / 5 stars</option>)}</select>
      <textarea className="admin-field" rows={3} maxLength={1000} value={message} onChange={e => setMessage(e.target.value)} placeholder="Share your experience..." />
      <label style={{ color: '#aaa', fontSize: 13 }}>Attach a screenshot (optional, max 3 MB)
        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e => setFile(e.target.files?.[0] || null)} style={{ display: 'block', marginTop: 8 }} />
      </label>
      {file && <small style={{ color: '#aaa' }}>Selected: {file.name}</small>}
      <button className="silver-button" disabled={busy} type="submit">{busy ? 'Submitting...' : 'Submit Review'}</button>
    </form> : <p style={{ color: '#aaa' }}><a href="/account" style={{ color: '#eee' }}>Sign in</a> to leave a review.</p>}
    {notice && <p role="status" style={{ color: '#ddd' }}>{notice}</p>}
    {error && <p role="alert" style={{ color: '#ff9292' }}>{error}</p>}
    <div style={{ display: 'grid', gap: 14 }}>
      {reviews.map(review => <article key={review.id} style={{ padding: 16, border: '1px solid #292929', borderRadius: 9 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}><strong>{review.display_name || 'Customer'}</strong><ReviewStars rating={review.rating}/></div>
        {!productName && <small style={{ color: '#999' }}>{review.product_name}</small>}
        <p style={{ color: '#ccc', whiteSpace: 'pre-wrap' }}>{review.message}</p>
        {review.image_url && <a href={review.image_url} target="_blank" rel="noreferrer"><img src={review.image_url} alt="Customer review attachment" style={{ maxWidth: 260, maxHeight: 220, objectFit: 'contain', borderRadius: 8 }} /></a>}
      </article>)}
      {reviews.length === 0 && !error && <p style={{ color: '#888' }}>No approved reviews yet. Be the first to share feedback.</p>}
    </div>
  </section>
}

function AdminReviews() {
  const [reviews, setReviews] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const load = async () => {
    setBusy(true); setError('')
    const { data, error } = await supabase.from('reviews').select('*').order('created_at', { ascending: false })
    if (error) setError(error.message); else setReviews(data || [])
    setBusy(false)
  }
  useEffect(() => { load() }, [])
  const approve = async id => {
    const { error } = await supabase.from('reviews').update({ approved: true }).eq('id', id)
    if (error) setError(error.message); else load()
  }
  const remove = async id => {
    if (!confirm('Permanently delete this review?')) return
    const { error } = await supabase.from('reviews').delete().eq('id', id)
    if (error) setError(error.message); else load()
  }
  return <section className="admin-panel"><div className="panel-heading"><div><h2>Review moderation</h2><p>Approve customer feedback before it appears publicly.</p></div><button className="silver-button" onClick={load} disabled={busy}>Refresh</button></div>
    {error && <p role="alert" style={{ color: '#ff9292' }}>{error}. Check that admin-only review policies have been configured in Supabase.</p>}
    {busy && <p>Loading reviews...</p>}
    {!busy && reviews.length === 0 && !error && <div className="empty-state">No reviews submitted yet.</div>}
    {reviews.map(review => <article key={review.id} style={{ padding: 18, border: '1px solid #333', borderRadius: 10, marginTop: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}><strong>{review.display_name || 'Customer'} · {review.product_name}</strong><ReviewStars rating={review.rating}/></div>
      <p style={{ color: '#bbb', whiteSpace: 'pre-wrap' }}>{review.message}</p>
      {review.image_url && <a href={review.image_url} target="_blank" rel="noreferrer"><img src={review.image_url} alt="Review upload" style={{ maxWidth: 220, maxHeight: 180, objectFit: 'contain' }}/></a>}
      <p style={{ color: '#888', fontSize: 12 }}>{review.approved ? 'Approved' : 'Awaiting approval'}</p>
      <div style={{ display: 'flex', gap: 8 }}>
        {!review.approved && <button className="silver-button" onClick={() => approve(review.id)}><ShieldCheck size={15}/> Approve</button>}
        <button className="delete-button" onClick={() => remove(review.id)}><Trash2 size={15}/> Delete</button>
      </div>
    </article>)}
  </section>
}


function Account({ session }) {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const submit = async event => {
    event.preventDefault()
    setBusy(true); setError(''); setMessage('')
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(), password,
          options: { data: { display_name: displayName.trim() } }
        })
        if (error) throw error
        setMessage(data.session ? 'Account created. You are now signed in.' : 'Account created! Check your email for a confirmation link, then sign in.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
        setMessage('Signed in successfully.')
      }
    } catch (err) { setError(err.message || 'Something went wrong.') }
    finally { setBusy(false) }
  }
  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) setError(error.message)
  }
  return <div className="website">
    <nav className="navbar"><a className="logo" href="/">ANTI<span>.</span></a><div className="nav-links"><a href="/">Home</a><a href="/#products">Products</a></div><a className="account-btn" href="/">Back to Store</a></nav>
    <main style={{maxWidth:480, margin:'70px auto', padding:32, background:'#111', border:'1px solid #333', borderRadius:12, color:'#eee'}}>
      <p style={{letterSpacing:3, color:'#aaa', fontSize:12}}>ANTI CUSTOMER ACCOUNT</p>
      {session ? <><h1>You're signed in.</h1><p style={{color:'#aaa', overflowWrap:'anywhere'}}>{session.user.email}</p><button className="silver-button" onClick={signOut}>Log Out</button></> : <>
        <h1 style={{marginBottom:8}}>{mode === 'login' ? 'Welcome back.' : 'Create your account.'}</h1>
        <p style={{color:'#aaa', marginBottom:24}}>{mode === 'login' ? 'Sign in to your ANTI account.' : 'Join ANTI using your email address.'}</p>
        <form onSubmit={submit} style={{display:'grid', gap:12}}>
          {mode === 'signup' && <input className="admin-field" value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="Display name" required maxLength={40}/>}
          <input className="admin-field" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address" required autoComplete="email"/>
          <input className="admin-field" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password (at least 6 characters)" required minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'}/>
          <button className="silver-button" type="submit" disabled={busy}>{busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}</button>
        </form>
        {error && <p role="alert" style={{color:'#ff8585', marginTop:16}}>{error}</p>}
        {message && <p role="status" style={{color:'#c7c7c7', marginTop:16}}>{message}</p>}
        <p style={{marginTop:22, color:'#aaa'}}>{mode === 'login' ? "Don't have an account? " : 'Already registered? '}
          <button type="button" onClick={()=>{setMode(mode === 'login' ? 'signup' : 'login');setError('');setMessage('')}} style={{background:'none',border:0,color:'#fff',textDecoration:'underline',cursor:'pointer'}}>{mode === 'login' ? 'Create one' : 'Sign in'}</button>
        </p>
      </>}
    </main>
  </div>
}

function Store({ products, session }) {
  const [selected, setSelected] = useState({})
  const [quantities, setQuantities] = useState({})
  const [cartCount, setCartCount] = useState(0)
  const [notice, setNotice] = useState('')

  const chooseVariant = (product, variant) => setSelected(old => ({ ...old, [product.id]: variant.id }))
  const selectedVariant = product => product.variants.find(v => v.id === selected[product.id]) || product.variants[0]
  const quantityFor = product => quantities[product.id] || 1

  const addToCart = product => {
    const variant = selectedVariant(product)
    if (!variant || Number(variant.stock) < quantityFor(product)) return
    setCartCount(old => old + quantityFor(product))
    setNotice(`${product.name} — ${variant.name} added to cart`)
    window.setTimeout(() => setNotice(''), 2500)
  }

  const openProduct = product => {
    window.location.href = `/product/${product.id}`
  }

  const detailId = window.location.pathname.match(/^\/product\/(\d+)/)?.[1]
  const detailProduct = products.find(p => String(p.id) === detailId)

  if (detailProduct) {
    const variant = selectedVariant(detailProduct)
    const quantity = quantityFor(detailProduct)
    return <div className="website">
      <nav className="navbar"><a className="logo" href="/">ANTI<span>.</span></a><div className="nav-links"><a href="/">Home</a><a className="active" href="/#products">Products</a></div><a className="account-btn" href="/account">{session ? "My Account" : "Sign In"}</a></nav>
      <main className="detail-page">
        <a className="detail-back" href="/#products"><ArrowLeft size={15}/> Back to products</a>
        <div className="detail-layout">
          <div className="detail-gallery">
            <div className="detail-main-image">{detailProduct.image ? <img src={detailProduct.image} alt={detailProduct.name}/> : <span>ANTI EXCLUSIVE</span>}</div>
          </div>
          <section className="detail-info">
            <h1>{detailProduct.name}</h1>
            <div className="detail-status"><span className="status-dot"/>{variant && variant.stock > 0 ? 'Undetected' : 'Check availability'}</div>
            {variant && <div className="detail-price-line"><strong>${Number(variant.price).toFixed(2)}</strong><span className="stock-pill">{variant.stock} In Stock</span></div>}
            <label className="variant-label">Variant</label>
            <div className="variant-options">
              {detailProduct.variants.map(item => {
                const active = variant?.id === item.id
                return <button key={item.id} className={`variant-option ${active ? 'active' : ''}`} disabled={Number(item.stock) <= 0} onClick={() => chooseVariant(detailProduct, item)}>
                  <span><strong>{item.name}</strong><small>{item.stock > 0 ? `${item.stock} In Stock` : 'Out of Stock'}</small></span>
                  <b>${Number(item.price).toFixed(2)}</b>
                  {active && <Check className="variant-check" size={17}/>}
                </button>
              })}
            </div>
            <label className="variant-label quantity-label">Quantity</label>
            <div className="quantity-control">
              <button disabled={!variant || quantity <= 1} onClick={() => setQuantities(old => ({ ...old, [detailProduct.id]: Math.max(1, quantity - 1) }))}><Minus size={16}/></button>
              <span>{quantity}</span>
              <button disabled={!variant || quantity >= Number(variant.stock)} onClick={() => setQuantities(old => ({ ...old, [detailProduct.id]: Math.min(Number(variant.stock), quantity + 1) }))}><Plus size={16}/></button>
            </div>
            <div className="detail-actions">
              <button className="detail-add-cart" disabled={!variant || variant.stock < quantity} onClick={() => addToCart(detailProduct)}>Add to Cart <ShoppingCart size={17}/></button>
              <button className="detail-buy" disabled={!variant || variant.stock < quantity} onClick={() => setNotice('Checkout will be connected after the store backend is ready.')}>Buy Now <ChevronRight size={17}/></button>
            </div>
            {notice && <p className="cart-notice">{notice}</p>}
            <p className="detail-description">{detailProduct.description || 'Premium digital product.'}</p>
          </section>
        </div>
        <ReviewSection productName={detailProduct.name} session={session} />
      </main>
    </div>
  }

  return <div className="website">
    <nav className="navbar"><a className="logo" href="#">ANTI<span>.</span></a><div className="nav-links"><a className="active" href="/">Home</a><a href="#products">Products</a><a href="#status">Status</a><a href="#feedback">Feedback</a></div><a className="account-btn" href="/account">{session ? "My Account" : "Sign In"} {cartCount > 0 ? `· Cart ${cartCount}` : ""}</a></nav>
    <section className="hero"><div className="announcement">✦ PREMIUM DIGITAL PRODUCTS</div><h1>WELCOME TO <span>ANTI.</span></h1><p className="hero-description">Your destination for premium digital products.<br/>Simple purchases. Instant delivery.</p><div className="hero-buttons"><a href="#products" className="primary-btn">Explore Products →</a><a href="#feedback" className="secondary-btn">Customer Reviews</a></div><div className="stats"><div className="stat"><h2>24/7</h2><p>Support</p></div><div className="stat"><h2>FAST</h2><p>Delivery</p></div><div className="stat"><h2>100%</h2><p>Digital</p></div></div></section>
    <section className="products-section" id="products"><div className="section-heading"><span>OUR STORE</span><h2>Featured Products</h2><p>Explore our available digital products.</p></div>
      <div className="product-grid">{products.map(product => <button className="product-card store-product-card" key={product.id} onClick={() => openProduct(product)}>
        <div className={`product-image ${product.image ? 'has-image' : ''}`}>{product.image ? <img src={product.image} alt={product.name}/> : <span>ANTI EXCLUSIVE</span>}</div>
        <div className="product-info"><span className="available">{totalStock(product) > 0 ? `● ${totalStock(product)} AVAILABLE` : '● OUT OF STOCK'}</span><h3>{product.name}</h3><p>{product.description || 'Premium digital product.'}</p><div className="product-bottom"><strong>From ${Math.min(...product.variants.map(v => Number(v.price))).toFixed(2)}</strong><span className="view-product">View Product →</span></div></div>
      </button>)}</div>
    </section>
    <section className="bottom-section" id="status"><span>ANTI PLATFORM</span><h2>Always here when you need us.</h2><p>Premium digital products with convenient delivery.</p></section>
    <section id="feedback" style={{ maxWidth: 1100, margin: "0 auto", padding: "30px 24px 70px" }}><ReviewSection session={session} /></section>
    <footer><a className="logo" href="#">ANTI<span>.</span></a><p>© 2026 ANTI. All rights reserved.</p></footer>
    {notice && <div className="store-toast">{notice}</div>}
  </div>
}

export default function App() {
  const [products, setProducts] = useState(readSavedProducts)
  const [session, setSession] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  useEffect(() => {
    let alive = true
    supabase.auth.getSession().then(({ data, error }) => {
      if (!alive) return
      if (error) console.error('Could not load session:', error.message)
      setSession(data?.session || null)
      setAuthReady(true)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession))
    return () => { alive = false; listener.subscription.unsubscribe() }
  }, [])
  useEffect(() => {
    try { localStorage.setItem('anti-products', JSON.stringify(products)) }
    catch { alert('Could not save product changes. Try using a smaller image.') }
  }, [products])
  if (!authReady) return <div className="website" style={{padding:40,color:'#eee'}}>Loading ANTI...</div>
  if (window.location.pathname === '/account') return <Account session={session}/>
  return window.location.pathname.startsWith('/admin')
    ? <Admin products={products} setProducts={setProducts}/>
    : <Store products={products} session={session}/>
}