import { useNavigate, useParams } from "react-router-dom";
import { Clock, Heart, Package, Pencil, ShoppingBag, Truck } from "lucide-react";
import { PRODUCTS } from "../data/products";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useToast } from "../context/ToastContext";
import { formatRs } from "../lib/cn";

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addProduct } = useCart();
  const { has, toggle } = useWishlist();
  const { toast } = useToast();
  const product = PRODUCTS.find((p) => p.id === id);
  const saved = product ? has(product.id) : false;

  if (!product) {
    return <p className="py-20 text-center font-semibold text-muted">Product not found</p>;
  }

  const handleAdd = async () => {
    if (product.customizable) {
      navigate("/customize");
      return;
    }
    await addProduct({
      productId: product.id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl,
    });
    toast(`${product.name} has been added to your cart.`);
  };

  const handleWishlist = () => {
    const nowSaved = toggle(product.id);
    toast(
      nowSaved
        ? `${product.name} has been added to your wishlist.`
        : `${product.name} has been removed from your wishlist.`,
    );
  };

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <img
        src={product.imageUrl}
        alt={product.name}
        className="h-72 w-full rounded-3xl object-cover md:h-[420px]"
      />
      <div>
        <div className="mb-3 flex flex-wrap gap-2">
          <span className="rounded-md bg-gold/20 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-gold">
            {product.category}
          </span>
          {product.customizable && (
            <span className="rounded-md bg-primary/15 px-2.5 py-1 text-[11px] font-semibold text-primary">
              Customizable
            </span>
          )}
        </div>
        <h1 className="mb-2 text-[26px] font-bold text-ink">{product.name}</h1>
        <p className="mb-4 text-[26px] font-bold text-primary">{formatRs(product.price)}</p>
        <p className="mb-6 text-[15px] leading-6 text-muted">{product.description}</p>

        <div className="mb-8 space-y-3 rounded-[14px] border border-border bg-surface p-4">
          {[
            { icon: Truck, label: "Shipping", value: "Rs 200 flat rate" },
            { icon: Clock, label: "Delivery", value: "2-3 business days" },
            { icon: Package, label: "Packaging", value: "Signature gift wrapping" },
          ].map((info) => (
            <div key={info.label} className="flex items-center gap-2.5 text-[13px]">
              <info.icon size={14} className="text-gold" />
              <span className="w-20 text-muted">{info.label}</span>
              <span className="font-medium text-ink">{info.value}</span>
            </div>
          ))}
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleAdd}
            className="flex flex-1 items-center justify-center gap-2.5 rounded-xl bg-primary py-4 text-base font-bold text-white"
          >
            {product.customizable ? <Pencil size={18} /> : <ShoppingBag size={18} />}
            {product.customizable ? "Customize This Gift" : "Add to Cart"}
          </button>
          <button
            type="button"
            onClick={handleWishlist}
            className="flex items-center justify-center rounded-xl border border-border px-4 text-primary"
            aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
          >
            <Heart size={20} className={saved ? "fill-primary text-primary" : ""} />
          </button>
        </div>
      </div>
    </div>
  );
}
