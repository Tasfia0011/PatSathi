export * from './intelligence';
export type UserRole = 'farmer' | 'buyer' | 'trader' | 'grader' | 'admin';

export type SellerApplicationStatus = 'none' | 'pending' | 'approved' | 'rejected';

export type LanguageCode = 'en' | 'bn';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  district?: string;
  role: UserRole;
  sellerStatus: SellerApplicationStatus;
  suspended?: boolean;
  preferredLanguage: LanguageCode;
  avatarUrl?: string;
  authProvider?: string;
  googleSub?: string;
  onboardingCompleted?: boolean;
  credentials?: string;
  createdAt: string;
}

export interface LinkedAuthAccount {
  id: string;
  userId: string;
  provider: 'google' | 'email';
  providerAccountId: string;
  email: string;
  fullName?: string;
  avatarUrl?: string;
  lastSignInAt: string;
  createdAt: string;
}

export type DataLabelType =
  | 'Simulated'
  | 'Sample data'
  | 'Indicative'
  | 'Verified'
  | 'Expert confirmed';

export type JuteVariety = 'Tossa' | 'White/Deshi';

export type SampleStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'expert_confirmed'
  | 'needs_better_sample';

export type MeasurementSource = 'manual' | 'sensor' | 'simulated';

export interface SampleMeasurement {
  id: string;
  moisturePercent?: number;
  strengthGtex?: number;
  finenessTex?: number;
  lengthCm?: number;
  source: MeasurementSource;
  recordedAt: string;
}

export interface SampleImage {
  id: string;
  url: string;
  caption?: string;
  uploadedAt: string;
}

export interface SampleHistoryEntry {
  id: string;
  status: SampleStatus;
  actorName: string;
  actorRole: UserRole;
  note: string;
  timestamp: string;
}

export interface AiVisualObservations {
  colourConsistency: string;
  fibreUniformity: string;
  visibleImpurities: string;
  visibleDamage: string;
}

export interface AiAssessmentReport {
  mode: 'gemini_ai' | 'preliminary_fallback';
  model: string;
  needsApiKey?: boolean;
  visualObservations: AiVisualObservations;
  predictedGrade: string;
  confidencePercent: number;
  detectedDefects: string[];
  explanation: string;
  recommendedNextSteps: string[];
}

export interface PhysicalObservations {
  colourConsistency: string;
  fibreUniformity: string;
  visibleImpurities: string;
  visibleDamage: string;
  physicalNotes?: string;
}

export interface ExpertReviewResult {
  graderId: string;
  graderName: string;
  graderCredentials?: string;
  gradingStandard?: string;
  confirmedGrade: string;
  confirmedMeasurements?: {
    moisturePercent?: number;
    strengthGtex?: number;
    finenessTex?: number;
    lengthCm?: number;
  };
  physicalObservations?: PhysicalObservations;
  agreesWithAi?: boolean;
  aiDisagreementNote?: string;
  comments: string;
  decision: 'expert_confirmed' | 'needs_better_sample';
  reviewedAt: string;
}

export interface QualitySample {
  id: string;
  sampleCode: string;
  ownerId: string;
  ownerName: string;
  variety: JuteVariety;
  district: string;
  harvestDate: string;
  harvestNotes: string;
  images: SampleImage[];
  measurements: SampleMeasurement[];
  observedCharacteristics: string[];
  predictionMode: 'unavailable' | 'simulated_demo' | 'verified';
  predictedGrade?: string;
  confidencePercent?: number;
  detectedDefects: string[];
  explanation?: string;
  aiStatus?: 'not_run' | 'gemini_ai' | 'preliminary_fallback';
  aiModel?: string;
  aiVisualObservations?: AiVisualObservations;
  aiRecommendedSteps?: string[];
  aiGeneratedAt?: string;
  status: SampleStatus;
  expertReview?: ExpertReviewResult;
  history: SampleHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export type ProductCategory =
  | 'Fashion'
  | 'Home Décor'
  | 'Furniture'
  | 'Packaging'
  | 'Lifestyle'
  | 'Innovative';

export interface ProductReview {
  id: string;
  buyerId: string;
  buyerName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface Product {
  id: string;
  sellerId: string;
  sellerName: string;
  shopName: string;
  name: string;
  nameBn?: string;
  category: ProductCategory;
  description: string;
  descriptionBn?: string;
  priceBdt: number;
  stock: number;
  images: string[];
  deliveryEstimate: string;
  customizable: boolean;
  customizationNote?: string;
  featured: boolean;
  innovative: boolean;
  moderationStatus: 'approved' | 'pending' | 'flagged';
  archived: boolean;
  reviews: ProductReview[];
  createdAt: string;
}

export interface SellerApplication {
  id: string;
  userId: string;
  userName: string;
  shopName: string;
  ownerName: string;
  description: string;
  contactPhone: string;
  location: string;
  logoUrl?: string;
  primaryCategory: ProductCategory;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  submittedAt: string;
  reviewedAt?: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
  customNote?: string;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancel_requested'
  | 'cancelled';

export interface OrderItem {
  productId: string;
  productName: string;
  priceBdt: number;
  quantity: number;
  image: string;
  customNote?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  shippingAddress: string;
  sellerId: string;
  shopName: string;
  items: OrderItem[];
  subtotalBdt: number;
  paymentMethod: 'cash_on_delivery' | 'arranged_with_seller';
  status: OrderStatus;
  cancelReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RawJuteBatch {
  id: string;
  batchCode: string;
  farmerId: string;
  farmerName: string;
  farmerPhone: string;
  variety: JuteVariety;
  quantity: number;
  unit: 'kg' | 'maund' | 'bale';
  district: string;
  harvestInfo: string;
  expectedPriceBdt: number;
  photos: string[];
  passportSampleId?: string;
  passportCode?: string;
  gradeLabel?: string;
  gradeSource: DataLabelType | 'Unavailable';
  status: 'active' | 'reserved' | 'sold';
  createdAt: string;
}

export interface BatchPurchaseRequest {
  id: string;
  batchId: string;
  batchCode: string;
  farmerId: string;
  farmerName: string;
  farmerPhone: string;
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  buyerRole: UserRole;
  requestedQuantity: number;
  unit: 'kg' | 'maund' | 'bale';
  offeredPriceBdt: number;
  deliveryNote: string;
  status: 'pending' | 'accepted' | 'rejected' | 'countered';
  counterPriceBdt?: number;
  farmerResponseNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomBulkRequest {
  id: string;
  buyerId: string;
  buyerName: string;
  title: string;
  category: ProductCategory;
  quantity: number;
  targetBudgetBdt?: number;
  specifications: string;
  district: string;
  status: 'open' | 'quoted' | 'closed';
  responses: Array<{
    id: string;
    sellerId: string;
    shopName: string;
    quotedPriceBdt: number;
    leadTimeDays: number;
    note: string;
    createdAt: string;
  }>;
  createdAt: string;
}

export interface MarketPriceRecord {
  id: string;
  district: string;
  variety: JuteVariety;
  grade: string;
  pricePerMaundBdt: number;
  unit: string;
  source: string;
  date: string;
  label: 'Verified' | 'Indicative';
}

export interface GuideArticle {
  id: string;
  topic: 'retting' | 'drying' | 'storage' | 'grading';
  titleEn: string;
  titleBn: string;
  summaryEn: string;
  summaryBn: string;
  stepsEn: string[];
  stepsBn: string[];
  verifiedBy: string;
  updatedAt: string;
}

export type GuideRequestTopic =
  | 'retting'
  | 'drying'
  | 'storage'
  | 'grading'
  | 'pest_disease'
  | 'other';

export interface GuideRequest {
  id: string;
  requesterId?: string;
  requesterName: string;
  district: string;
  topic: GuideRequestTopic;
  title: string;
  details: string;
  status: 'open' | 'answered' | 'published';
  answerNote?: string;
  answeredBy?: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  titleBn?: string;
  message: string;
  messageBn?: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface ComplaintReport {
  id: string;
  reporterId: string;
  reporterName: string;
  targetType: 'product' | 'batch' | 'user';
  targetId: string;
  reason: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
}

export type CommunityCategory = 'cultivation' | 'retting' | 'quality' | 'market';

export interface CommunityComment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl?: string;
  authorDistrict?: string;
  content: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl?: string;
  authorDistrict?: string;
  authorRole?: UserRole;
  category: CommunityCategory;
  content: string;
  imageUrl?: string;
  likesCount: number;
  likedByMe: boolean;
  commentsCount: number;
  comments: CommunityComment[];
  createdAt: string;
  updatedAt: string;
}

export type CommunityReportReason = 'inappropriate' | 'spam' | 'misleading' | 'other';

export interface CommunityReport {
  id: string;
  postId?: string;
  reporterId: string;
  reporterName: string;
  reason: CommunityReportReason;
  details?: string;
  postContentSnapshot: string;
  postImageSnapshot?: string;
  postAuthorId?: string;
  postAuthorName: string;
  postAuthorDistrict?: string;
  status: 'open' | 'removed' | 'dismissed';
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}
