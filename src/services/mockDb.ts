import type {
  AppNotification,
  BatchPurchaseRequest,
  CartItem,
  ComplaintReport,
  CustomBulkRequest,
  GuideArticle,
  MarketPriceRecord,
  Order,
  Product,
  QualitySample,
  RawJuteBatch,
  SellerApplication,
  UserProfile,
} from '../types';

export interface MockDatabase {
  users: Array<UserProfile & { password: string }>;
  currentUserId: string | null;
  samples: QualitySample[];
  products: Product[];
  sellerApplications: SellerApplication[];
  carts: Record<string, CartItem[]>;
  orders: Order[];
  batches: RawJuteBatch[];
  purchaseRequests: BatchPurchaseRequest[];
  customRequests: CustomBulkRequest[];
  marketPrices: MarketPriceRecord[];
  guides: GuideArticle[];
  notifications: AppNotification[];
  complaints: ComplaintReport[];
}

const DB_STORAGE_KEY = 'patshathi_db_v2';

export function createInitialDatabase(): MockDatabase {
  const users: Array<UserProfile & { password: string }> = [
    {
      id: 'u-farmer-1',
      name: 'Rahim Uddin',
      email: 'farmer@patshathi.demo',
      password: 'demo123',
      phone: '+8801711-234501',
      district: 'Faridpur',
      role: 'farmer',
      sellerStatus: 'none',
      preferredLanguage: 'en',
      createdAt: '2026-08-10T08:00:00Z',
    },
    {
      id: 'u-buyer-1',
      name: 'Nusrat Jahan',
      email: 'buyer@patshathi.demo',
      password: 'demo123',
      phone: '+8801812-554410',
      district: 'Dhaka',
      role: 'buyer',
      sellerStatus: 'none',
      preferredLanguage: 'en',
      createdAt: '2026-08-14T10:30:00Z',
    },
    {
      id: 'u-seller-1',
      name: 'Anisur Rahman',
      email: 'seller@patshathi.demo',
      password: 'demo123',
      phone: '+8801911-887766',
      district: 'Tangail',
      role: 'buyer',
      sellerStatus: 'approved',
      preferredLanguage: 'en',
      createdAt: '2026-08-12T09:15:00Z',
    },
    {
      id: 'u-trader-1',
      name: 'Kamal Hossain',
      email: 'trader@patshathi.demo',
      password: 'demo123',
      phone: '+8801611-332211',
      district: 'Narayanganj',
      role: 'trader',
      sellerStatus: 'none',
      preferredLanguage: 'en',
      createdAt: '2026-08-16T12:00:00Z',
    },
    {
      id: 'u-grader-1',
      name: 'Dr. Selina Akter',
      email: 'grader@patshathi.demo',
      password: 'demo123',
      phone: '+8801755-990011',
      district: 'Faridpur',
      role: 'grader',
      sellerStatus: 'none',
      preferredLanguage: 'en',
      createdAt: '2026-08-05T07:00:00Z',
    },
    {
      id: 'u-admin-1',
      name: 'Tariqul Islam',
      email: 'admin@patshathi.demo',
      password: 'demo123',
      phone: '+8801700-112233',
      district: 'Dhaka',
      role: 'admin',
      sellerStatus: 'none',
      preferredLanguage: 'en',
      createdAt: '2026-08-01T06:00:00Z',
    },
  ];

  const samples: QualitySample[] = [
    {
      id: 'smp-101',
      sampleCode: 'PS-FAR-2026-0101',
      ownerId: 'u-farmer-1',
      ownerName: 'Rahim Uddin',
      variety: 'Tossa',
      district: 'Faridpur',
      harvestDate: '2026-11-12',
      harvestNotes: 'Retted for 15 days in clean slow-moving canal water; sun-dried on bamboo racks.',
      images: [
        {
          id: 'img-101-1',
          url: '/images/jute/jute-fibre.jpg',
          caption: 'Full fibre bundle in daylight',
          uploadedAt: '2026-11-28T09:00:00Z',
        },
        {
          id: 'img-101-2',
          url: '/images/jute/jute-drying.jpg',
          caption: 'Drying and lustre check',
          uploadedAt: '2026-11-28T09:02:00Z',
        },
      ],
      measurements: [
        {
          id: 'm-101-1',
          moisturePercent: 12.8,
          strengthGtex: 31.4,
          finenessTex: 2.1,
          lengthCm: 245,
          source: 'manual',
          recordedAt: '2026-11-28T09:05:00Z',
        },
      ],
      observedCharacteristics: ['Golden natural lustre', 'Minimal dark bark at root end', 'Clean separation'],
      predictionMode: 'simulated_demo',
      predictedGrade: 'Bangla Tossa A (BTA)',
      confidencePercent: 86,
      detectedDefects: ['Minor root bark (~4%)'],
      explanation: 'Simulated demo screening based on bright golden colour uniformity and dry fibre feel.',
      status: 'expert_confirmed',
      expertReview: {
        graderId: 'u-grader-1',
        graderName: 'Dr. Selina Akter',
        confirmedGrade: 'Bangla Tossa A (BTA)',
        confirmedMeasurements: {
          moisturePercent: 12.5,
          strengthGtex: 31.8,
          finenessTex: 2.0,
          lengthCm: 248,
        },
        comments: 'Well-retted Tossa batch with uniform lustre and clean root end. Suitable for fine yarn and export-grade sacking.',
        decision: 'expert_confirmed',
        reviewedAt: '2026-11-29T14:20:00Z',
      },
      history: [
        {
          id: 'h-1',
          status: 'draft',
          actorName: 'Rahim Uddin',
          actorRole: 'farmer',
          note: 'Sample created in wizard',
          timestamp: '2026-11-28T08:55:00Z',
        },
        {
          id: 'h-2',
          status: 'submitted',
          actorName: 'Rahim Uddin',
          actorRole: 'farmer',
          note: 'Submitted for expert review',
          timestamp: '2026-11-28T09:10:00Z',
        },
        {
          id: 'h-3',
          status: 'expert_confirmed',
          actorName: 'Dr. Selina Akter',
          actorRole: 'grader',
          note: 'Confirmed as Bangla Tossa A (BTA)',
          timestamp: '2026-11-29T14:20:00Z',
        },
      ],
      createdAt: '2026-11-28T08:55:00Z',
      updatedAt: '2026-11-29T14:20:00Z',
    },
    {
      id: 'smp-102',
      sampleCode: 'PS-JAM-2026-0102',
      ownerId: 'u-farmer-1',
      ownerName: 'Rahim Uddin',
      variety: 'White/Deshi',
      district: 'Jamalpur',
      harvestDate: '2026-11-22',
      harvestNotes: 'Second harvest plot near Brahmaputra char area. Needs grader verification.',
      images: [
        {
          id: 'img-102-1',
          url: '/images/jute/jute-drying.jpg',
          caption: 'Daylight fibre sample',
          uploadedAt: '2026-12-02T11:00:00Z',
        },
      ],
      measurements: [
        {
          id: 'm-102-1',
          moisturePercent: 14.2,
          strengthGtex: 27.5,
          finenessTex: 2.4,
          lengthCm: 215,
          source: 'simulated',
          recordedAt: '2026-12-02T11:05:00Z',
        },
      ],
      observedCharacteristics: ['Creamy white tone', 'Slightly coarse lower stem'],
      predictionMode: 'unavailable',
      detectedDefects: [],
      status: 'submitted',
      history: [
        {
          id: 'h-201',
          status: 'submitted',
          actorName: 'Rahim Uddin',
          actorRole: 'farmer',
          note: 'Submitted for expert grader inspection',
          timestamp: '2026-12-02T11:10:00Z',
        },
      ],
      createdAt: '2026-12-02T11:00:00Z',
      updatedAt: '2026-12-02T11:10:00Z',
    },
  ];

  const sellerApplications: SellerApplication[] = [
    {
      id: 'app-1',
      userId: 'u-seller-1',
      userName: 'Anisur Rahman',
      shopName: 'Tangail Golden Craft',
      ownerName: 'Anisur Rahman',
      description: 'Handwoven jute bags, braided floor rugs, and natural packaging from Tangail women-led artisan groups.',
      contactPhone: '+8801911-887766',
      location: 'Tangail',
      primaryCategory: 'Fashion',
      status: 'approved',
      submittedAt: '2026-09-01T10:00:00Z',
      reviewedAt: '2026-09-02T15:00:00Z',
    },
    {
      id: 'app-2',
      userId: 'u-trader-1',
      userName: 'Kamal Hossain',
      shopName: 'Sonali Eco Packaging Works',
      ownerName: 'Kamal Hossain',
      description: 'Biodegradable jute-cellulose shopping bags and retail mailers.',
      contactPhone: '+8801611-332211',
      location: 'Narayanganj',
      primaryCategory: 'Innovative',
      status: 'pending',
      submittedAt: '2026-12-03T12:30:00Z',
    },
  ];

  const products: Product[] = [
    {
      id: 'prd-1',
      sellerId: 'u-seller-1',
      sellerName: 'Anisur Rahman',
      shopName: 'Tangail Golden Craft',
      name: 'Handwoven Tossa Jute Tote Bag',
      nameBn: 'হাতে বোনা তোষা পাটের টোট ব্যাগ',
      category: 'Fashion',
      description: 'Durable everyday tote bag woven from Bangla Tossa A grade fibre with cotton-lined interior pocket and reinforced handles.',
      descriptionBn: 'উন্নত মানের তোষা পাট দিয়ে তৈরি টেকসই টোট ব্যাগ, ভেতরে কটন লাইনিং ও মজবুত হাতলসহ।',
      priceBdt: 680,
      stock: 24,
      images: ['/images/jute/jute-products.jpg'],
      deliveryEstimate: '3–5 days across Bangladesh',
      customizable: true,
      customizationNote: 'Custom logo screen-printing available for 20+ units.',
      featured: true,
      innovative: false,
      moderationStatus: 'approved',
      archived: false,
      reviews: [
        {
          id: 'rev-1',
          buyerId: 'u-buyer-1',
          buyerName: 'Nusrat Jahan',
          rating: 5,
          comment: 'Very neat stitching and sturdy base. Great for daily office use.',
          verifiedPurchase: true,
          createdAt: '2026-11-18T12:00:00Z',
        },
      ],
      createdAt: '2026-10-05T09:00:00Z',
    },
    {
      id: 'prd-2',
      sellerId: 'u-seller-1',
      sellerName: 'Anisur Rahman',
      shopName: 'Tangail Golden Craft',
      name: 'Biodegradable Sonali Jute Film Bags (Pack of 25)',
      nameBn: 'পচনশীল সোনালী পাটের ব্যাগ (২৫ পিস)',
      category: 'Innovative',
      description: 'Water-resistant, soil-biodegradable cellulose-jute packaging bags inspired by Bangladeshi Sonali Bag innovation.',
      descriptionBn: 'বাংলাদেশের সোনালী ব্যাগ উদ্ভাবন থেকে অনুপ্রাণিত পানি-প্রতিরোধী ও পরিবেশবান্ধব পচনশীল ব্যাগ।',
      priceBdt: 450,
      stock: 40,
      images: ['/images/jute/jute-fibre.jpg'],
      deliveryEstimate: '2–4 days',
      customizable: true,
      customizationNote: 'Retail branding and custom sizes on bulk order.',
      featured: true,
      innovative: true,
      moderationStatus: 'approved',
      archived: false,
      reviews: [],
      createdAt: '2026-10-20T11:00:00Z',
    },
    {
      id: 'prd-3',
      sellerId: 'u-seller-1',
      sellerName: 'Anisur Rahman',
      shopName: 'Tangail Golden Craft',
      name: 'Braided Natural Jute Round Rug (120 cm)',
      nameBn: 'বিনুনি করা গোল পাটের মাদুর (১২০ সেমি)',
      category: 'Home Décor',
      description: 'Hand-braided 120 cm diameter natural golden jute rug suitable for living rooms and study spaces.',
      descriptionBn: 'বসার ঘর বা পড়ার ঘরের জন্য হাতে বোনা ১২০ সেমি প্রাকৃতিক পাটের গোল মাদুর।',
      priceBdt: 1650,
      stock: 10,
      images: ['/images/jute/jute-products.jpg'],
      deliveryEstimate: '4–6 days',
      customizable: false,
      featured: true,
      innovative: false,
      moderationStatus: 'approved',
      archived: false,
      reviews: [],
      createdAt: '2026-11-01T14:00:00Z',
    },
    {
      id: 'prd-4',
      sellerId: 'u-seller-1',
      sellerName: 'Anisur Rahman',
      shopName: 'Tangail Golden Craft',
      name: 'Jute-Composite Acoustic Wall Panel (Set of 2)',
      nameBn: 'পাটের কম্পোজিট অ্যাকোস্টিক ওয়াল প্যানেল',
      category: 'Innovative',
      description: 'Lightweight sound-absorbing interior wall panels pressed from natural jute non-woven felt and bio-resin.',
      descriptionBn: 'প্রাকৃতিক পাটের ফেল্ট ও বায়ো-রেজিন দিয়ে তৈরি শব্দ-নিরোধক ওয়াল প্যানেল।',
      priceBdt: 2400,
      stock: 8,
      images: ['/images/jute/jute-drying.jpg'],
      deliveryEstimate: '5–7 days',
      customizable: true,
      customizationNote: 'Custom panel dimensions available.',
      featured: false,
      innovative: true,
      moderationStatus: 'approved',
      archived: false,
      reviews: [],
      createdAt: '2026-11-10T10:00:00Z',
    },
    {
      id: 'prd-5',
      sellerId: 'u-seller-1',
      sellerName: 'Anisur Rahman',
      shopName: 'Tangail Golden Craft',
      name: 'Woven Jute Coffee Grain Sack (50 kg)',
      nameBn: 'বোনা পাটের শস্য বস্তা (৫০ কেজি)',
      category: 'Packaging',
      description: 'Breathable food-grade hydrocarbon-free jute sack ideal for rice, spices, coffee, and seed storage.',
      descriptionBn: 'চাল, মশলা ও বীজ সংরক্ষণের জন্য শ্বাসপ্রশ্বাসযোগ্য এবং খাদ্য-নিরাপদ পাটের বস্তা।',
      priceBdt: 195,
      stock: 120,
      images: ['/images/jute/jute-fibre.jpg'],
      deliveryEstimate: '2–5 days',
      customizable: true,
      customizationNote: 'Stencil printing for cooperatives.',
      featured: false,
      innovative: false,
      moderationStatus: 'approved',
      archived: false,
      reviews: [],
      createdAt: '2026-11-15T16:00:00Z',
    },
    {
      id: 'prd-6',
      sellerId: 'u-seller-1',
      sellerName: 'Anisur Rahman',
      shopName: 'Tangail Golden Craft',
      name: 'Jute Rope & Bamboo Folding Ottoman',
      nameBn: 'পাটের দড়ি ও বাঁশের ফোল্ডিং টুল',
      category: 'Furniture',
      description: 'Sturdy bamboo frame wrapped in twisted 3-ply jute cordage. Supports up to 100 kg.',
      descriptionBn: '৩-প্লাই পাটের দড়িতে মোড়ানো মজবুত বাঁশের ফ্রেমের বসার টুল।',
      priceBdt: 2150,
      stock: 6,
      images: ['/images/jute/jute-products.jpg'],
      deliveryEstimate: '5–7 days',
      customizable: false,
      featured: false,
      innovative: false,
      moderationStatus: 'approved',
      archived: false,
      reviews: [],
      createdAt: '2026-11-18T12:00:00Z',
    },
  ];

  const orders: Order[] = [
    {
      id: 'ord-1',
      orderNumber: 'PS-ORD-2026-8801',
      buyerId: 'u-buyer-1',
      buyerName: 'Nusrat Jahan',
      buyerPhone: '+8801812-554410',
      shippingAddress: 'House 14, Road 6, Dhanmondi, Dhaka',
      sellerId: 'u-seller-1',
      shopName: 'Tangail Golden Craft',
      items: [
        {
          productId: 'prd-1',
          productName: 'Handwoven Tossa Jute Tote Bag',
          priceBdt: 680,
          quantity: 1,
          image: products[0].images[0],
        },
      ],
      subtotalBdt: 680,
      paymentMethod: 'cash_on_delivery',
      status: 'delivered',
      createdAt: '2026-11-14T09:00:00Z',
      updatedAt: '2026-11-17T16:30:00Z',
    },
  ];

  const batches: RawJuteBatch[] = [
    {
      id: 'bat-1',
      batchCode: 'RJ-FAR-001',
      farmerId: 'u-farmer-1',
      farmerName: 'Rahim Uddin',
      farmerPhone: '+8801711-234501',
      variety: 'Tossa',
      quantity: 35,
      unit: 'maund',
      district: 'Faridpur',
      harvestInfo: 'November 2026 harvest, stored dry on raised wooden pallets.',
      expectedPriceBdt: 3350,
      photos: ['/images/jute/jute-fibre.jpg'],
      passportSampleId: 'smp-101',
      passportCode: 'PS-FAR-2026-0101',
      gradeLabel: 'Bangla Tossa A (BTA)',
      gradeSource: 'Expert confirmed',
      status: 'active',
      createdAt: '2026-11-30T10:00:00Z',
    },
  ];

  const purchaseRequests: BatchPurchaseRequest[] = [
    {
      id: 'req-1',
      batchId: 'bat-1',
      batchCode: 'RJ-FAR-001',
      farmerId: 'u-farmer-1',
      farmerName: 'Rahim Uddin',
      farmerPhone: '+8801711-234501',
      buyerId: 'u-trader-1',
      buyerName: 'Kamal Hossain',
      buyerPhone: '+8801611-332211',
      buyerRole: 'trader',
      requestedQuantity: 20,
      unit: 'maund',
      offeredPriceBdt: 3300,
      deliveryNote: 'Pickup from Faridpur Kanaipur Bazar ghat within 3 days.',
      status: 'pending',
      createdAt: '2026-12-03T15:00:00Z',
      updatedAt: '2026-12-03T15:00:00Z',
    },
  ];

  const customRequests: CustomBulkRequest[] = [
    {
      id: 'cust-1',
      buyerId: 'u-buyer-1',
      buyerName: 'Nusrat Jahan',
      title: '200 Conference Jute Folders with Event Stamp',
      category: 'Lifestyle',
      quantity: 200,
      targetBudgetBdt: 52000,
      specifications: 'A4 size with zipper and single-color green screen print on front.',
      district: 'Dhaka',
      status: 'open',
      responses: [],
      createdAt: '2026-12-01T11:00:00Z',
    },
  ];

  const marketPrices: MarketPriceRecord[] = [
    {
      id: 'mp-1',
      district: 'Faridpur',
      variety: 'Tossa',
      grade: 'BTA',
      pricePerMaundBdt: 3320,
      unit: 'BDT / Maund (40 kg)',
      source: 'Kanaipur Bazar Weekly Bulletin',
      date: '2026-12-03',
      label: 'Verified',
    },
    {
      id: 'mp-2',
      district: 'Jamalpur',
      variety: 'White/Deshi',
      grade: 'BWA',
      pricePerMaundBdt: 2980,
      unit: 'BDT / Maund (40 kg)',
      source: 'Sarishabari Trader Survey',
      date: '2026-12-02',
      label: 'Indicative',
    },
    {
      id: 'mp-3',
      district: 'Tangail',
      variety: 'Tossa',
      grade: 'BTB',
      pricePerMaundBdt: 3140,
      unit: 'BDT / Maund (40 kg)',
      source: 'Regional Cooperative Feed',
      date: '2026-12-03',
      label: 'Indicative',
    },
    {
      id: 'mp-4',
      district: 'Kushtia',
      variety: 'Tossa',
      grade: 'BTS',
      pricePerMaundBdt: 3490,
      unit: 'BDT / Maund (40 kg)',
      source: 'District Market Officer Log',
      date: '2026-12-01',
      label: 'Verified',
    },
    {
      id: 'mp-5',
      district: 'Sirajganj',
      variety: 'White/Deshi',
      grade: 'BWB',
      pricePerMaundBdt: 2860,
      unit: 'BDT / Maund (40 kg)',
      source: 'Local Aratdar Estimate',
      date: '2026-12-03',
      label: 'Indicative',
    },
  ];

  const guides: GuideArticle[] = [
    {
      id: 'guide-1',
      topic: 'retting',
      titleEn: 'Clean Water Retting & Ribbon Retting Practices',
      titleBn: 'পরিষ্কার পানিতে জাগ দেওয়া ও রিবন রেটিং পদ্ধতি',
      summaryEn: 'Proper retting removes pectin cleanly without staining the golden fibre.',
      summaryBn: 'সঠিক জাগ পদ্ধতি পাটের সোনালী রং নষ্ট না করে আঁশকে সহজে আলাদা করে।',
      stepsEn: [
        'Sort harvested stems by thickness and height before bundling (20–25 cm bundle diameter).',
        'Use slow-moving, clean water where possible; avoid muddy pond bottoms by weighting bundles with water hyacinth and bamboo instead of mud clods.',
        'Check fibre separation daily after day 10; over-retting weakens tensile strength.',
        'Wash extracted fibre in clean water immediately after stripping.',
      ],
      stepsBn: [
        'গাছের পুরুত্ব ও উচ্চতা অনুযায়ী বাছাই করে ২০–২৫ সেমি ব্যাসের আঁটি বাঁধুন।',
        'সম্ভব হলে পরিষ্কার ও ধীর প্রবাহের পানি ব্যবহার করুন; কাদার বদলে কচুরিপানা বা বাঁশ দিয়ে আঁটি ডুবিয়ে রাখুন।',
        '১০ দিন পর থেকে প্রতিদিন আঁশ ছাড়ছে কিনা পরীক্ষা করুন; অতিরিক্ত পচালে আঁশের শক্তি কমে যায়।',
        'আঁশ ছাড়ানোর পরপরই পরিষ্কার পানিতে ভালোভাবে ধুয়ে নিন।',
      ],
      verifiedBy: 'Bangladesh Jute Extension Reference',
      updatedAt: '2026-11-20',
    },
    {
      id: 'guide-2',
      topic: 'drying',
      titleEn: 'Sun-Drying Fibre Without Brittle Loss',
      titleBn: 'আঁশের উজ্জ্বলতা বজায় রেখে রোদে শুকানো',
      summaryEn: 'Dry freshly washed jute on elevated bamboo racks to keep dust and moisture away.',
      summaryBn: 'ধোয়া পাট মাটিতে না শুকিয়ে বাঁশের মাচায় শুকালে ধুলাবালি ও আর্দ্রতা কম থাকে।',
      stepsEn: [
        'Hang wet strands over bamboo poles or raised racks rather than directly on bare soil.',
        'Dry in clear sunlight for 2–3 days until fibre moisture drops below roughly 12–14% before bundling.',
        'Turn bundles mid-day so inner strands dry evenly.',
      ],
      stepsBn: [
        'সরাসরি মাটির ওপর না রেখে বাঁশের আড়া বা মাচায় পাট ছড়িয়ে দিন।',
        'রোদে ২–৩ দিন ভালোভাবে শুকান যাতে আঁশ মচমচে না হয়ে স্বাভাবিকভাবে শুষ্ক থাকে।',
        'দুপুরের দিকে আঁশ উল্টে দিন যেন ভেতরের অংশও সমানভাবে শুকায়।',
      ],
      verifiedBy: 'Expert Grader Panel',
      updatedAt: '2026-11-22',
    },
    {
      id: 'guide-3',
      topic: 'storage',
      titleEn: 'Safe Bale Storage to Prevent Mould & Discoloration',
      titleBn: 'ছত্রাক ও বিবর্ণতা এড়াতে নিরাপদ পাট সংরক্ষণ',
      summaryEn: 'Keep dry bales off damp floors and maintain air circulation in godowns.',
      summaryBn: 'শুকনো পাটের গাঁট স্যাঁতসেঁতে মেঝে থেকে উঁচুতে রাখুন এবং বাতাস চলাচল নিশ্চিত করুন।',
      stepsEn: [
        'Stack bales on wooden dunnage or bamboo pallets at least 15 cm above the floor.',
        'Leave a 30 cm gap from exterior walls to prevent damp condensation.',
        'Inspect stored lots weekly during monsoon humidity spikes.',
      ],
      stepsBn: [
        'মেঝে থেকে অন্তত ১৫ সেমি উঁচু কাঠের বা বাঁশের পাটাতনের ওপর গাঁট সাজান।',
        'ঘরের দেয়াল থেকে ৩০ সেমি ফাঁকা রাখুন যাতে স্যাঁতসেঁতে ভাব না লাগে।',
        'বর্ষাকালে প্রতি সপ্তাহে গুদামের পাট পরীক্ষা করুন।',
      ],
      verifiedBy: 'Expert Grader Panel',
      updatedAt: '2026-11-25',
    },
  ];

  const notifications: AppNotification[] = [
    {
      id: 'not-1',
      userId: 'u-farmer-1',
      title: 'Quality Passport Confirmed',
      titleBn: 'মান পাসপোর্ট নিশ্চিত হয়েছে',
      message: 'Dr. Selina Akter confirmed sample PS-FAR-2026-0101 as Bangla Tossa A (BTA).',
      messageBn: 'ড. সেলিনা আক্তার আপনার নমুনা PS-FAR-2026-0101-কে বাংলা তোষা এ (BTA) হিসেবে নিশ্চিত করেছেন।',
      link: '/quality/smp-101',
      read: false,
      createdAt: '2026-11-29T14:22:00Z',
    },
    {
      id: 'not-2',
      userId: 'u-farmer-1',
      title: 'New Purchase Request',
      titleBn: 'নতুন ক্রয়ের প্রস্তাব',
      message: 'Kamal Hossain offered BDT 3,300/maund for 20 maund of RJ-FAR-001.',
      messageBn: 'কামাল হোসেন RJ-FAR-001 ব্যাচের ২০ মণের জন্য মণপ্রতি ৩,৩০০ টাকা প্রস্তাব করেছেন।',
      link: '/requests',
      read: false,
      createdAt: '2026-12-03T15:01:00Z',
    },
    {
      id: 'not-3',
      userId: 'u-grader-1',
      title: 'New Sample Awaiting Review',
      titleBn: 'নতুন নমুনা পর্যালোচনার অপেক্ষায়',
      message: 'Sample PS-JAM-2026-0102 from Jamalpur is in your review queue.',
      messageBn: 'জামালপুরের নমুনা PS-JAM-2026-0102 আপনার পর্যালোচনা তালিকায় রয়েছে।',
      link: '/expert/smp-102',
      read: false,
      createdAt: '2026-12-02T11:12:00Z',
    },
  ];

  return {
    users,
    currentUserId: null,
    samples,
    products,
    sellerApplications,
    carts: {},
    orders,
    batches,
    purchaseRequests,
    customRequests,
    marketPrices,
    guides,
    notifications,
    complaints: [],
  };
}

export function loadDatabase(): MockDatabase {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as MockDatabase;
    }
  } catch {
    // ignore parse/storage errors
  }
  const initial = createInitialDatabase();
  saveDatabase(initial);
  return initial;
}

export function saveDatabase(db: MockDatabase): void {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore quota errors
  }
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
