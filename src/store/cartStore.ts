import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { supabase } from '../lib/supabase';
import { CartItem, Product, ProductVariant } from '../types/database';

export interface GuestCartEntry {
  product_id: string;
  variant_id: string;
  quantity: number;
  product?: Product;
  variant?: ProductVariant;
}

function isRlsOrPermissionError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const msg = (err.message || '').toLowerCase();
  return (
    err.code === '42501' ||
    msg.includes('row-level security') ||
    msg.includes('permission denied')
  );
}

interface CartState {
  guestItems: GuestCartEntry[];
  dbItems: CartItem[];
  wishlistProductIds: string[];
  recentlyViewedIds: string[];
  cartRlsBlocked: boolean;
  isLoading: boolean;

  // Actions
  addRecentlyViewed: (productId: string) => void;
  fetchDbCart: (userId: string) => Promise<void>;
  fetchWishlist: (userId: string) => Promise<void>;
  mergeGuestCartToDb: (userId: string) => Promise<void>;
  addItem: (params: {
    userId: string | null;
    isVerified: boolean;
    product: Product;
    variant: ProductVariant;
    quantity: number;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateQuantity: (params: {
    userId: string | null;
    isVerified: boolean;
    itemIdOrVariantId: string;
    quantity: number;
  }) => Promise<void>;
  removeItem: (params: {
    userId: string | null;
    itemIdOrVariantId: string;
  }) => Promise<void>;
  toggleWishlist: (userId: string | null, productId: string) => Promise<{ ok: boolean; added?: boolean; error?: string }>;
  clearLocalState: () => void;
  clearDbCartLocal: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      guestItems: [],
      dbItems: [],
      wishlistProductIds: [],
      recentlyViewedIds: [],
      cartRlsBlocked: false,
      isLoading: false,

      addRecentlyViewed: (productId) => {
        const current = get().recentlyViewedIds.filter((id) => id !== productId);
        set({ recentlyViewedIds: [productId, ...current].slice(0, 10) });
      },

      fetchDbCart: async (userId) => {
        set({ isLoading: true });
        try {
          const { data: cart } = await supabase
            .from('carts')
            .select('id')
            .eq('user_id', userId)
            .maybeSingle();

          if (!cart) {
            set({ dbItems: [], isLoading: false });
            return;
          }

          const { data: items, error } = await supabase
            .from('cart_items')
            .select(`
              id, cart_id, product_id, variant_id, quantity,
              product:products(*, product_images(*)),
              variant:product_variants(*)
            `)
            .eq('cart_id', cart.id)
            .order('created_at', { ascending: true });

          if (!error && items) {
            set({ dbItems: items as unknown as CartItem[] });
          }
        } finally {
          set({ isLoading: false });
        }
      },

      fetchWishlist: async (userId) => {
        const { data, error } = await supabase
          .from('wishlists')
          .select('product_id')
          .eq('user_id', userId);
        if (!error && data) {
          set({ wishlistProductIds: data.map((w) => w.product_id) });
        }
      },

      mergeGuestCartToDb: async (userId) => {
        const guest = get().guestItems;
        if (guest.length > 0) {
          const payload = guest.map((g) => ({
            product_id: g.product_id,
            variant_id: g.variant_id,
            quantity: g.quantity,
          }));
          const { error } = await supabase.rpc('merge_guest_cart', { p_items: payload });
          await get().fetchDbCart(userId);
          // Only clear local guestItems if DB cart actually persisted items
          if (!error && get().dbItems.length > 0) {
            set({ guestItems: [], cartRlsBlocked: false });
          } else if (error) {
            set({ cartRlsBlocked: isRlsOrPermissionError(error) });
          }
          return;
        }
        await get().fetchDbCart(userId);
      },

      addItem: async ({ userId, isVerified, product, variant, quantity }) => {
        if (variant.stock < quantity) {
          return { ok: false, error: `Only ${variant.stock} left in stock.` };
        }

        const addToLocalFallback = () => {
          const existing = get().guestItems.find(
            (i) => i.product_id === product.id && i.variant_id === variant.id
          );
          if (existing) {
            const newQty = Math.min(20, existing.quantity + quantity);
            if (newQty > variant.stock) {
              return { ok: false, error: `Only ${variant.stock} available in stock.` };
            }
            set({
              guestItems: get().guestItems.map((i) =>
                i.variant_id === variant.id ? { ...i, quantity: newQty, product, variant } : i
              ),
            });
          } else {
            set({
              guestItems: [
                ...get().guestItems,
                { product_id: product.id, variant_id: variant.id, quantity, product, variant },
              ],
            });
          }
          return { ok: true };
        };

        // Guest user -> store in localStorage
        if (!userId) {
          return addToLocalFallback();
        }

        // Logged-in but unverified -> block
        if (!isVerified) {
          return {
            ok: false,
            error: 'Please verify your email address before adding items to your cart.',
          };
        }

        // Ensure cart row exists
        let { data: cart, error: cartFetchErr } = await supabase
          .from('carts')
          .select('id')
          .eq('user_id', userId)
          .maybeSingle();

        if (cartFetchErr && isRlsOrPermissionError(cartFetchErr)) {
          set({ cartRlsBlocked: true });
          return addToLocalFallback();
        }

        if (!cart) {
          const { data: newCart, error: cartErr } = await supabase
            .from('carts')
            .insert({ user_id: userId })
            .select('id')
            .single();
          if (cartErr) {
            if (isRlsOrPermissionError(cartErr)) {
              set({ cartRlsBlocked: true });
              return addToLocalFallback();
            }
            return { ok: false, error: cartErr.message };
          }
          cart = newCart;
        }

        const existingDb = get().dbItems.find((i) => i.variant_id === variant.id);
        if (existingDb) {
          const newQty = Math.min(20, existingDb.quantity + quantity);
          if (newQty > variant.stock) {
            return { ok: false, error: `Only ${variant.stock} available in stock.` };
          }
          const { error } = await supabase
            .from('cart_items')
            .update({ quantity: newQty })
            .eq('id', existingDb.id);
          if (error) {
            if (isRlsOrPermissionError(error)) {
              set({ cartRlsBlocked: true });
              return addToLocalFallback();
            }
            return { ok: false, error: error.message };
          }
        } else {
          const { error } = await supabase.from('cart_items').insert({
            cart_id: cart.id,
            product_id: product.id,
            variant_id: variant.id,
            quantity,
          });
          if (error) {
            if (isRlsOrPermissionError(error)) {
              set({ cartRlsBlocked: true });
              return addToLocalFallback();
            }
            return { ok: false, error: error.message };
          }
        }

        set({ cartRlsBlocked: false });
        await get().fetchDbCart(userId);
        return { ok: true };
      },

      updateQuantity: async ({ userId, isVerified, itemIdOrVariantId, quantity }) => {
        if (quantity <= 0) {
          await get().removeItem({ userId, itemIdOrVariantId });
          return;
        }
        const isLocalEntry =
          !userId || get().guestItems.some((i) => i.variant_id === itemIdOrVariantId);

        if (isLocalEntry) {
          set({
            guestItems: get().guestItems.map((i) =>
              i.variant_id === itemIdOrVariantId ? { ...i, quantity: Math.min(20, quantity) } : i
            ),
          });
          if (!userId) return;
        }
        if (!userId || !isVerified) return;

        const isDbRow = get().dbItems.some((i) => i.id === itemIdOrVariantId);
        if (!isDbRow) return;

        await supabase
          .from('cart_items')
          .update({ quantity: Math.min(20, quantity) })
          .eq('id', itemIdOrVariantId);
        await get().fetchDbCart(userId);
      },

      removeItem: async ({ userId, itemIdOrVariantId }) => {
        if (!userId || get().guestItems.some((i) => i.variant_id === itemIdOrVariantId)) {
          set({
            guestItems: get().guestItems.filter((i) => i.variant_id !== itemIdOrVariantId),
          });
          if (!userId) return;
        }
        const isDbRow = get().dbItems.some((i) => i.id === itemIdOrVariantId);
        if (!isDbRow) return;

        await supabase.from('cart_items').delete().eq('id', itemIdOrVariantId);
        await get().fetchDbCart(userId);
      },

      toggleWishlist: async (userId, productId) => {
        if (!userId) {
          return { ok: false, error: 'Please sign in to save items to your wishlist.' };
        }
        const exists = get().wishlistProductIds.includes(productId);
        if (exists) {
          const { error } = await supabase
            .from('wishlists')
            .delete()
            .eq('user_id', userId)
            .eq('product_id', productId);
          if (error) return { ok: false, error: error.message };
          set({ wishlistProductIds: get().wishlistProductIds.filter((id) => id !== productId) });
          return { ok: true, added: false };
        } else {
          const { error } = await supabase
            .from('wishlists')
            .insert({ user_id: userId, product_id: productId });
          if (error) return { ok: false, error: error.message };
          set({ wishlistProductIds: [...get().wishlistProductIds, productId] });
          return { ok: true, added: true };
        }
      },

      clearLocalState: () => set({ dbItems: [], wishlistProductIds: [], cartRlsBlocked: false }),
      clearDbCartLocal: () => set({ dbItems: [], cartRlsBlocked: false }),
    }),
    {
      name: 'aarambh-cart-storage',
      partialize: (state) => ({
        guestItems: state.guestItems,
        recentlyViewedIds: state.recentlyViewedIds,
      }),
    }
  )
);
