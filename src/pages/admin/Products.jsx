import { useEffect, useState } from "react";
import { listProducts, getProduct, getProductVariants } from "../../api/products";
import { createProduct, addBatch, setVariantAvailability, updateProduct, deleteProduct, updateBatchQuantity, deleteBatch } from "../../api/admin";

export default function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [batchTarget, setBatchTarget] = useState(null);
  const [manageTarget, setManageTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [sizesTarget, setSizesTarget] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const refresh = () => listProducts(true).then(setProducts);

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, []);

  const toggleActive = async (product) => {
    setTogglingId(product.id);
    try {
      await updateProduct(product.id, { isActive: !product.is_active });
      await refresh();
    } finally {
      setTogglingId(null);
    }
  };

  const removeProduct = async (product) => {
    if (!window.confirm(`Permanently remove "${product.name}" from the catalog? Past orders that included it are unaffected, but it will disappear everywhere else.`)) {
      return;
    }
    setDeletingId(product.id);
    try {
      await deleteProduct(product.id);
      await refresh();
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h2 className="font-display font-bold text-xl text-navy-900">Products</h2>
        <button
          onClick={() => setShowAddProduct(true)}
          className="bg-gold-500 text-navy-900 font-bold text-xs px-4 py-2 rounded-md"
        >
          + Add Product
        </button>
      </div>

      {loading ? (
        <p className="text-navy-900/70">Loading…</p>
      ) : (
        <div className="bg-white rounded-card shadow-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-navy-900/5 text-navy-900/70 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3">Product</th>
                <th className="text-left px-4 py-3">SKU</th>
                <th className="text-right px-4 py-3">Price</th>
                <th className="text-right px-4 py-3">Stock</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className={`border-t border-navy-900/5 ${!p.is_active ? "opacity-50" : ""}`}>
                  <td className="px-4 py-3 font-medium text-navy-900">{p.name}</td>
                  <td className="px-4 py-3 text-navy-900/70">{p.sku}</td>
                  <td className="px-4 py-3 text-right">₦{Number(p.unit_price).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right">{p.total_stock}</td>
                  <td className="px-4 py-3">
                    <span className={`text-[11px] font-bold uppercase tracking-wide px-2 py-1 rounded-full ${p.is_active ? "bg-green-500/15 text-green-700" : "bg-status-danger/15 text-status-danger"}`}>
                      {p.is_active ? "Active" : "Out of stock"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      onClick={() => setEditTarget(p)}
                      className="text-navy-800 font-semibold text-xs underline mr-3"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setSizesTarget(p)}
                      className="text-navy-800 font-semibold text-xs underline mr-3"
                    >
                      Sizes
                    </button>
                    <button
                      onClick={() => setBatchTarget(p)}
                      className="text-navy-800 font-semibold text-xs underline mr-3"
                    >
                      + Add Batch
                    </button>
                    <button
                      onClick={() => setManageTarget(p)}
                      className="text-navy-800 font-semibold text-xs underline mr-3"
                    >
                      Manage Batches
                    </button>
                    <button
                      disabled={togglingId === p.id}
                      onClick={() => toggleActive(p)}
                      className="text-status-danger font-semibold text-xs underline disabled:opacity-50 mr-3"
                    >
                      {p.is_active ? "Mark Out of Stock" : "Reactivate"}
                    </button>
                    <button
                      disabled={deletingId === p.id}
                      onClick={() => removeProduct(p)}
                      className="text-status-danger font-semibold text-xs underline disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showAddProduct && (
        <AddProductModal onClose={() => setShowAddProduct(false)} onSaved={refresh} />
      )}
      {editTarget && (
        <EditProductModal product={editTarget} onClose={() => setEditTarget(null)} onSaved={refresh} />
      )}
      {sizesTarget && (
        <SizesModal product={sizesTarget} onClose={() => setSizesTarget(null)} />
      )}
      {batchTarget && (
        <AddBatchModal product={batchTarget} onClose={() => setBatchTarget(null)} onSaved={refresh} />
      )}
      {manageTarget && (
        <ManageBatchesModal product={manageTarget} onClose={() => setManageTarget(null)} onSaved={refresh} />
      )}
    </div>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-navy-900/40 flex items-center justify-center p-6 z-50">
      <div className="bg-white rounded-card p-6 w-full max-w-sm">
        <h3 className="font-display font-bold text-lg text-navy-900 mb-4">{title}</h3>
        {children}
        <button onClick={onClose} className="text-xs text-navy-900/70 mt-3 underline">
          Cancel
        </button>
      </div>
    </div>
  );
}

// Per-size on/off. A size switched off shows shoppers "Not available — get in
// touch with the team to know when it will be" and can't be ordered.
function SizesModal({ product, onClose }) {
  const [variants, setVariants] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getProductVariants(product.id).then(setVariants).catch(() => setError("Couldn't load sizes."));
  }, [product.id]);

  const toggle = async (v) => {
    setBusyId(v.id);
    setError(null);
    try {
      const updated = await setVariantAvailability(product.id, v.id, !(v.is_available !== false));
      setVariants((list) => list.map((x) => (x.id === v.id ? { ...x, is_available: updated.is_available } : x)));
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't update this size.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Modal title={`${product.name} — sizes`} onClose={onClose}>
      <p className="text-xs text-navy-900/70 mb-3">
        Switch a size off when it isn't available. Shoppers will see "Not available — get in touch with the team to know when it will be."
      </p>
      {!variants && !error && <p className="text-sm text-navy-900/70">Loading…</p>}
      <div className="flex flex-col gap-2">
        {variants?.map((v) => {
          const on = v.is_available !== false;
          return (
            <div key={v.id} className="flex items-center justify-between border border-navy-900/10 rounded-md px-3 py-2">
              <div>
                <p className="font-semibold text-navy-900 text-sm">{v.size}</p>
                <p className={`text-[11px] font-bold uppercase tracking-wide ${on ? "text-green-700" : "text-status-danger"}`}>
                  {on ? "Available" : "Not available"}
                </p>
              </div>
              <button
                disabled={busyId === v.id}
                onClick={() => toggle(v)}
                className={`text-xs font-bold px-3 py-1.5 rounded-md disabled:opacity-50 ${
                  on ? "bg-status-danger text-white" : "bg-green-600 text-white"
                }`}
              >
                {busyId === v.id ? "…" : on ? "Turn off" : "Turn on"}
              </button>
            </div>
          );
        })}
      </div>
      {error && <p className="text-status-danger text-xs mt-2">{error}</p>}
    </Modal>
  );
}

function AddProductModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ name: "", sku: "", category: "Yoghurt", unitPrice: "" });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await createProduct({ ...form, unitPrice: Number(form.unitPrice) });
      onSaved();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't create product.");
      setSaving(false);
    }
  };

  return (
    <Modal title="Add Product" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <input required placeholder="Name (e.g. Strawberry Yoghurt)" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input required placeholder="SKU" className="input" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
        <input placeholder="Category" className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
        <input required type="number" min="0" step="0.01" placeholder="Unit price (₦)" className="input" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} />
        {error && <p className="text-status-danger text-xs">{error}</p>}
        <button disabled={saving} className="bg-navy-800 text-cream-50 font-bold text-sm py-2.5 rounded-md">
          {saving ? "Saving…" : "Save Product"}
        </button>
      </form>
    </Modal>
  );
}

function EditProductModal({ product, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: product.name,
    category: product.category || "",
    unitPrice: product.unit_price,
  });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await updateProduct(product.id, { ...form, unitPrice: Number(form.unitPrice) });
      onSaved();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't update product.");
      setSaving(false);
    }
  };

  return (
    <Modal title={`Edit — ${product.name}`} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <input required placeholder="Name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input placeholder="Category" className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
        <input required type="number" min="0" step="0.01" placeholder="Unit price (₦)" className="input" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} />
        {error && <p className="text-status-danger text-xs">{error}</p>}
        <button disabled={saving} className="bg-navy-800 text-cream-50 font-bold text-sm py-2.5 rounded-md">
          {saving ? "Saving…" : "Save Changes"}
        </button>
      </form>
    </Modal>
  );
}

function ManageBatchesModal({ product, onClose, onSaved }) {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState({}); // batchId -> input value while editing
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState(null);

  const load = () =>
    getProduct(product.id).then((data) => {
      setBatches(data.batches || []);
      const nextDrafts = {};
      (data.batches || []).forEach((b) => {
        nextDrafts[b.id] = b.quantity_on_hand;
      });
      setDrafts(nextDrafts);
    });

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const saveQuantity = async (batchId) => {
    setError(null);
    setSavingId(batchId);
    try {
      await updateBatchQuantity(product.id, batchId, Number(drafts[batchId]));
      await load();
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't update quantity.");
    } finally {
      setSavingId(null);
    }
  };

  const removeBatch = async (batchId, quantityOnHand) => {
    const warning =
      Number(quantityOnHand) > 0
        ? `This batch still has ${quantityOnHand} bottles in stock — deleting it removes that stock permanently. Continue?`
        : "Delete this batch? This can't be undone.";
    if (!window.confirm(warning)) return;
    setError(null);
    setSavingId(batchId);
    try {
      await deleteBatch(product.id, batchId);
      await load();
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't delete batch.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <Modal title={`Batches — ${product.name}`} onClose={onClose}>
      {loading ? (
        <p className="text-xs text-navy-900/70">Loading…</p>
      ) : batches.length === 0 ? (
        <p className="text-xs text-navy-900/70">No batches yet — use "Add Batch" first.</p>
      ) : (
        <div className="flex flex-col gap-3 max-h-80 overflow-y-auto">
          {batches.map((b) => (
            <div key={b.id} className="border border-navy-900/10 rounded-md p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-navy-900">{b.batch_number}</span>
                <span className="text-[10px] text-navy-900/40">
                  Expires {new Date(b.expiry_date).toLocaleDateString()}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  className="input flex-1"
                  value={drafts[b.id] ?? ""}
                  onChange={(e) => setDrafts({ ...drafts, [b.id]: e.target.value })}
                />
                <button
                  disabled={savingId === b.id}
                  onClick={() => saveQuantity(b.id)}
                  className="bg-navy-800 text-cream-50 text-xs font-bold px-3 py-2 rounded-md disabled:opacity-50"
                >
                  Save
                </button>
                <button
                  disabled={savingId === b.id}
                  onClick={() => removeBatch(b.id, b.quantity_on_hand)}
                  title="Delete batch"
                  className="text-status-danger font-semibold text-xs underline disabled:opacity-30"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {error && <p className="text-status-danger text-xs mt-3">{error}</p>}
    </Modal>
  );
}

function AddBatchModal({ product, onClose, onSaved }) {
  const [form, setForm] = useState({ batchNumber: "", quantity: "", expiryDate: "" });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await addBatch(product.id, { ...form, quantity: Number(form.quantity) });
      onSaved();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't add batch.");
      setSaving(false);
    }
  };

  return (
    <Modal title={`Add Batch — ${product.name}`} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <input required placeholder="Batch number" className="input" value={form.batchNumber} onChange={(e) => setForm({ ...form, batchNumber: e.target.value })} />
        <input required type="number" min="1" placeholder="Quantity" className="input" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
        <label className="text-xs font-semibold text-navy-900/70 -mb-2">Expiry date</label>
        <input required type="date" className="input" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
        {error && <p className="text-status-danger text-xs">{error}</p>}
        <button disabled={saving} className="bg-navy-800 text-cream-50 font-bold text-sm py-2.5 rounded-md">
          {saving ? "Saving…" : "Add Batch"}
        </button>
      </form>
    </Modal>
  );
}
