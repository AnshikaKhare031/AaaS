"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { reviewCart } from "@/lib/catalog-review";
import { useCart } from "@/hooks/useCart";
import { calculateShipping, SHIPPING_FREE_THRESHOLD, SHIPPING_FLAT_CHARGE } from "@/lib/shipping";
import { ShieldCheck, Truck } from "lucide-react";

interface CartSummaryProps {
  showCheckoutButton?: boolean;
}

export default function CartSummary({ showCheckoutButton = true }: CartSummaryProps) {
  const { cart, cartSubtotal, refreshProducts } = useCart();
  const router = useRouter();
  const [checking, setChecking] = React.useState(false);
  const [notice, setNotice] = React.useState("");
  const latest = React.useRef(cart);
  React.useEffect(() => {
    latest.current = cart;
    return () => { latest.current = []; };
  }, [cart]);

  async function checkCart() {
    if (checking || !cart.length) return;
    setChecking(true);
    setNotice("");
    try {
      const ids = [...new Set(cart.map(line => line.product.id))];
      const batches = [];
      for (let index = 0; index < ids.length; index += 50) {
        const query = new URLSearchParams();
        ids.slice(index, index + 50).forEach(id => query.append("id", id));
        const response = await fetch("/api/cart/catalog?" + query, {
          cache: "no-store", signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) throw new Error("Unavailable");
        batches.push(await response.json());
      }
      if (latest.current !== cart) {
        setNotice("Your bag changed. Please review it and try again.");
        return;
      }
      const { items, changed, unavailable } = reviewCart(cart, batches.flat());
      refreshProducts(cart, items);
      if (unavailable.length || changed.length) {
        setNotice([
          unavailable.length ? "Please remove unavailable items from your bag — " + unavailable.join(", ") + "." : "",
          changed.length ? "Prices changed for " + changed.join(", ") + ". Review the new total before continuing." : "",
        ].filter(Boolean).join(" "));
        return;
      }
      router.push("/checkout");
    } catch {
      setNotice("We couldn’t check your bag. Please try again. Your items are still saved.");
    } finally {
      setChecking(false);
    }
  }
  
  const shipping = calculateShipping(cartSubtotal);
  const total = cartSubtotal + shipping;

  return (
    <div className="bg-[#FFF9F2] border border-[#D9C4B0] p-6 md:p-8 space-y-6 shadow-xs font-sans">
      <h3 className="font-serif text-xl sm:text-2xl tracking-tight text-[#541B1B] border-b border-[#D9C4B0]/70 pb-4 font-normal">
        Order Summary
      </h3>

      <div className="space-y-4 text-xs sm:text-sm">
        <div className="flex justify-between items-center text-[#3B241C]">
          <span>Subtotal</span>
          <span className="font-medium text-[#541B1B]">
            ₹{cartSubtotal.toLocaleString("en-IN")}
          </span>
        </div>
        
        <div className="flex flex-col gap-1">
          <div className="flex justify-between items-center text-[#3B241C]">
            <span>Shipping</span>
            <span className="text-[#541B1B] font-medium">
              {shipping === 0 ? "Complimentary" : `₹${shipping}`}
            </span>
          </div>
          <p className="text-[11px] text-[#8B454B] leading-normal font-light">
            {shipping === 0 
              ? `Complimentary shipping on orders of ₹${SHIPPING_FREE_THRESHOLD} or more.`
              : `Flat ₹${SHIPPING_FLAT_CHARGE} delivery charge applies to orders below ₹${SHIPPING_FREE_THRESHOLD}.`
            }
          </p>
        </div>

        <div className="border-t border-[#D9C4B0]/70 pt-4 flex justify-between items-end">
          <span className="font-serif text-lg font-medium text-[#541B1B]">Total</span>
          <div className="text-right">
            <span className="font-serif text-2xl font-normal text-[#541B1B]">
              ₹{total.toLocaleString("en-IN")}
            </span>
            <p className="text-[10px] uppercase tracking-wider text-[#8B454B]/80 mt-0.5">All taxes included</p>
          </div>
        </div>
      </div>

      {showCheckoutButton && (
        <>
        {notice && <p role="alert" className="text-sm text-[#8B454B]">{notice}</p>}
        <button
          type="button" disabled={checking} onClick={checkCart}
          className="w-full block text-center py-4 bg-[#541B1B] hover:bg-[#722F37] text-[#FFF9F2] font-medium uppercase tracking-[0.2em] text-xs transition-colors duration-200 shadow-xs cursor-pointer"
        >
          {checking ? "Checking bag…" : "Proceed to Checkout"}
        </button>
        </>
      )}

      {/* Trust guarantees */}
      <div className="pt-2 border-t border-[#D9C4B0]/50 space-y-2 text-[11px] text-[#8B454B] font-light">
        <div className="flex items-center gap-2">
          <ShieldCheck size={14} className="text-[#52734D]" />
          <span>Encrypted Razorpay payment</span>
        </div>
        <div className="flex items-center gap-2">
          <Truck size={14} className="text-[#8B454B]" />
          <span>Carefully packed with handwritten note</span>
        </div>
      </div>
    </div>
  );
}
