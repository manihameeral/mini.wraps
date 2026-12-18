import { useNavigate } from "react-router-dom";
import { ArrowLeft, Heart, ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useToast } from "../context/ToastContext";
import { AddToCartButton } from "../components/AddToCartButton";
import { ProductCard } from "../components/ProductCard";
import { formatRs } from "../lib/cn";

export default function WishlistPage() {
  const navigate = useNavigate();
  const { items, remove } = useWishlist();
  const { addProduct } = useCart();
  const { toast } = useToast();

  const handleAddToCart = async (product: (typeof items)[number]) => {
    await addProduct({
      productId: product.id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl,
    });
    toast("Added to cart");
  };

  const header = (
    <div className="mb-1 flex items-center gap-2">
      <button type="button" onClick={() => navigate(-1)} className="p-1 text-ink" aria-label="Back">
        <ArrowLeft size={22} />
      </button>
      <h1 className="text-lg font-bold text-ink">Wishlist</h1>
    </div>
  );

  if (items.length === 0) {
    return (
      <div>
        {header}
        <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
          <Heart size={52} className="text-muted" />
          <p className="mt-4 text-lg font-semibold text-ink">Your wishlist is empty</p>
          <p className="mt-1.5 text-sm text-muted">Tap the heart on a gift to save it for later</p>
          <button
            type="button"
            onClick={() => navigate("/shop")}
            className="mt-6 rounded-xl bg-accent px-7 py-3.5 text-sm font-bold text-white"
          >
            Browse Gifts
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {header}
      <p className="mb-5 text-sm text-muted">
        {items.length} {items.length === 1 ? "gift" : "gifts"} saved
      </p>
      <div className="stage-focus grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {items.map((product) => (
          <div key={product.id} className="stage-card flex flex-col">
            <ProductCard product={product} />
            <div className="mt-2 flex gap-2">
              <AddToCartButton
                onAdd={() => handleAddToCart(product)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent py-2 text-[12px] font-bold text-white"
              >
                <ShoppingBag size={13} />
                {formatRs(product.price)}
              </AddToCartButton>
              <button
                type="button"
                onClick={() => {
                  remove(product.id);
                  toast(`${product.name} has been removed from your wishlist.`);
                }}
                className="rounded-xl border border-border px-3 text-[12px] font-medium text-muted"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
