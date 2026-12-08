import type { BatchPurchaseRequest, JuteVariety, RawJuteBatch, UserProfile } from '../types';
import { generateId, loadDatabase, saveDatabase } from './mockDb';
import { getSupabaseClient } from './supabaseClient';

export interface BatchFilter {
  district?: string;
  variety?: JuteVariety | 'All';
  grade?: string;
  gradeSource?: string;
}

interface DbBatchRow {
  id: string;
  batch_code: string;
  farmer_id: string | null;
  farmer_name: string;
  farmer_phone: string;
  variety: JuteVariety;
  quantity: number;
  unit: RawJuteBatch['unit'];
  district: string;
  harvest_info: string;
  expected_price_bdt: number;
  photos: string[] | null;
  passport_sample_id: string | null;
  passport_code: string | null;
  grade_label: string | null;
  grade_source: RawJuteBatch['gradeSource'];
  status: RawJuteBatch['status'];
  created_at: string;
}

function mapBatchRow(row: DbBatchRow): RawJuteBatch {
  return {
    id: row.id,
    batchCode: row.batch_code,
    farmerId: row.farmer_id ?? '',
    farmerName: row.farmer_name,
    farmerPhone: row.farmer_phone,
    variety: row.variety,
    quantity: Number(row.quantity),
    unit: row.unit,
    district: row.district,
    harvestInfo: row.harvest_info,
    expectedPriceBdt: Number(row.expected_price_bdt),
    photos: row.photos ?? [],
    passportSampleId: row.passport_sample_id ?? undefined,
    passportCode: row.passport_code ?? undefined,
    gradeLabel: row.grade_label ?? undefined,
    gradeSource: row.grade_source,
    status: row.status,
    createdAt: row.created_at,
  };
}

interface DbPurchaseRequestRow {
  id: string;
  batch_id: string;
  batch_code: string;
  farmer_id: string | null;
  farmer_name: string;
  farmer_phone: string;
  buyer_id: string;
  buyer_name: string;
  buyer_phone: string;
  buyer_role: BatchPurchaseRequest['buyerRole'];
  requested_quantity: number;
  unit: BatchPurchaseRequest['unit'];
  offered_price_bdt: number;
  delivery_note: string;
  status: BatchPurchaseRequest['status'];
  counter_price_bdt: number | null;
  farmer_response_note: string | null;
  created_at: string;
  updated_at: string;
}

function mapPurchaseRequestRow(row: DbPurchaseRequestRow): BatchPurchaseRequest {
  return {
    id: row.id,
    batchId: row.batch_id,
    batchCode: row.batch_code,
    farmerId: row.farmer_id ?? '',
    farmerName: row.farmer_name,
    farmerPhone: row.farmer_phone,
    buyerId: row.buyer_id,
    buyerName: row.buyer_name,
    buyerPhone: row.buyer_phone,
    buyerRole: row.buyer_role,
    requestedQuantity: Number(row.requested_quantity),
    unit: row.unit,
    offeredPriceBdt: Number(row.offered_price_bdt),
    deliveryNote: row.delivery_note,
    status: row.status,
    counterPriceBdt: row.counter_price_bdt !== null ? Number(row.counter_price_bdt) : undefined,
    farmerResponseNote: row.farmer_response_note ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const tradingService = {
  async listBatches(filter: BatchFilter = {}): Promise<RawJuteBatch[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase
        .from('raw_jute_batches')
        .select('*')
        .order('created_at', { ascending: false });

      if (filter.district && filter.district !== 'All') {
        query = query.eq('district', filter.district);
      }
      if (filter.variety && filter.variety !== 'All') {
        query = query.eq('variety', filter.variety);
      }
      if (filter.gradeSource && filter.gradeSource !== 'All') {
        query = query.eq('grade_source', filter.gradeSource);
      }

      const { data, error } = await query;
      if (error) throw new Error(error.message);
      let list = ((data ?? []) as DbBatchRow[]).map(mapBatchRow);
      if (filter.grade && filter.grade !== 'All') {
        list = list.filter((b) => (b.gradeLabel ?? '').includes(filter.grade!));
      }
      return list;
    }

    const db = loadDatabase();
    let list = [...db.batches];
    if (filter.district && filter.district !== 'All') {
      list = list.filter((b) => b.district === filter.district);
    }
    if (filter.variety && filter.variety !== 'All') {
      list = list.filter((b) => b.variety === filter.variety);
    }
    if (filter.grade && filter.grade !== 'All') {
      list = list.filter((b) => (b.gradeLabel ?? '').includes(filter.grade!));
    }
    if (filter.gradeSource && filter.gradeSource !== 'All') {
      list = list.filter((b) => b.gradeSource === filter.gradeSource);
    }
    return list;
  },

  async getBatch(id: string): Promise<RawJuteBatch | null> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('raw_jute_batches')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data ? mapBatchRow(data as DbBatchRow) : null;
    }

    const db = loadDatabase();
    return db.batches.find((b) => b.id === id) ?? null;
  },

  async createBatch(
    farmer: UserProfile,
    input: {
      variety: JuteVariety;
      quantity: number;
      unit: 'kg' | 'maund' | 'bale';
      district: string;
      harvestInfo: string;
      expectedPriceBdt: number;
      photos: string[];
      passportSampleId?: string;
    },
  ): Promise<RawJuteBatch> {
    const supabase = getSupabaseClient();
    if (supabase) {
      let passportCode: string | null = null;
      let gradeLabel: string | null = null;
      let gradeSource: RawJuteBatch['gradeSource'] = 'Unavailable';

      if (input.passportSampleId) {
        const { data: sample } = await supabase
          .from('quality_samples')
          .select('id, sample_code, status, prediction_mode, predicted_grade, expert_reviews(confirmed_grade)')
          .eq('id', input.passportSampleId)
          .maybeSingle();

        if (sample) {
          passportCode = sample.sample_code as string;
          const rev = Array.isArray(sample.expert_reviews)
            ? sample.expert_reviews[0]
            : sample.expert_reviews;
          if (sample.status === 'expert_confirmed' && rev?.confirmed_grade) {
            gradeLabel = rev.confirmed_grade as string;
            gradeSource = 'Expert confirmed';
          } else if (sample.prediction_mode === 'simulated_demo' && sample.predicted_grade) {
            gradeLabel = sample.predicted_grade as string;
            gradeSource = 'Simulated';
          }
        }
      }

      const batchCode = `RJ-${input.district.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
      const { data, error } = await supabase
        .from('raw_jute_batches')
        .insert({
          batch_code: batchCode,
          farmer_id: farmer.id,
          farmer_name: farmer.name,
          farmer_phone: farmer.phone ?? '+8801700-000000',
          variety: input.variety,
          quantity: input.quantity,
          unit: input.unit,
          district: input.district,
          harvest_info: input.harvestInfo,
          expected_price_bdt: input.expectedPriceBdt,
          photos: input.photos,
          passport_sample_id: input.passportSampleId ?? null,
          passport_code: passportCode,
          grade_label: gradeLabel,
          grade_source: gradeSource,
          status: 'active',
        })
        .select('*')
        .single();

      if (error) throw new Error(error.message);
      return mapBatchRow(data as DbBatchRow);
    }

    const db = loadDatabase();
    const linkedSample = input.passportSampleId
      ? db.samples.find((s) => s.id === input.passportSampleId)
      : undefined;

    let gradeLabel: string | undefined;
    let gradeSource: RawJuteBatch['gradeSource'] = 'Unavailable';
    if (linkedSample) {
      if (linkedSample.status === 'expert_confirmed' && linkedSample.expertReview) {
        gradeLabel = linkedSample.expertReview.confirmedGrade;
        gradeSource = 'Expert confirmed';
      } else if (linkedSample.predictionMode === 'simulated_demo' && linkedSample.predictedGrade) {
        gradeLabel = linkedSample.predictedGrade;
        gradeSource = 'Simulated';
      }
    }

    const batch: RawJuteBatch = {
      id: generateId('bat'),
      batchCode: `RJ-${input.district.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
      farmerId: farmer.id,
      farmerName: farmer.name,
      farmerPhone: farmer.phone ?? '+8801700-000000',
      variety: input.variety,
      quantity: input.quantity,
      unit: input.unit,
      district: input.district,
      harvestInfo: input.harvestInfo,
      expectedPriceBdt: input.expectedPriceBdt,
      photos: input.photos,
      passportSampleId: linkedSample?.id,
      passportCode: linkedSample?.sampleCode,
      gradeLabel,
      gradeSource,
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    db.batches.unshift(batch);
    saveDatabase(db);
    return batch;
  },

  async sendRequest(
    batchId: string,
    buyer: UserProfile,
    input: {
      requestedQuantity: number;
      offeredPriceBdt: number;
      deliveryNote: string;
    },
  ): Promise<BatchPurchaseRequest> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const batch = await tradingService.getBatch(batchId);
      if (!batch) throw new Error('Batch not found');

      const { data, error } = await supabase
        .from('batch_purchase_requests')
        .insert({
          batch_id: batch.id,
          batch_code: batch.batchCode,
          farmer_id: batch.farmerId || null,
          farmer_name: batch.farmerName,
          farmer_phone: batch.farmerPhone,
          buyer_id: buyer.id,
          buyer_name: buyer.name,
          buyer_phone: buyer.phone ?? '+8801800-000000',
          buyer_role: buyer.role,
          requested_quantity: input.requestedQuantity,
          unit: batch.unit,
          offered_price_bdt: input.offeredPriceBdt,
          delivery_note: input.deliveryNote,
          status: 'pending',
        })
        .select('*')
        .single();

      if (error) throw new Error(error.message);
      return mapPurchaseRequestRow(data as DbPurchaseRequestRow);
    }

    const db = loadDatabase();
    const batch = db.batches.find((b) => b.id === batchId);
    if (!batch) throw new Error('Batch not found');
    const now = new Date().toISOString();

    const request: BatchPurchaseRequest = {
      id: generateId('req'),
      batchId: batch.id,
      batchCode: batch.batchCode,
      farmerId: batch.farmerId,
      farmerName: batch.farmerName,
      farmerPhone: batch.farmerPhone,
      buyerId: buyer.id,
      buyerName: buyer.name,
      buyerPhone: buyer.phone ?? '+8801800-000000',
      buyerRole: buyer.role,
      requestedQuantity: input.requestedQuantity,
      unit: batch.unit,
      offeredPriceBdt: input.offeredPriceBdt,
      deliveryNote: input.deliveryNote,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    db.purchaseRequests.unshift(request);
    db.notifications.unshift({
      id: generateId('not'),
      userId: batch.farmerId,
      title: 'New Purchase Request',
      titleBn: 'নতুন ক্রয়ের প্রস্তাব',
      message: `${buyer.name} offered BDT ${input.offeredPriceBdt}/${batch.unit} for ${batch.batchCode}.`,
      link: '/requests',
      read: false,
      createdAt: now,
    });
    saveDatabase(db);
    return request;
  },

  async listRequests(user: UserProfile): Promise<BatchPurchaseRequest[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase
        .from('batch_purchase_requests')
        .select('*')
        .order('created_at', { ascending: false });

      if (user.role !== 'admin') {
        query = query.or(`farmer_id.eq.${user.id},buyer_id.eq.${user.id}`);
      }

      const { data, error } = await query;
      if (error) throw new Error(error.message);
      const relevant = ((data ?? []) as DbPurchaseRequestRow[]).map(mapPurchaseRequestRow);
      if (user.role === 'admin') return relevant;

      return relevant.map((r) => {
        if (r.status === 'accepted') return r;
        return {
          ...r,
          farmerPhone: r.farmerId === user.id ? r.farmerPhone : 'Hidden until accepted',
          buyerPhone: r.buyerId === user.id ? r.buyerPhone : 'Hidden until accepted',
        };
      });
    }

    const db = loadDatabase();
    if (user.role === 'admin') return db.purchaseRequests;
    const relevant = db.purchaseRequests.filter(
      (r) => r.farmerId === user.id || r.buyerId === user.id,
    );
    return relevant.map((r) => {
      if (r.status === 'accepted') return r;
      return {
        ...r,
        farmerPhone: r.farmerId === user.id ? r.farmerPhone : 'Hidden until accepted',
        buyerPhone: r.buyerId === user.id ? r.buyerPhone : 'Hidden until accepted',
      };
    });
  },

  async respond(
    requestId: string,
    actor: UserProfile,
    decision: 'accepted' | 'rejected' | 'countered',
    options?: { counterPriceBdt?: number; note?: string },
  ): Promise<BatchPurchaseRequest> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('batch_purchase_requests')
        .update({
          status: decision,
          counter_price_bdt: options?.counterPriceBdt ?? null,
          farmer_response_note: options?.note ?? null,
        })
        .eq('id', requestId)
        .select('*')
        .single();

      if (error) throw new Error(error.message);
      return mapPurchaseRequestRow(data as DbPurchaseRequestRow);
    }

    const db = loadDatabase();
    const req = db.purchaseRequests.find((r) => r.id === requestId);
    if (!req) throw new Error('Request not found');
    const now = new Date().toISOString();

    req.status = decision;
    req.counterPriceBdt = options?.counterPriceBdt;
    req.farmerResponseNote = options?.note;
    req.updatedAt = now;

    if (decision === 'accepted') {
      const batch = db.batches.find((b) => b.id === req.batchId);
      if (batch) {
        batch.status = 'reserved';
      }
    }

    const recipientId = actor.id === req.farmerId ? req.buyerId : req.farmerId;
    db.notifications.unshift({
      id: generateId('not'),
      userId: recipientId,
      title: `Trade Request ${decision}`,
      titleBn: `কেনাবেচার প্রস্তাব আপডেট`,
      message: `${actor.name} marked request for ${req.batchCode} as ${decision}.`,
      link: '/requests',
      read: false,
      createdAt: now,
    });

    saveDatabase(db);
    return req;
  },
};
