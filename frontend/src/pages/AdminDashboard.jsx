// frontend/src/pages/AdminDashboard.jsx
import React, { useEffect, useState } from 'react';
import { api, getToken } from '../api';
import { useNavigate } from 'react-router-dom';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);

  const [newProduct, setNewProduct] = useState({
    name: '',
    description: '',
    price: '',
    stock: '',
    category_id: '',
  });
  const [imageFile, setImageFile] = useState(null);

  // state untuk edit produk
  const [editProductId, setEditProductId] = useState('');
  const [editProduct, setEditProduct] = useState({
    name: '',
    description: '',
    price: '',
    stock: '',
    category_id: '',
    image_url: '',
  });
  const [editImageFile, setEditImageFile] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    if (!getToken()) {
      navigate('/login');
      return;
    }
    loadStats();
    loadCategories();
    loadProducts();
  }, []);

  const loadStats = async () => {
    try {
      const res = await api.get('/orders/stats');
      setStats(res.data);
    } catch (err) {
      console.error(err);
      alert('Hanya admin yang bisa mengakses halaman ini');
      navigate('/');
    }
  };

  const loadCategories = async () => {
    try {
      const res = await api.get('/products/categories');
      setCategories(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadProducts = async () => {
    try {
      const res = await api.get('/products');
      setProducts(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleChange = (e) => {
    setNewProduct({ ...newProduct, [e.target.name]: e.target.value });
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('name', newProduct.name);
      formData.append('description', newProduct.description);
      formData.append('price', parseInt(newProduct.price, 10));
      formData.append('stock', parseInt(newProduct.stock, 10));
      formData.append('category_id', newProduct.category_id);

      if (imageFile) {
        formData.append('image', imageFile);
      }

      await api.post('/products', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      alert('Produk berhasil ditambahkan');
      setNewProduct({
        name: '',
        description: '',
        price: '',
        stock: '',
        category_id: '',
      });
      setImageFile(null);
      loadStats();
      loadProducts();
    } catch (err) {
      console.error(err);
      alert('Gagal menambah produk (mungkin bukan admin)');
    }
  };

  // ---------- BAGIAN EDIT PRODUK ----------

  const handleSelectEditProduct = (e) => {
    const id = e.target.value;
    setEditProductId(id);
    setEditImageFile(null);

    const selected = products.find((p) => String(p.id) === String(id));
    if (selected) {
      setEditProduct({
        name: selected.name || '',
        description: selected.description || '',
        price: selected.price || '',
        stock: selected.stock || '',
        category_id: selected.category_id || '',
        image_url: selected.image_url || '',
      });
    } else {
      setEditProduct({
        name: '',
        description: '',
        price: '',
        stock: '',
        category_id: '',
        image_url: '',
      });
    }
  };

  const handleEditChange = (e) => {
    setEditProduct({ ...editProduct, [e.target.name]: e.target.value });
  };

  const handleUpdateProduct = async (e) => {
    e.preventDefault();
    if (!editProductId) {
      alert('Pilih produk yang akan diubah');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('name', editProduct.name);
      formData.append('description', editProduct.description);
      formData.append('price', parseInt(editProduct.price, 10));
      formData.append('stock', parseInt(editProduct.stock, 10));
      formData.append('category_id', editProduct.category_id);

      if (editImageFile) {
        formData.append('image', editImageFile);
      }

      await api.put(`/products/${editProductId}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      alert('Produk berhasil diperbarui');
      setEditImageFile(null);
      loadProducts();
      loadStats();
    } catch (err) {
      console.error(err);
      alert('Gagal mengubah produk');
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Admin console</h1>
        <p className="page-subtitle">
          Pantau performa penjualan dan kelola katalog parfum dari satu tempat.
        </p>
      </div>

      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Produk aktif</div>
            <div className="stat-value">{stats.total_products}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Order selesai</div>
            <div className="stat-value">{stats.total_orders}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total penjualan</div>
            <div className="stat-value">Rp {stats.total_sales}</div>
          </div>
        </div>
      )}

      {/* --------- FORM TAMBAH PRODUK BARU --------- */}
      <div className="card-soft" style={{ marginBottom: 20 }}>
        <h3 style={{ marginTop: 0, marginBottom: 12 }}>Tambah produk baru</h3>
        <form className="form" onSubmit={handleCreateProduct}>
          <div className="form-group">
            <label className="form-label">Nama produk</label>
            <input
              name="name"
              className="input"
              value={newProduct.name}
              onChange={handleChange}
              placeholder="Contoh: Midnight Amber"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Deskripsi</label>
            <textarea
              name="description"
              className="textarea"
              value={newProduct.description}
              onChange={handleChange}
              placeholder="Catat karakter wangi dan nuansa parfum."
            />
          </div>

          <div className="form-row">
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Harga</label>
              <input
                type="number"
                name="price"
                className="input"
                value={newProduct.price}
                onChange={handleChange}
                placeholder="300000"
                required
              />
            </div>
            <div className="form-group" style={{ width: 120 }}>
              <label className="form-label">Stok</label>
              <input
                type="number"
                name="stock"
                className="input"
                value={newProduct.stock}
                onChange={handleChange}
                placeholder="10"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Kategori</label>
            <select
              name="category_id"
              className="select"
              value={newProduct.category_id}
              onChange={handleChange}
              required
            >
              <option value="">Pilih kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Upload gambar botol parfum</label>
            <input
              type="file"
              accept="image/*"
              className="input-file"
              onChange={(e) => setImageFile(e.target.files[0] || null)}
            />
          </div>

          <div style={{ marginTop: 6 }}>
            <button type="submit" className="btn btn-primary">
              Simpan produk
            </button>
          </div>
        </form>
      </div>

      {/* --------- FORM UBAH PRODUK (DIV BERBEDA) --------- */}
      <div className="card-soft">
        <h3 style={{ marginTop: 0, marginBottom: 12 }}>Ubah data produk</h3>

        <form className="form" onSubmit={handleUpdateProduct}>
          <div className="form-group">
            <label className="form-label">Pilih produk</label>
            <select
              className="select"
              value={editProductId}
              onChange={handleSelectEditProduct}
            >
              <option value="">-- Pilih produk --</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {editProductId && (
            <>
              <div className="form-group">
                <label className="form-label">Nama produk</label>
                <input
                  name="name"
                  className="input"
                  value={editProduct.name}
                  onChange={handleEditChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Deskripsi</label>
                <textarea
                  name="description"
                  className="textarea"
                  value={editProduct.description}
                  onChange={handleEditChange}
                />
              </div>

              <div className="form-row">
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Harga</label>
                  <input
                    type="number"
                    name="price"
                    className="input"
                    value={editProduct.price}
                    onChange={handleEditChange}
                    required
                  />
                </div>
                <div className="form-group" style={{ width: 120 }}>
                  <label className="form-label">Stok</label>
                  <input
                    type="number"
                    name="stock"
                    className="input"
                    value={editProduct.stock}
                    onChange={handleEditChange}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Kategori</label>
                <select
                  name="category_id"
                  className="select"
                  value={editProduct.category_id}
                  onChange={handleEditChange}
                  required
                >
                  <option value="">Pilih kategori</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Gambar saat ini</label>
                {editProduct.image_url ? (
                  <img
                    src={`http://localhost:5000${editProduct.image_url}`}
                    alt={editProduct.name}
                    style={{
                      maxWidth: 160,
                      borderRadius: 12,
                      display: 'block',
                    }}
                  />
                ) : (
                  <span style={{ fontSize: 12, color: '#777' }}>
                    Belum ada gambar
                  </span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">
                  Upload gambar baru (opsional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  className="input-file"
                  onChange={(e) =>
                    setEditImageFile(e.target.files[0] || null)
                  }
                />
              </div>

              <div style={{ marginTop: 6 }}>
                <button type="submit" className="btn btn-primary">
                  Simpan perubahan
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
