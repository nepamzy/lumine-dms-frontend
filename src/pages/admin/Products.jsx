import { useState } from "react";
import { createProduct, deleteProduct, setVariantAvailability, updateProduct } from "../../api/admin";
import { getProductVariants, listProducts } from "../../api/products";
import useAction from "../../hooks/useAction";
import useLoad from "../../hooks/useLoad";
import { apiErrorMessage } from "../../utils/apiError";
import { byFlavour, bySize, flavourOf, prettyName, sizeLabel } from "../../utils/flavours";
import { naira } from "../../utils/naira";
import { Button, EmptyState, Field, Icon, Modal, Notice, SectionTitle, Switch, useToast } from "../../components/ui";
import Bottle from "../../components/shop/Bottle";
import Loaded from "../../components/dash/Loaded";
import ConfirmAction from "../../components/admin/ConfirmAction";
import PriceModal from "../../components/admin/PriceModal";
import StockModal from "../../components/admin/StockModal";

const LOW = 50; // same line the overview uses

export default function Products() {
  const toast = useToast();
  const products = useLoad(() => listProducts(true));
  const [open, setOpen] = useState(null); // { what: add | edit | stock | delete, product }
  const close = () => setOpen(null);

  return (
    <section>
      <SectionTitle title="Products" actions={<Button variant="outline" icon="plus" onClick={() => setOpen({ what: "add" })}>Add a product</Button>}>
        Tap Prices to change what a pack costs. Switch a size off when you've run out, and shoppers can ask when it's back.
      </SectionTitle>
      <Loaded from={products} rowClass="h-[340px]" empty={<EmptyState icon="package" title="No products yet" action={<Button onClick={() => setOpen({ what: "add" })}>Add a product</Button>} />}>
        {(list) => (
          <ul className="flex flex-col gap-5">
            {[...list].sort(byFlavour).map((p) => <Product key={p.id} product={p} onOpen={(what) => setOpen({ what, product: p })} reload={products.reload} />)}
          </ul>
        )}
      </Loaded>

      {(open?.what === "add" || open?.what === "edit") && <ProductForm product={open.product} onSaved={products.reload} onClose={close} />}
      {open?.what === "stock" && <StockModal product={open.product} onChanged={products.reload} onClose={close} />}
      {open?.what === "delete" && (
        <ConfirmAction
          title={`Delete ${prettyName(open.product.name)}?`}
          confirmLabel="Delete product"
          danger
          onConfirm={async () => {
            await deleteProduct(open.product.id);
            await products.reload();
            toast(`${prettyName(open.product.name)} was deleted`);
          }}
          onClose={close}
        >
          It leaves the shop for good, and you can't bring it back from here. Orders that already have it don't change. To take it out of the shop for a while, use its switch instead.
        </ConfirmAction>
      )}
    </section>
  );
}

function Product({ product, onOpen, reload }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [pricing, setPricing] = useState(false);
  const sizes = useLoad(() => getProductVariants(product.id), [product.id]);
  const name = prettyName(product.name);
  const on = product.is_active;
  const stock = Number(product.total_stock);

  const toggle = async (next) => {
    setBusy(true);
    try {
      await updateProduct(product.id, { isActive: next });
      await reload();
      toast(next ? `${name} is back in the shop` : `${name} is out of the shop`);
    } catch (err) {
      toast(apiErrorMessage(err, "Couldn't change this. Please try again."), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="panel overflow-hidden sm:grid sm:grid-cols-[11rem_minmax(0,1fr)]">
      <div className={`flex items-end justify-center pt-5 max-sm:h-40 ${on ? "" : "grayscale opacity-60"}`} style={{ background: flavourOf(product.name).tint }}>
        <span className="sm:hidden"><Bottle name={product.name} size="50cl" cm="6.4px" alt="" /></span>
        <span className="max-sm:hidden mb-7"><Bottle name={product.name} size="50cl" cm="14px" alt="" /></span>
      </div>
      <div className="p-4 sm:p-5 min-w-0">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-xl leading-tight break-words">{name}</h3>
            <p className={`text-[15px] mt-0.5 ${stock < LOW ? "text-status-danger font-semibold" : "text-navy-900/70"}`}>{stock.toLocaleString()} bottles in stock</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[15px] font-semibold">{on ? "In the shop" : "Out of the shop"}</span>
            <Switch on={on} busy={busy} onChange={toggle} label={`${name} in the shop`} />
          </div>
        </div>

        <div className="mt-3">
          <Loaded from={sizes} rows={1} rowClass="h-36" empty={<Notice tone="warning">This product has no sizes yet, so shoppers can't see it. Sizes can't be added from this page yet.</Notice>}>
            {(list) => (
              <>
                <ul className="divide-y divide-frost-200 border-y border-frost-200">
                  {[...list].sort(bySize).map((v) => <Size key={v.id} variant={v} product={product} setSizes={sizes.setData} />)}
                </ul>
                <Steps variants={[...list].sort(bySize)} />
              </>
            )}
          </Loaded>
        </div>

        <div className="mt-3 flex flex-wrap gap-2.5">
          {sizes.data?.length > 0 && <Button size="sm" variant="outline" icon="tag" className="!min-h-[44px]" onClick={() => setPricing(true)}>Prices</Button>}
          <Button size="sm" variant="outline" icon="stack" className="!min-h-[44px]" onClick={() => onOpen("stock")}>Stock</Button>
          <Button size="sm" variant="outline" icon="pencil-simple" className="!min-h-[44px]" onClick={() => onOpen("edit")}>Edit</Button>
          <Button size="sm" variant="ghost" icon="trash" className="!min-h-[44px] !text-status-danger hover:!bg-status-danger-soft" onClick={() => onOpen("delete")}>Delete</Button>
        </div>
      </div>
      {pricing && <PriceModal product={product} sizes={sizes.data} onSaved={sizes.setData} onClose={() => setPricing(false)} />}
    </li>
  );
}

function Size({ variant, product, setSizes }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const on = variant.is_available !== false;
  const what = `${prettyName(product.name)} ${sizeLabel(variant.size)}`;
  const price = Number(variant.packPrice ?? variant.pack_price);

  const toggle = async (next) => {
    setBusy(true);
    try {
      const saved = await setVariantAvailability(product.id, variant.id, next);
      setSizes((list) => list.map((x) => (x.id === variant.id ? { ...x, is_available: saved.is_available } : x)));
      toast(next ? `${what} is available again` : `${what} now shows as not available`);
    } catch (err) {
      toast(apiErrorMessage(err, "Couldn't change this size. Please try again."), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="flex items-center gap-4 py-2 sm:py-1.5">
      <span className="font-bold w-14 sm:w-16">{sizeLabel(variant.size)}</span>
      <span className="flex-1 min-w-0 sm:flex sm:items-baseline sm:justify-between sm:gap-4">
        <span className={`block whitespace-nowrap ${on ? "" : "text-navy-900/70"}`}>
          {price > 0 && <><span className="price text-lg">{naira(price)}</span> <span className="text-[15px] text-navy-900/70">a pack</span></>}
        </span>
        <span className={`block text-sm font-semibold ${on ? "text-status-success" : "text-status-danger"}`}>{on ? "Available" : "Not available"}</span>
      </span>
      <Switch on={on} busy={busy} onChange={toggle} label={`${what} available`} />
    </li>
  );
}

// What distributors pay, which depends on how many packs they order at once.
function Steps({ variants }) {
  const withSteps = variants.filter((v) => v.priceTiers?.length);
  if (!withSteps.length) return null;
  const steps = [...withSteps[0].priceTiers].sort((a, b) => Number(a.min_qty) - Number(b.min_qty));
  const priceAt = (v, step) => v.priceTiers.find((t) => Number(t.min_qty) === Number(step.min_qty))?.price;
  return (
    <details className="group border-b border-frost-200">
      <summary className="flex items-center gap-2 font-semibold text-[15px] text-navy-700 min-h-[48px] cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <Icon name="caret-right" size={17} className="transition-transform group-open:rotate-90" /> What distributors pay
      </summary>
      <div className="scroll-x pb-4">
        <table className="w-full text-[15px]">
          <thead>
            <tr className="text-sm text-navy-900/70">
              <th scope="col" className="text-left font-semibold py-1.5 pr-3">Packs in one order</th>
              {withSteps.map((v) => <th key={v.id} scope="col" className="text-right font-semibold py-1.5 pl-3">{sizeLabel(v.size)}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-frost-200 border-t border-frost-200">
            {steps.map((s) => (
              <tr key={s.min_qty}>
                <th scope="row" className="text-left font-normal py-2 pr-3 whitespace-nowrap">From {Number(s.min_qty)}</th>
                {withSteps.map((v) => <td key={v.id} className="price text-right pl-3">{priceAt(v, s) ? naira(priceAt(v, s)) : ""}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function ProductForm({ product, onSaved, onClose }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: product?.name || "", sku: product?.sku || "", category: product ? product.category || "" : "Yoghurt" });
  const { busy, error, run } = useAction();
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    const name = form.name.trim();
    const ok = await run(async () => {
      if (product) await updateProduct(product.id, { name, category: form.category.trim() });
      // The server asks for a price here but never charges it: what people pay
      // is set on each size, under Prices.
      else await createProduct({ name, sku: form.sku.trim(), category: form.category.trim(), unitPrice: 0 });
      await onSaved();
    }, "Couldn't save this product. Please try again.");
    if (!ok) return;
    toast(product ? "Changes saved" : `${prettyName(name)} was added`);
    onClose();
  };

  return (
    <Modal
      title={product ? `Edit ${prettyName(product.name)}` : "Add a product"}
      onClose={onClose}
      dismissible={!busy}
      footer={<Button full type="submit" form="product-form" loading={busy}>{product ? "Save changes" : "Add product"}</Button>}
    >
      <form id="product-form" onSubmit={submit} className="flex flex-col gap-4">
        {!product && <Notice>A new product stays hidden from shoppers until its sizes are set up, and that can't be done from this page yet.</Notice>}
        <Field label="Name" hint="The bottle picture and colours follow the name: Full Cream, Lite or Sugar Free.">
          {(p) => <input {...p} required value={form.name} onChange={set("name")} className="input" autoComplete="off" />}
        </Field>
        {!product && (
          <Field label="Product code" hint="Your own short code, for example FC. No two products can share one.">
            {(p) => <input {...p} required value={form.sku} onChange={set("sku")} className="input" autoComplete="off" />}
          </Field>
        )}
        <Field label="Category" optional>{(p) => <input {...p} value={form.category} onChange={set("category")} className="input" autoComplete="off" />}</Field>
        {error && <Notice tone="danger">{error}</Notice>}
      </form>
    </Modal>
  );
}
