import type {
  CartItem,
  CustomBulkRequest,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  ProductCategory,
  ProductReview,
  SellerApplication,
  UserProfile,
} from '../types';
import { generateId, loadDatabase, saveDatabase } from './mockDb';
import { getSupabaseClient } from './supabaseClient';

export interface ProductFilter {
  search?: string;
  category?: ProductCategory | 'All';
  maxPrice?: number;
  sort?: 'newest' | 'price_asc' | 'price_desc';
  featuredOnly?: boolean;
  innovativeOnly?: boolean;
  includeUnapproved?: boolean;
}

export interface DbProductRow {
  id: string;
  seller_id: string | null;
  seller_name: string;
  shop_name: string;
  name: string;
  name_bn: string | null;
  category: ProductCategory;
  description: string;
  description_bn: string | null;
  price_bdt: number;
  stock: number;
  images: string[] | null;
  delivery_estimate: string;
  customizable: boolean;
  customization_note: string | null;
  featured: boolean;
  innovative: boolean;
  moderation_status: Product['moderationStatus'];
  archived: boolean;
  created_at: string;
  product_reviews?: Array<{
    id: string;
    buyer_id: string;
    buyer_name: string;
    rating: number;
    comment: string;
    verified_purchase: boolean;
    created_at: string;
  }>;
}

export function mapProductRow(row: DbProductRow): Product {
  const reviews: ProductReview[] = (row.product_reviews ?? [])
    .slice()
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((r) => ({
      id: r.id,
      buyerId: r.buyer_id,
      buyerName: r.buyer_name,
      rating: r.rating,
      comment: r.comment,
      verifiedPurchase: r.verified_purchase,
      createdAt: r.created_at,
    }));

  return {
    id: row.id,
    sellerId: row.seller_id ?? '',
    sellerName: row.seller_name,
    shopName: row.shop_name,
    name: row.name,
    nameBn: row.name_bn ?? undefined,
    category: row.category,
    description: row.description,
    descriptionBn: row.description_bn ?? undefined,
    priceBdt: Number(row.price_bdt),
    stock: row.stock,
    images: row.images ?? [],
    deliveryEstimate: row.delivery_estimate,
    customizable: row.customizable,
    customizationNote: row.customization_note ?? undefined,
    featured: row.featured,
    innovative: row.innovative,
    moderationStatus: row.moderation_status,
    archived: row.archived,
    reviews,
    createdAt: row.created_at,
  };
}

export interface DbSellerApplicationRow {
  id: string;
  user_id: string;
  user_name: string;
  shop_name: string;
  owner_name: string;
  description: string;
  contact_phone: string;
  location: string;
  logo_url: string | null;
  primary_category: ProductCategory;
  status: SellerApplication['status'];
  admin_note: string | null;
  submitted_at: string;
  reviewed_at: string | null;
}

export function mapSellerApplicationRow(row: DbSellerApplicationRow): SellerApplication {
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.user_name,
    shopName: row.shop_name,
    ownerName: row.owner_name,
    description: row.description,
    contactPhone: row.contact_phone,
    location: row.location,
    logoUrl: row.logo_url ?? undefined,
    primaryCategory: row.primary_category,
    status: row.status,
    adminNote: row.admin_note ?? undefined,
    submittedAt: row.submitted_at,
    reviewedAt: row.reviewed_at ?? undefined,
  };
}

interface DbOrderRow {
  id: string;
  order_number: string;
  buyer_id: string;
  buyer_name: string;
  buyer_phone: string;
  shipping_address: string;
  seller_id: string | null;
  shop_name: string;
  subtotal_bdt: number;
  payment_method: Order['paymentMethod'];
  status: OrderStatus;
  cancel_reason: string | null;
  created_at: string;
  updated_at: string;
  order_items?: Array<{
    product_id: string | null;
    product_name: string;
    price_bdt: number;
    quantity: number;
    image: string;
    custom_note: string | null;
  }>;
}

function mapOrderRow(row: DbOrderRow): Order {
  const items: OrderItem[] = (row.order_items ?? []).map((i) => ({
    productId: i.product_id ?? '',
    productName: i.product_name,
    priceBdt: Number(i.price_bdt),
    quantity: i.quantity,
    image: i.image,
    customNote: i.custom_note ?? undefined,
  }));

  return {
    id: row.id,
    orderNumber: row.order_number,
    buyerId: row.buyer_id,
    buyerName: row.buyer_name,
    buyerPhone: row.buyer_phone,
    shippingAddress: row.shipping_address,
    sellerId: row.seller_id ?? '',
    shopName: row.shop_name,
    items,
    subtotalBdt: Number(row.subtotal_bdt),
    paymentMethod: row.payment_method,
    status: row.status,
    cancelReason: row.cancel_reason ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

interface DbCustomRequestRow {
  id: string;
  buyer_id: string;
  buyer_name: string;
  title: string;
  category: ProductCategory;
  quantity: number;
  target_budget_bdt: number | null;
  specifications: string;
  district: string;
  status: CustomBulkRequest['status'];
  created_at: string;
  custom_request_responses?: Array<{
    id: string;
    seller_id: string;
    shop_name: string;
    quoted_price_bdt: number;
    lead_time_days: number;
    note: string;
    created_at: string;
  }>;
}

function mapCustomRequestRow(row: DbCustomRequestRow): CustomBulkRequest {
  return {
    id: row.id,
    buyerId: row.buyer_id,
    buyerName: row.buyer_name,
    title: row.title,
    category: row.category,
    quantity: row.quantity,
    targetBudgetBdt: row.target_budget_bdt !== null ? Number(row.target_budget_bdt) : undefined,
    specifications: row.specifications,
    district: row.district,
    status: row.status,
    responses: (row.custom_request_responses ?? []).map((r) => ({
      id: r.id,
      sellerId: r.seller_id,
      shopName: r.shop_name,
      quotedPriceBdt: Number(r.quoted_price_bdt),
      leadTimeDays: r.lead_time_days,
      note: r.note,
      createdAt: r.created_at,
    })),
    createdAt: row.created_at,
  };
}

export const productsService = {
  async list(filter: ProductFilter = {}): Promise<Product[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase
        .from('products')
        .select('*, product_reviews(*)')
        .eq('archived', false);

      if (!filter.includeUnapproved) {
        query = query.eq('moderation_status', 'approved');
      }
      if (filter.category && filter.category !== 'All') {
        query = query.eq('category', filter.category);
      }
      if (filter.featuredOnly) {
        query = query.eq('featured', true);
      }
      if (filter.maxPrice && filter.maxPrice > 0) {
        query = query.lte('price_bdt', filter.maxPrice);
      }
      if (filter.sort === 'price_asc') {
        query = query.order('price_bdt', { ascending: true });
      } else if (filter.sort === 'price_desc') {
        query = query.order('price_bdt', { ascending: false });
      } else {
        query = query.order('created_at', { ascending: false });
      }

      const { data, error } = await query;
      if (error) throw new Error(error.message);

      let list = ((data ?? []) as DbProductRow[]).map(mapProductRow);
      if (filter.innovativeOnly) {
        list = list.filter((p) => p.innovative || p.category === 'Innovative');
      }
      if (filter.search?.trim()) {
        const q = filter.search.trim().toLowerCase();
        list = list.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            (p.nameBn && p.nameBn.toLowerCase().includes(q)) ||
            p.description.toLowerCase().includes(q) ||
            p.shopName.toLowerCase().includes(q),
        );
      }
      return list;
    }

    const db = loadDatabase();
    let list = db.products.filter((p) => !p.archived);
    if (!filter.includeUnapproved) {
      list = list.filter((p) => p.moderationStatus === 'approved');
    }
    if (filter.category && filter.category !== 'All') {
      list = list.filter((p) => p.category === filter.category);
    }
    if (filter.featuredOnly) {
      list = list.filter((p) => p.featured);
    }
    if (filter.innovativeOnly) {
      list = list.filter((p) => p.innovative || p.category === 'Innovative');
    }
    if (filter.maxPrice && filter.maxPrice > 0) {
      list = list.filter((p) => p.priceBdt <= filter.maxPrice!);
    }
    if (filter.search?.trim()) {
      const q = filter.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.nameBn && p.nameBn.toLowerCase().includes(q)) ||
          p.description.toLowerCase().includes(q) ||
          p.shopName.toLowerCase().includes(q),
      );
    }
    if (filter.sort === 'price_asc') {
      list = [...list].sort((a, b) => a.priceBdt - b.priceBdt);
    } else if (filter.sort === 'price_desc') {
      list = [...list].sort((a, b) => b.priceBdt - a.priceBdt);
    } else {
      list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return list;
  },

  async listBySeller(sellerId: string): Promise<Product[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('products')
        .select('*, product_reviews(*)')
        .eq('seller_id', sellerId)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return ((data ?? []) as DbProductRow[]).map(mapProductRow);
    }

    const db = loadDatabase();
    return db.products.filter((p) => p.sellerId === sellerId);
  },

  async get(id: string): Promise<Product | null> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('products')
        .select('*, product_reviews(*)')
        .eq('id', id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data ? mapProductRow(data as DbProductRow) : null;
    }

    const db = loadDatabase();
    return db.products.find((p) => p.id === id) ?? null;
  },

  async create(
    seller: UserProfile,
    input: {
      name: string;
      nameBn?: string;
      category: ProductCategory;
      description: string;
      priceBdt: number;
      stock: number;
      images: string[];
      deliveryEstimate: string;
      customizable: boolean;
      customizationNote?: string;
      innovative?: boolean;
    },
  ): Promise<Product> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: app } = await supabase
        .from('seller_applications')
        .select('shop_name')
        .eq('user_id', seller.id)
        .eq('status', 'approved')
        .maybeSingle();

      const shopName = (app?.shop_name as string | undefined) ?? `${seller.name}'s Jute Studio`;

      const { data, error } = await supabase
        .from('products')
        .insert({
          seller_id: seller.id,
          seller_name: seller.name,
          shop_name: shopName,
          name: input.name,
          name_bn: input.nameBn ?? null,
          category: input.category,
          description: input.description,
          price_bdt: input.priceBdt,
          stock: input.stock,
          images: input.images,
          delivery_estimate: input.deliveryEstimate,
          customizable: input.customizable,
          customization_note: input.customizationNote ?? null,
          featured: false,
          innovative: Boolean(input.innovative || input.category === 'Innovative'),
          moderation_status: 'approved',
          archived: false,
        })
        .select('*, product_reviews(*)')
        .single();

      if (error) throw new Error(error.message);
      return mapProductRow(data as DbProductRow);
    }

    const db = loadDatabase();
    const app = db.sellerApplications.find((a) => a.userId === seller.id && a.status === 'approved');
    const product: Product = {
      id: generateId('prd'),
      sellerId: seller.id,
      sellerName: seller.name,
      shopName: app?.shopName ?? `${seller.name}'s Jute Studio`,
      name: input.name,
      nameBn: input.nameBn,
      category: input.category,
      description: input.description,
      priceBdt: input.priceBdt,
      stock: input.stock,
      images: input.images,
      deliveryEstimate: input.deliveryEstimate,
      customizable: input.customizable,
      customizationNote: input.customizationNote,
      featured: false,
      innovative: Boolean(input.innovative || input.category === 'Innovative'),
      moderationStatus: 'approved',
      archived: false,
      reviews: [],
      createdAt: new Date().toISOString(),
    };
    db.products.unshift(product);
    saveDatabase(db);
    return product;
  },

  async update(
    productId: string,
    updates: Partial<
      Pick<
        Product,
        'name' | 'nameBn' | 'category' | 'description' | 'priceBdt' | 'stock' | 'images' | 'deliveryEstimate' | 'customizable' | 'customizationNote' | 'innovative'
      >
    >,
  ): Promise<Product> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const payload: Record<string, unknown> = {};
      if (updates.name !== undefined) payload.name = updates.name;
      if (updates.nameBn !== undefined) payload.name_bn = updates.nameBn || null;
      if (updates.category !== undefined) payload.category = updates.category;
      if (updates.description !== undefined) payload.description = updates.description;
      if (updates.priceBdt !== undefined) payload.price_bdt = updates.priceBdt;
      if (updates.stock !== undefined) payload.stock = updates.stock;
      if (updates.images !== undefined) payload.images = updates.images;
      if (updates.deliveryEstimate !== undefined) payload.delivery_estimate = updates.deliveryEstimate;
      if (updates.customizable !== undefined) payload.customizable = updates.customizable;
      if (updates.customizationNote !== undefined) {
        payload.customization_note = updates.customizationNote || null;
      }
      if (updates.innovative !== undefined) payload.innovative = updates.innovative;

      const { data, error } = await supabase
        .from('products')
        .update(payload)
        .eq('id', productId)
        .select('*, product_reviews(*)')
        .single();
      if (error) throw new Error(error.message);
      return mapProductRow(data as DbProductRow);
    }

    const db = loadDatabase();
    const idx = db.products.findIndex((p) => p.id === productId);
    if (idx === -1) throw new Error('Product not found');
    db.products[idx] = { ...db.products[idx], ...updates };
    saveDatabase(db);
    return db.products[idx];
  },

  async archive(productId: string): Promise<{ archived: boolean; deleted: boolean }> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { count } = await supabase
        .from('order_items')
        .select('id', { count: 'exact', head: true })
        .eq('product_id', productId);

      if ((count ?? 0) > 0) {
        const { error } = await supabase
          .from('products')
          .update({ archived: true })
          .eq('id', productId);
        if (error) throw new Error(error.message);
        return { archived: true, deleted: false };
      }

      const { error } = await supabase.from('products').delete().eq('id', productId);
      if (error) throw new Error(error.message);
      return { archived: false, deleted: true };
    }

    const db = loadDatabase();
    const hasOrders = db.orders.some((o) => o.items.some((i) => i.productId === productId));
    const idx = db.products.findIndex((p) => p.id === productId);
    if (idx === -1) throw new Error('Product not found');
    if (hasOrders) {
      db.products[idx].archived = true;
      saveDatabase(db);
      return { archived: true, deleted: false };
    }
    db.products.splice(idx, 1);
    saveDatabase(db);
    return { archived: false, deleted: true };
  },

  async addReview(
    productId: string,
    buyer: UserProfile,
    input: { rating: number; comment: string },
  ): Promise<Product> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const eligible = await productsService.canBuyerReview(productId, buyer.id);
      if (!eligible) {
        throw new Error('Only buyers with a delivered order can leave a verified review.');
      }

      const { error } = await supabase.from('product_reviews').insert({
        product_id: productId,
        buyer_id: buyer.id,
        buyer_name: buyer.name,
        rating: input.rating,
        comment: input.comment,
        verified_purchase: true,
      });
      if (error) throw new Error(error.message);

      const updated = await productsService.get(productId);
      if (!updated) throw new Error('Product not found');
      return updated;
    }

    const db = loadDatabase();
    const product = db.products.find((p) => p.id === productId);
    if (!product) throw new Error('Product not found');

    const hasDelivered = db.orders.some(
      (o) =>
        o.buyerId === buyer.id &&
        o.status === 'delivered' &&
        o.items.some((i) => i.productId === productId),
    );
    if (!hasDelivered) {
      throw new Error('Only buyers with a delivered order can leave a verified review.');
    }

    product.reviews.unshift({
      id: generateId('rev'),
      buyerId: buyer.id,
      buyerName: buyer.name,
      rating: input.rating,
      comment: input.comment,
      verifiedPurchase: true,
      createdAt: new Date().toISOString(),
    });
    saveDatabase(db);
    return product;
  },

  async canBuyerReview(productId: string, buyerId?: string): Promise<boolean> {
    if (!buyerId) return false;
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from('orders')
        .select('id, order_items!inner(product_id)')
        .eq('buyer_id', buyerId)
        .eq('status', 'delivered')
        .eq('order_items.product_id', productId)
        .limit(1);
      return Boolean(data && data.length > 0);
    }

    const db = loadDatabase();
    return db.orders.some(
      (o) =>
        o.buyerId === buyerId &&
        o.status === 'delivered' &&
        o.items.some((i) => i.productId === productId),
    );
  },
};

export const cartService = {
  async get(userId: string): Promise<CartItem[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('cart_items')
        .select('product_id, quantity, custom_note')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({
        productId: row.product_id as string,
        quantity: row.quantity as number,
        customNote: (row.custom_note as string | null) ?? undefined,
      }));
    }

    const db = loadDatabase();
    return db.carts[userId] ?? [];
  },

  async add(userId: string, productId: string, quantity = 1, customNote?: string): Promise<CartItem[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: product, error: prodErr } = await supabase
        .from('products')
        .select('id, stock, archived')
        .eq('id', productId)
        .maybeSingle();
      if (prodErr) throw new Error(prodErr.message);
      if (!product || product.archived) throw new Error('Product unavailable');

      const { data: existing } = await supabase
        .from('cart_items')
        .select('id, quantity, custom_note')
        .eq('user_id', userId)
        .eq('product_id', productId)
        .maybeSingle();

      const nextQty = existing
        ? Math.min(product.stock as number, (existing.quantity as number) + quantity)
        : Math.min(product.stock as number, Math.max(1, quantity));

      const { error } = await supabase.from('cart_items').upsert(
        {
          user_id: userId,
          product_id: productId,
          quantity: nextQty,
          custom_note: customNote ?? (existing?.custom_note as string | null) ?? null,
        },
        { onConflict: 'user_id,product_id' },
      );
      if (error) throw new Error(error.message);
      return cartService.get(userId);
    }

    const db = loadDatabase();
    const product = db.products.find((p) => p.id === productId);
    if (!product || product.archived) throw new Error('Product unavailable');
    const cart = db.carts[userId] ?? [];
    const existing = cart.find((i) => i.productId === productId);
    if (existing) {
      existing.quantity = Math.min(product.stock, existing.quantity + quantity);
      if (customNote) existing.customNote = customNote;
    } else {
      cart.push({
        productId,
        quantity: Math.min(product.stock, Math.max(1, quantity)),
        customNote,
      });
    }
    db.carts[userId] = cart;
    saveDatabase(db);
    return cart;
  },

  async updateQuantity(userId: string, productId: string, quantity: number): Promise<CartItem[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      if (quantity <= 0) {
        return cartService.remove(userId, productId);
      }
      const { data: product } = await supabase
        .from('products')
        .select('stock')
        .eq('id', productId)
        .maybeSingle();
      const maxStock = (product?.stock as number | undefined) ?? 99;
      const clamped = Math.max(1, Math.min(maxStock, quantity));

      const { error } = await supabase
        .from('cart_items')
        .update({ quantity: clamped })
        .eq('user_id', userId)
        .eq('product_id', productId);
      if (error) throw new Error(error.message);
      return cartService.get(userId);
    }

    const db = loadDatabase();
    const product = db.products.find((p) => p.id === productId);
    const maxStock = product?.stock ?? 99;
    const cart = db.carts[userId] ?? [];
    const next = cart
      .map((item) =>
        item.productId === productId
          ? { ...item, quantity: Math.max(0, Math.min(maxStock, quantity)) }
          : item,
      )
      .filter((item) => item.quantity > 0);
    db.carts[userId] = next;
    saveDatabase(db);
    return next;
  },

  async remove(userId: string, productId: string): Promise<CartItem[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', userId)
        .eq('product_id', productId);
      if (error) throw new Error(error.message);
      return cartService.get(userId);
    }

    const db = loadDatabase();
    const cart = (db.carts[userId] ?? []).filter((i) => i.productId !== productId);
    db.carts[userId] = cart;
    saveDatabase(db);
    return cart;
  },

  async clear(userId: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from('cart_items').delete().eq('user_id', userId);
      if (error) throw new Error(error.message);
      return;
    }

    const db = loadDatabase();
    db.carts[userId] = [];
    saveDatabase(db);
  },
};

export const ordersService = {
  async place(
    buyer: UserProfile,
    input: {
      buyerName: string;
      buyerPhone: string;
      shippingAddress: string;
      paymentMethod: 'cash_on_delivery' | 'arranged_with_seller';
    },
  ): Promise<Order[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: created, error } = await supabase.rpc('place_orders_from_cart', {
        p_buyer_name: input.buyerName,
        p_buyer_phone: input.buyerPhone,
        p_shipping_address: input.shippingAddress,
        p_payment_method: input.paymentMethod,
      });
      if (error) throw new Error(error.message);

      await cartService.clear(buyer.id);

      const orderIds = ((created ?? []) as Array<{ id: string }>).map((o) => o.id);
      if (orderIds.length === 0) return [];

      const { data: hydrated, error: fetchErr } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .in('id', orderIds)
        .order('created_at', { ascending: false });
      if (fetchErr) throw new Error(fetchErr.message);
      return ((hydrated ?? []) as DbOrderRow[]).map(mapOrderRow);
    }

    const db = loadDatabase();
    const cart = db.carts[buyer.id] ?? [];
    if (cart.length === 0) throw new Error('Cart is empty');

    const groupedBySeller = new Map<string, { shopName: string; items: Order['items'] }>();
    for (const cartItem of cart) {
      const product = db.products.find((p) => p.id === cartItem.productId);
      if (!product || product.archived) continue;
      if (product.stock < cartItem.quantity) {
        throw new Error(`Insufficient stock for ${product.name}`);
      }
      product.stock -= cartItem.quantity;

      const group = groupedBySeller.get(product.sellerId) ?? {
        shopName: product.shopName,
        items: [],
      };
      group.items.push({
        productId: product.id,
        productName: product.name,
        priceBdt: product.priceBdt,
        quantity: cartItem.quantity,
        image: product.images[0] ?? '',
        customNote: cartItem.customNote,
      });
      groupedBySeller.set(product.sellerId, group);
    }

    const now = new Date().toISOString();
    const createdOrders: Order[] = [];

    for (const [sellerId, group] of groupedBySeller.entries()) {
      const subtotalBdt = group.items.reduce((sum, item) => sum + item.priceBdt * item.quantity, 0);
      const order: Order = {
        id: generateId('ord'),
        orderNumber: `PS-ORD-${Math.floor(10000 + Math.random() * 90000)}`,
        buyerId: buyer.id,
        buyerName: input.buyerName,
        buyerPhone: input.buyerPhone,
        shippingAddress: input.shippingAddress,
        sellerId,
        shopName: group.shopName,
        items: group.items,
        subtotalBdt,
        paymentMethod: input.paymentMethod,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };
      db.orders.unshift(order);
      createdOrders.push(order);

      db.notifications.unshift({
        id: generateId('not'),
        userId: sellerId,
        title: 'New Product Order Received',
        titleBn: 'নতুন পণ্যের অর্ডার পাওয়া গেছে',
        message: `${input.buyerName} placed order ${order.orderNumber} (${group.items.length} item(s)).`,
        link: '/seller/orders',
        read: false,
        createdAt: now,
      });
    }

    db.carts[buyer.id] = [];
    saveDatabase(db);
    return createdOrders;
  },

  async list(user: UserProfile, scope: 'buyer' | 'seller' | 'all' = 'buyer'): Promise<Order[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase
        .from('orders')
        .select('*, order_items(*)')
        .order('created_at', { ascending: false });

      if (scope === 'seller') {
        query = query.eq('seller_id', user.id);
      } else if (!(scope === 'all' && user.role === 'admin')) {
        query = query.eq('buyer_id', user.id);
      }

      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return ((data ?? []) as DbOrderRow[]).map(mapOrderRow);
    }

    const db = loadDatabase();
    if (scope === 'all' && user.role === 'admin') return db.orders;
    if (scope === 'seller') return db.orders.filter((o) => o.sellerId === user.id);
    return db.orders.filter((o) => o.buyerId === user.id);
  },

  async updateStatus(orderId: string, status: OrderStatus): Promise<Order> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('orders')
        .update({ status })
        .eq('id', orderId)
        .select('*, order_items(*)')
        .single();
      if (error) throw new Error(error.message);
      return mapOrderRow(data as DbOrderRow);
    }

    const db = loadDatabase();
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Order not found');
    const now = new Date().toISOString();
    order.status = status;
    order.updatedAt = now;

    db.notifications.unshift({
      id: generateId('not'),
      userId: order.buyerId,
      title: `Order ${order.orderNumber} Updated`,
      titleBn: `অর্ডার ${order.orderNumber} আপডেট হয়েছে`,
      message: `Status changed to ${status}.`,
      link: '/orders',
      read: false,
      createdAt: now,
    });
    saveDatabase(db);
    return order;
  },

  async requestCancel(orderId: string, reason: string): Promise<Order> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: current, error: fetchErr } = await supabase
        .from('orders')
        .select('status')
        .eq('id', orderId)
        .single();
      if (fetchErr) throw new Error(fetchErr.message);
      if (current.status === 'shipped' || current.status === 'delivered') {
        throw new Error('Cannot cancel after shipping');
      }

      const { data, error } = await supabase
        .from('orders')
        .update({ status: 'cancel_requested', cancel_reason: reason })
        .eq('id', orderId)
        .select('*, order_items(*)')
        .single();
      if (error) throw new Error(error.message);
      return mapOrderRow(data as DbOrderRow);
    }

    const db = loadDatabase();
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Order not found');
    if (order.status === 'shipped' || order.status === 'delivered') {
      throw new Error('Cannot cancel after shipping');
    }
    const now = new Date().toISOString();
    order.status = 'cancel_requested';
    order.cancelReason = reason;
    order.updatedAt = now;
    db.notifications.unshift({
      id: generateId('not'),
      userId: order.sellerId,
      title: 'Cancellation Requested',
      message: `Buyer requested cancellation for ${order.orderNumber}.`,
      link: '/seller/orders',
      read: false,
      createdAt: now,
    });
    saveDatabase(db);
    return order;
  },
};

export const sellerService = {
  async getMyApplication(userId: string): Promise<SellerApplication | null> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('seller_applications')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data ? mapSellerApplicationRow(data as DbSellerApplicationRow) : null;
    }

    const db = loadDatabase();
    return db.sellerApplications.find((a) => a.userId === userId) ?? null;
  },

  async apply(
    user: UserProfile,
    input: {
      shopName: string;
      ownerName: string;
      description: string;
      contactPhone: string;
      location: string;
      logoUrl?: string;
      primaryCategory: ProductCategory;
    },
  ): Promise<SellerApplication> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('seller_applications')
        .upsert(
          {
            user_id: user.id,
            user_name: user.name,
            shop_name: input.shopName,
            owner_name: input.ownerName,
            description: input.description,
            contact_phone: input.contactPhone,
            location: input.location,
            logo_url: input.logoUrl ?? null,
            primary_category: input.primaryCategory,
            status: 'pending',
            admin_note: null,
            submitted_at: new Date().toISOString(),
            reviewed_at: null,
          },
          { onConflict: 'user_id' },
        )
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return mapSellerApplicationRow(data as DbSellerApplicationRow);
    }

    const db = loadDatabase();
    const existingIdx = db.sellerApplications.findIndex((a) => a.userId === user.id);
    const now = new Date().toISOString();
    const app: SellerApplication = {
      id: existingIdx >= 0 ? db.sellerApplications[existingIdx].id : generateId('app'),
      userId: user.id,
      userName: user.name,
      shopName: input.shopName,
      ownerName: input.ownerName,
      description: input.description,
      contactPhone: input.contactPhone,
      location: input.location,
      logoUrl: input.logoUrl,
      primaryCategory: input.primaryCategory,
      status: 'pending',
      submittedAt: now,
    };
    if (existingIdx >= 0) {
      db.sellerApplications[existingIdx] = app;
    } else {
      db.sellerApplications.unshift(app);
    }
    const userIdx = db.users.findIndex((u) => u.id === user.id);
    if (userIdx >= 0) {
      db.users[userIdx].sellerStatus = 'pending';
    }
    const admins = db.users.filter((u) => u.role === 'admin');
    for (const admin of admins) {
      db.notifications.unshift({
        id: generateId('not'),
        userId: admin.id,
        title: 'New Seller Application',
        titleBn: 'নতুন বিক্রেতার আবেদন',
        message: `${input.shopName} (${input.location}) applied to sell on PatShathi.`,
        link: '/admin/sellers',
        read: false,
        createdAt: now,
      });
    }
    saveDatabase(db);
    return app;
  },
};

export const customRequestService = {
  async list(): Promise<CustomBulkRequest[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('custom_bulk_requests')
        .select('*, custom_request_responses(*)')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return ((data ?? []) as DbCustomRequestRow[]).map(mapCustomRequestRow);
    }

    const db = loadDatabase();
    return db.customRequests;
  },

  async create(
    buyer: UserProfile,
    input: {
      title: string;
      category: ProductCategory;
      quantity: number;
      targetBudgetBdt?: number;
      specifications: string;
      district: string;
    },
  ): Promise<CustomBulkRequest> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('custom_bulk_requests')
        .insert({
          buyer_id: buyer.id,
          buyer_name: buyer.name,
          title: input.title,
          category: input.category,
          quantity: input.quantity,
          target_budget_bdt: input.targetBudgetBdt ?? null,
          specifications: input.specifications,
          district: input.district,
          status: 'open',
        })
        .select('*, custom_request_responses(*)')
        .single();
      if (error) throw new Error(error.message);
      return mapCustomRequestRow(data as DbCustomRequestRow);
    }

    const db = loadDatabase();
    const item: CustomBulkRequest = {
      id: generateId('cust'),
      buyerId: buyer.id,
      buyerName: buyer.name,
      title: input.title,
      category: input.category,
      quantity: input.quantity,
      targetBudgetBdt: input.targetBudgetBdt,
      specifications: input.specifications,
      district: input.district,
      status: 'open',
      responses: [],
      createdAt: new Date().toISOString(),
    };
    db.customRequests.unshift(item);
    saveDatabase(db);
    return item;
  },

  async respond(
    requestId: string,
    seller: UserProfile,
    input: { quotedPriceBdt: number; leadTimeDays: number; note: string },
  ): Promise<CustomBulkRequest> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: app } = await supabase
        .from('seller_applications')
        .select('shop_name')
        .eq('user_id', seller.id)
        .eq('status', 'approved')
        .maybeSingle();

      const { error } = await supabase.from('custom_request_responses').insert({
        request_id: requestId,
        seller_id: seller.id,
        shop_name: (app?.shop_name as string | undefined) ?? seller.name,
        quoted_price_bdt: input.quotedPriceBdt,
        lead_time_days: input.leadTimeDays,
        note: input.note,
      });
      if (error) throw new Error(error.message);

      const { data, error: fetchErr } = await supabase
        .from('custom_bulk_requests')
        .select('*, custom_request_responses(*)')
        .eq('id', requestId)
        .single();
      if (fetchErr) throw new Error(fetchErr.message);
      return mapCustomRequestRow(data as DbCustomRequestRow);
    }

    const db = loadDatabase();
    const req = db.customRequests.find((r) => r.id === requestId);
    if (!req) throw new Error('Request not found');
    const app = db.sellerApplications.find((a) => a.userId === seller.id && a.status === 'approved');
    const now = new Date().toISOString();
    req.responses.push({
      id: generateId('resp'),
      sellerId: seller.id,
      shopName: app?.shopName ?? seller.name,
      quotedPriceBdt: input.quotedPriceBdt,
      leadTimeDays: input.leadTimeDays,
      note: input.note,
      createdAt: now,
    });
    req.status = 'quoted';
    db.notifications.unshift({
      id: generateId('not'),
      userId: req.buyerId,
      title: 'New Quote Received',
      message: `${app?.shopName ?? seller.name} quoted BDT ${input.quotedPriceBdt} for "${req.title}".`,
      link: '/custom-requests',
      read: false,
      createdAt: now,
    });
    saveDatabase(db);
    return req;
  },
};
