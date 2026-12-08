import type {
  AppNotification,
  ComplaintReport,
  GuideArticle,
  GuideRequest,
  GuideRequestTopic,
  MarketPriceRecord,
  Product,
  SellerApplication,
  UserProfile,
  UserRole,
} from '../types';
import { mapProfileRow, type DbProfileRow } from './authService';
import { productsService, type DbProductRow, mapProductRow, type DbSellerApplicationRow, mapSellerApplicationRow } from './marketService';
import { generateId, loadDatabase, saveDatabase } from './mockDb';
import { getSupabaseClient } from './supabaseClient';

export const adminService = {
  async listUsers(): Promise<UserProfile[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return ((data ?? []) as DbProfileRow[]).map(mapProfileRow);
    }

    const db = loadDatabase();
    return db.users.map(({ password: _p, ...u }) => u);
  },

  async setRole(userId: string, role: UserRole): Promise<UserProfile> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .update({ role })
        .eq('id', userId)
        .select('*')
        .single<DbProfileRow>();
      if (error) throw new Error(error.message);
      return mapProfileRow(data);
    }

    const db = loadDatabase();
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User not found');
    db.users[idx].role = role;
    saveDatabase(db);
    const { password: _p, ...profile } = db.users[idx];
    return profile;
  },

  async toggleSuspend(userId: string): Promise<UserProfile> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: current, error: fetchErr } = await supabase
        .from('profiles')
        .select('suspended')
        .eq('id', userId)
        .single();
      if (fetchErr) throw new Error(fetchErr.message);

      const { data, error } = await supabase
        .from('profiles')
        .update({ suspended: !current.suspended })
        .eq('id', userId)
        .select('*')
        .single<DbProfileRow>();
      if (error) throw new Error(error.message);
      return mapProfileRow(data);
    }

    const db = loadDatabase();
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User not found');
    db.users[idx].suspended = !db.users[idx].suspended;
    saveDatabase(db);
    const { password: _p, ...profile } = db.users[idx];
    return profile;
  },

  async listSellerApplications(): Promise<SellerApplication[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('seller_applications')
        .select('*')
        .order('submitted_at', { ascending: false });
      if (error) throw new Error(error.message);
      return ((data ?? []) as DbSellerApplicationRow[]).map(mapSellerApplicationRow);
    }

    const db = loadDatabase();
    return db.sellerApplications;
  },

  async reviewSeller(
    applicationId: string,
    decision: 'approved' | 'rejected',
    adminNote?: string,
  ): Promise<SellerApplication> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('seller_applications')
        .update({
          status: decision,
          admin_note: adminNote ?? null,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', applicationId)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return mapSellerApplicationRow(data as DbSellerApplicationRow);
    }

    const db = loadDatabase();
    const app = db.sellerApplications.find((a) => a.id === applicationId);
    if (!app) throw new Error('Application not found');
    const now = new Date().toISOString();
    app.status = decision;
    app.adminNote = adminNote;
    app.reviewedAt = now;

    const user = db.users.find((u) => u.id === app.userId);
    if (user) {
      user.sellerStatus = decision;
    }

    db.notifications.unshift({
      id: generateId('not'),
      userId: app.userId,
      title: decision === 'approved' ? 'Seller Application Approved' : 'Seller Application Update',
      titleBn: decision === 'approved' ? 'বিক্রেতা আবেদন অনুমোদিত' : 'বিক্রেতা আবেদনের আপডেট',
      message:
        decision === 'approved'
          ? `${app.shopName} is now approved! You can list products in Seller Hub.`
          : `${app.shopName} application status: rejected. ${adminNote ?? ''}`,
      link: decision === 'approved' ? '/seller' : '/seller/apply',
      read: false,
      createdAt: now,
    });

    saveDatabase(db);
    return app;
  },

  async moderateProduct(
    productId: string,
    updates: { moderationStatus?: Product['moderationStatus']; featured?: boolean },
  ): Promise<Product> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const payload: Record<string, unknown> = {};
      if (updates.moderationStatus !== undefined) {
        payload.moderation_status = updates.moderationStatus;
      }
      if (updates.featured !== undefined) {
        payload.featured = updates.featured;
      }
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
    const product = db.products.find((p) => p.id === productId);
    if (!product) throw new Error('Product not found');
    if (updates.moderationStatus !== undefined) {
      product.moderationStatus = updates.moderationStatus;
    }
    if (updates.featured !== undefined) {
      product.featured = updates.featured;
    }
    saveDatabase(db);
    return product;
  },

  async listComplaints(): Promise<ComplaintReport[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('complaints')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({
        id: row.id as string,
        reporterId: row.reporter_id as string,
        reporterName: row.reporter_name as string,
        targetType: row.target_type as ComplaintReport['targetType'],
        targetId: row.target_id as string,
        reason: row.reason as string,
        status: row.status as ComplaintReport['status'],
        createdAt: row.created_at as string,
      }));
    }

    const db = loadDatabase();
    return db.complaints;
  },

  async createComplaint(
    reporter: UserProfile,
    input: { targetType: ComplaintReport['targetType']; targetId: string; reason: string },
  ): Promise<ComplaintReport> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('complaints')
        .insert({
          reporter_id: reporter.id,
          reporter_name: reporter.name,
          target_type: input.targetType,
          target_id: input.targetId,
          reason: input.reason,
          status: 'open',
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return {
        id: data.id as string,
        reporterId: data.reporter_id as string,
        reporterName: data.reporter_name as string,
        targetType: data.target_type as ComplaintReport['targetType'],
        targetId: data.target_id as string,
        reason: data.reason as string,
        status: data.status as ComplaintReport['status'],
        createdAt: data.created_at as string,
      };
    }

    const db = loadDatabase();
    const report: ComplaintReport = {
      id: generateId('cmp'),
      reporterId: reporter.id,
      reporterName: reporter.name,
      targetType: input.targetType,
      targetId: input.targetId,
      reason: input.reason,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    db.complaints.unshift(report);
    saveDatabase(db);
    return report;
  },

  async resolveComplaint(id: string, status: 'resolved' | 'dismissed'): Promise<ComplaintReport> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('complaints')
        .update({ status })
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return {
        id: data.id as string,
        reporterId: data.reporter_id as string,
        reporterName: data.reporter_name as string,
        targetType: data.target_type as ComplaintReport['targetType'],
        targetId: data.target_id as string,
        reason: data.reason as string,
        status: data.status as ComplaintReport['status'],
        createdAt: data.created_at as string,
      };
    }

    const db = loadDatabase();
    const item = db.complaints.find((c) => c.id === id);
    if (!item) throw new Error('Complaint not found');
    item.status = status;
    saveDatabase(db);
    return item;
  },

  async listGuides(): Promise<GuideArticle[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('guide_articles')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({
        id: row.id as string,
        topic: row.topic as GuideArticle['topic'],
        titleEn: row.title_en as string,
        titleBn: row.title_bn as string,
        summaryEn: row.summary_en as string,
        summaryBn: row.summary_bn as string,
        stepsEn: (row.steps_en as string[]) ?? [],
        stepsBn: (row.steps_bn as string[]) ?? [],
        verifiedBy: row.verified_by as string,
        updatedAt: row.updated_at as string,
      }));
    }

    const db = loadDatabase();
    return db.guides;
  },

  async addGuide(input: Omit<GuideArticle, 'id' | 'updatedAt'>): Promise<GuideArticle> {
    const supabase = getSupabaseClient();
    const updatedAt = new Date().toISOString().slice(0, 10);
    if (supabase) {
      const { data, error } = await supabase
        .from('guide_articles')
        .insert({
          topic: input.topic,
          title_en: input.titleEn,
          title_bn: input.titleBn,
          summary_en: input.summaryEn,
          summary_bn: input.summaryBn,
          steps_en: input.stepsEn,
          steps_bn: input.stepsBn,
          verified_by: input.verifiedBy,
          updated_at: updatedAt,
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return {
        id: data.id as string,
        topic: data.topic as GuideArticle['topic'],
        titleEn: data.title_en as string,
        titleBn: data.title_bn as string,
        summaryEn: data.summary_en as string,
        summaryBn: data.summary_bn as string,
        stepsEn: (data.steps_en as string[]) ?? [],
        stepsBn: (data.steps_bn as string[]) ?? [],
        verifiedBy: data.verified_by as string,
        updatedAt: data.updated_at as string,
      };
    }

    const db = loadDatabase();
    const guide: GuideArticle = {
      ...input,
      id: generateId('guide'),
      updatedAt,
    };
    db.guides.unshift(guide);
    saveDatabase(db);
    return guide;
  },

  async deleteGuide(id: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from('guide_articles').delete().eq('id', id);
      if (error) throw new Error(error.message);
      return;
    }

    const db = loadDatabase();
    db.guides = db.guides.filter((g) => g.id !== id);
    saveDatabase(db);
  },

  async listGuideRequests(): Promise<GuideRequest[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('guide_requests')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({
        id: row.id as string,
        requesterId: (row.requester_id as string | null) ?? undefined,
        requesterName: row.requester_name as string,
        district: row.district as string,
        topic: row.topic as GuideRequestTopic,
        title: row.title as string,
        details: row.details as string,
        status: row.status as GuideRequest['status'],
        answerNote: (row.answer_note as string | null) ?? undefined,
        answeredBy: (row.answered_by as string | null) ?? undefined,
        createdAt: row.created_at as string,
      }));
    }
    return [];
  },

  async createGuideRequest(input: {
    requesterId?: string;
    requesterName: string;
    district: string;
    topic: GuideRequestTopic;
    title: string;
    details: string;
  }): Promise<GuideRequest> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('guide_requests')
        .insert({
          requester_id: input.requesterId ?? null,
          requester_name: input.requesterName.trim(),
          district: input.district,
          topic: input.topic,
          title: input.title.trim(),
          details: input.details.trim(),
          status: 'open',
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return {
        id: data.id as string,
        requesterId: (data.requester_id as string | null) ?? undefined,
        requesterName: data.requester_name as string,
        district: data.district as string,
        topic: data.topic as GuideRequestTopic,
        title: data.title as string,
        details: data.details as string,
        status: data.status as GuideRequest['status'],
        answerNote: (data.answer_note as string | null) ?? undefined,
        answeredBy: (data.answered_by as string | null) ?? undefined,
        createdAt: data.created_at as string,
      };
    }

    return {
      id: generateId('greq'),
      requesterId: input.requesterId,
      requesterName: input.requesterName,
      district: input.district,
      topic: input.topic,
      title: input.title,
      details: input.details,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
  },

  async answerGuideRequest(
    id: string,
    answerNote: string,
    answeredBy: string,
  ): Promise<GuideRequest> {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase is required to answer guide requests.');
    const { data, error } = await supabase
      .from('guide_requests')
      .update({
        status: 'answered',
        answer_note: answerNote.trim(),
        answered_by: answeredBy,
      })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return {
      id: data.id as string,
      requesterId: (data.requester_id as string | null) ?? undefined,
      requesterName: data.requester_name as string,
      district: data.district as string,
      topic: data.topic as GuideRequestTopic,
      title: data.title as string,
      details: data.details as string,
      status: data.status as GuideRequest['status'],
      answerNote: (data.answer_note as string | null) ?? undefined,
      answeredBy: (data.answered_by as string | null) ?? undefined,
      createdAt: data.created_at as string,
    };
  },

  async listPrices(): Promise<MarketPriceRecord[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('market_prices')
        .select('*')
        .order('date', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({
        id: row.id as string,
        district: row.district as string,
        variety: row.variety as MarketPriceRecord['variety'],
        grade: row.grade as string,
        pricePerMaundBdt: Number(row.price_per_maund_bdt),
        unit: row.unit as string,
        source: row.source as string,
        date: row.date as string,
        label: row.label as MarketPriceRecord['label'],
      }));
    }

    const db = loadDatabase();
    return db.marketPrices;
  },

  async addPrice(input: Omit<MarketPriceRecord, 'id'>): Promise<MarketPriceRecord> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('market_prices')
        .insert({
          district: input.district,
          variety: input.variety,
          grade: input.grade,
          price_per_maund_bdt: input.pricePerMaundBdt,
          unit: input.unit,
          source: input.source,
          date: input.date,
          label: input.label,
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return {
        id: data.id as string,
        district: data.district as string,
        variety: data.variety as MarketPriceRecord['variety'],
        grade: data.grade as string,
        pricePerMaundBdt: Number(data.price_per_maund_bdt),
        unit: data.unit as string,
        source: data.source as string,
        date: data.date as string,
        label: data.label as MarketPriceRecord['label'],
      };
    }

    const db = loadDatabase();
    const price: MarketPriceRecord = {
      ...input,
      id: generateId('mp'),
    };
    db.marketPrices.unshift(price);
    saveDatabase(db);
    return price;
  },

  async listNotifications(userId: string): Promise<AppNotification[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({
        id: row.id as string,
        userId: row.user_id as string,
        title: row.title as string,
        titleBn: (row.title_bn as string | null) ?? undefined,
        message: row.message as string,
        messageBn: (row.message_bn as string | null) ?? undefined,
        link: (row.link as string | null) ?? undefined,
        read: Boolean(row.read),
        createdAt: row.created_at as string,
      }));
    }

    const db = loadDatabase();
    return db.notifications.filter((n) => n.userId === userId);
  },

  async markNotificationRead(id: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.from('notifications').update({ read: true }).eq('id', id);
      return;
    }

    const db = loadDatabase();
    const item = db.notifications.find((n) => n.id === id);
    if (item) {
      item.read = true;
      saveDatabase(db);
    }
  },

  async markAllNotificationsRead(userId: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', userId)
        .eq('read', false);
      return;
    }

    const db = loadDatabase();
    db.notifications.forEach((n) => {
      if (n.userId === userId) n.read = true;
    });
    saveDatabase(db);
  },

  async subscribeNewsletter(email: string, userId?: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase
      .from('newsletter_subscribers')
      .upsert({ email: email.trim().toLowerCase(), user_id: userId ?? null }, { onConflict: 'email' });
    if (error) throw new Error(error.message);
  },

  async getStats() {
    const supabase = getSupabaseClient();
    if (supabase) {
      const [
        usersRes,
        pendingSellersRes,
        samplesRes,
        pendingReviewsRes,
        productsRes,
        ordersRes,
        batchesRes,
        openComplaintsRes,
      ] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('seller_applications').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('quality_samples').select('id', { count: 'exact', head: true }),
        supabase.from('quality_samples').select('id', { count: 'exact', head: true }).in('status', ['submitted', 'under_review']),
        supabase.from('products').select('id', { count: 'exact', head: true }).eq('archived', false),
        supabase.from('orders').select('id', { count: 'exact', head: true }),
        supabase.from('raw_jute_batches').select('id', { count: 'exact', head: true }),
        supabase.from('complaints').select('id', { count: 'exact', head: true }).eq('status', 'open'),
      ]);

      return {
        usersCount: usersRes.count ?? 0,
        pendingSellers: pendingSellersRes.count ?? 0,
        samplesCount: samplesRes.count ?? 0,
        pendingReviews: pendingReviewsRes.count ?? 0,
        productsCount: productsRes.count ?? 0,
        ordersCount: ordersRes.count ?? 0,
        batchesCount: batchesRes.count ?? 0,
        openComplaints: openComplaintsRes.count ?? 0,
      };
    }

    const db = loadDatabase();
    return {
      usersCount: db.users.length,
      pendingSellers: db.sellerApplications.filter((a) => a.status === 'pending').length,
      samplesCount: db.samples.length,
      pendingReviews: db.samples.filter((s) => s.status === 'submitted' || s.status === 'under_review').length,
      productsCount: db.products.filter((p) => !p.archived).length,
      ordersCount: db.orders.length,
      batchesCount: db.batches.length,
      openComplaints: db.complaints.filter((c) => c.status === 'open').length,
    };
  },
};

// Keep productsService import referenced for shared mapper usage
void productsService;
