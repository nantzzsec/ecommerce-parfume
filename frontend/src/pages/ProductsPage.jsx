import React, { useEffect, useState } from 'react';
import { api } from '../api';

// helper untuk format angka jadi 1.500.000
const formatRupiah = (value) =>
  new Intl.NumberFormat('id-ID').format(Number(value) || 0);

export default function ProductsPage() {
  const [categories, setCategories] = useState([]);
  const [selectedCat, setSelectedCat] = useState('');
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [loadingPay, setLoadingPay] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [selectedCat]);

  const fetchCategories = async () => {
    const res = await api.get('/products/categories');
    setCategories(res.data);
  };

  const fetchProducts = async () => {
    const res = await api.get('/products', {
      params: { category_id: selectedCat || undefined },
    });
    setProducts(res.data);
  };

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((p) => p.id === product.id);
      if (existing) {
        return prev.map((p) =>
          p.id === product.id ? { ...p, quantity: p.quantity + 1 } : p
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return alert('Keranjang kosong');

    setLoadingPay(true);
    try {
      const items = cart.map((item) => ({
        product_id: item.id,
        quantity: item.quantity,
      }));
      const res = await api.post('/orders', { items });
      const snapToken = res.data.snapToken;

      if (!window.snap) {
        alert('Midtrans Snap belum siap');
        setLoadingPay(false);
        return;
      }

      window.snap.pay(snapToken, {
        onSuccess: function () {
          alert('Pembayaran berhasil');
          setCart([]);
        },
        onPending: function () {
          alert('Pembayaran pending');
        },
        onError: function () {
          alert('Terjadi error pembayaran');
        },
        onClose: function () {
          console.log('Popup ditutup tanpa pembayaran');
        },
      });
    } catch (err) {
      console.error(err);
      alert('Gagal membuat transaksi');
    } finally {
      setLoadingPay(false);
    }
  };

  const total = cart.reduce((acc, c) => acc + c.price * c.quantity, 0);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Koleksi parfum pilihan</h1>
        <p className="page-subtitle">
          Temukan aroma yang sesuai dengan kepribadianmu. Tambahkan ke keranjang
          dan bayar dengan mudah.
        </p>
      </div>

      <div style={{ marginBottom: 14 }}>
        <label className="form-label" style={{ marginRight: 8 }}>
          Kategori
        </label>
        <select
          className="select"
          style={{ minWidth: 180 }}
          value={selectedCat}
          onChange={(e) => setSelectedCat(e.target.value)}
        >
          <option value="">Semua</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="products-layout">
        <div>
          <div className="products-grid">
            {products.map((p) => (
              <div key={p.id} className="product-card">
                {p.image_url && (
                  <img
                    src={`http://localhost:5000${p.image_url}`}
                    alt={p.name}
                    className="product-image"
                  />
                )}

                <div>
                  <div className="product-name">{p.name}</div>

                  {/* kategori kiri, stok kanan */}
                  <div className="product-meta-row">
                    <span className="product-category">
                      {p.category_name}
                    </span>
                    <span className="product-stock">Stok {p.stock}</span>
                  </div>

                  <div className="product-price">
                    Rp {formatRupiah(p.price)}
                  </div>
                </div>

                <button
                  className="btn btn-outline"
                  style={{ marginTop: 'auto' }}
                  onClick={() => addToCart(p)}
                >
                  Tambah ke keranjang
                </button>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="cart-card">
            <h3 style={{ marginTop: 0, marginBottom: 8 }}>Keranjang belanja</h3>
            {cart.length === 0 && (
              <p style={{ fontSize: 13, color: '#6c757d' }}>
                Belum ada parfum di keranjang.
              </p>
            )}
            {cart.map((item) => (
              <div key={item.id} className="cart-item">
                <span>
                  {item.name} × {item.quantity}
                </span>
                <span>
                  Rp {formatRupiah(item.price * item.quantity)}
                </span>
              </div>
            ))}
            <hr style={{ margin: '10px 0', borderColor: '#f1f3f5' }} />
            <div className="cart-total" style={{ marginBottom: 10 }}>
              Total: Rp {formatRupiah(total)}
            </div>
            <button
              className="btn btn-primary"
              onClick={handleCheckout}
              disabled={loadingPay || cart.length === 0}
            >
              {loadingPay ? 'Memproses...' : 'Bayar sekarang'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
