# PatShathi (পাটসাথী)
**Connecting Bangladesh’s Jute Ecosystem**

PatShathi is a digital platform designed to support the people and businesses involved in Bangladesh’s jute value chain. It brings together jute quality assessment, professional grading, retting and processing support, mill-planning tools, trading, marketplace services, farmer resources, and sustainability features in one web application.

> **Project team:** Dale & Larry  
> **Competition:** TechArenaX Vibe Coding Challenge — Season 01  
> **Category:** Power Everyday Business → Agriculture & Local Supply Chains

---
## Live Demo

**[Visit PatSathi on Netlify](https://celebrated-maamoul-1fb9f8.netlify.app/)**

The live demo lets visitors explore the platform directly in a web browser. No local installation is needed to view the deployed website.


## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [User Roles](#user-roles)
- [Technology Stack](#technology-stack)
- [User Roles](#user-roles)
- [Project Structure](#project-structure)
- [AI and Assessment Notes](#ai-and-assessment-notes)
- [Configuration Notes](#configuration-notes)


---

## Overview

The jute supply chain involves farmers, graders, traders, buyers, and mills. Each participant has different needs, from understanding fibre quality and managing retting to finding buyers and planning production.

PatShathi aims to connect these activities through a shared digital platform. It combines practical workflow tools with AI-assisted features and supports both **English and Bangla**.

## Key Features

### 1. Jute Quality Intelligence

- Submit jute samples with relevant details, measurements, and photographs.
- View sample records and quality reports.
- Explore an AI-assisted fibre defect heatmap and visual analysis.
- Review detailed fibre insights and quality recommendations.
- Compare batches and inspect quality consistency.
- Use the FibreBlend Optimizer and Yarn Property Predictor.

### 2. Professional Jute Grading

- Dedicated expert-grader queue and sample-review workflow.
- Review submitted sample information and assessment details.
- Record a professional grading assessment.
- Generate a quality report and QR-linked Quality Passport.

AI-assisted screening is intended to support the workflow; it does not replace professional grading or independently certify a commercial grade.

### 3. Retting and Processing Intelligence

- RettingSense inputs and estimated retting progress.
- Retting water assessment and recommendations.
- Drying-condition assessment.
- Processing cost calculation.
- Save and review retting records and compare batches.

### 4. Smart Mill Tools

- Mill requirement analysis.
- Production planning and stock-gap calculation.
- Four-week inventory forecasting.
- Machine maintenance tracking and alerts.
- Production-loss logging and analysis.

### 5. Trading Intelligence

- Smart buyer and batch matching.
- Price negotiation assistance.
- Bulk purchase planning.
- Indicative demand forecasting.
- Export-readiness checklist.

### 6. Marketplace and Seller Management

- Browse jute-related products and view product details.
- Submit and manage custom requests.
- Publish raw-jute batches for trading.
- View batch details and trade requests.
- Seller application and seller dashboard.
- Manage seller products and orders.
- Cart, checkout, and order workflows.

### 7. Farmers Community and Learning

- Community feed and post interactions.
- Farmer guides covering practical jute-related topics.
- Guide requests.
- AI-powered farmer assistance.
- Voice input and spoken responses where supported by the browser/device.

### 8. Market Insights and Sustainability

- Market-price records, charts, and tables.
- Record jute waste information.
- Explore waste utilization and reuse recommendations.
- Review estimated recoverable value and saved waste records.

### 9. Bilingual Interface

- English and Bangla interface support.
- Language preference handled through the app’s localization system.

### 10. Role-Based Access

The application defines the following user roles:

- **Farmer**
- **Buyer**
- **Trader**
- **Grader**
- **Admin**

Access to selected pages and workflows is restricted according to role and, for seller tools, seller approval status.

---

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React 19, TypeScript |
| Build tool | Vite 6 |
| Styling | Tailwind CSS 4 |
| Routing | React Router 7 |
| Data fetching and caching | TanStack Query |
| Backend services | Supabase |
| Forms and validation | React Hook Form, Zod |
| Localization | i18next, react-i18next |
| Charts | Recharts |
| Icons | Lucide React |
| QR codes | qrcode.react |
| AI assistant | Gemini integration (when configured) |
| Image analysis | YOLO26s-seg integration point with browser-side fallback analysis |

---

## Project Structure

```text
PatSathi-main/
├── public/
├── src/
│   ├── app/
│   │   ├── AuthContext.tsx
│   │   └── RouteGuards.tsx
│   ├── components/
│   │   ├── assistant/
│   │   ├── layout/
│   │   ├── quality/
│   │   └── ui/
│   ├── features/
│   │   ├── admin/
│   │   ├── assistant/
│   │   ├── auth/
│   │   ├── cart/
│   │   ├── community/
│   │   ├── expert/
│   │   ├── insights/
│   │   ├── landing/
│   │   ├── market/
│   │   ├── mill/
│   │   ├── processing/
│   │   ├── quality/
│   │   ├── seller/
│   │   ├── sustainability/
│   │   └── trading/
│   ├── i18n/
│   ├── services/
│   ├── types/
│   ├── utils/
│   ├── App.tsx
│   └── main.tsx
├── package.json
├── tsconfig.json
└── vite.config.ts
```

### Main application areas

| Directory | Responsibility |
|---|---|
| `features/quality/` | Sample submission, reports, quality intelligence, batch comparison, sensors |
| `features/expert/` | Expert-grader queue and review |
| `features/processing/` | Retting, drying, processing costs, and retting history |
| `features/mill/` | Mill planning, inventory, maintenance, and production loss |
| `features/trading/` | Raw-jute batches, trading intelligence, and trade requests |
| `features/market/` | Marketplace, product details, and custom requests |
| `features/seller/` | Seller application, dashboard, products, and orders |
| `features/community/` | Farmer community |
| `features/assistant/` | Farmer guides and AI assistant |
| `features/insights/` | Market insights |
| `features/sustainability/` | Waste and sustainability tools |
| `features/admin/` | Administrative pages |
| `services/` | Supabase access and application service logic |
| `app/` | Authentication context and route guards |
| `i18n/` | English and Bangla localization |

---

## User Roles

PatShathi supports role-based experiences for:
- Farmers
- Buyers
- Traders
- Graders
- Administrators
---

Seller-management features are available through the seller approval flow.

## AI and Assessment Notes

PatShathi includes AI-assisted and rule-based decision-support features. Their behavior depends on the relevant service configuration.

- **Jute sample assessment:** The application can use a configured Supabase Edge Function or Gemini integration. A local preliminary fallback is also present.
- **Fibre heatmap:** The project includes a YOLO26s-seg integration point. When `VITE_YOLO26_API_URL` is configured, the application can send an image to that endpoint. The source also includes browser-side pixel-grid analysis and a fallback preview; this should not be represented as a trained YOLO model running locally.
- **Farmer assistant:** The assistant can use a configured API or Gemini integration and includes local knowledge fallback behavior.
- **Processing and planning tools:** Some outputs are calculated within the application from user-provided inputs and available records.

AI outputs and estimates should be treated as decision-support information, not as certified laboratory results, guaranteed market prices, or a substitute for professional agricultural or grading advice.

---

## Configuration Notes

Before deploying the application:

1. Configure the Supabase project and required database schema.
2. Set up authentication providers and redirect URLs.
3. Configure storage buckets and access policies for uploaded images.
4. Apply appropriate Row Level Security policies.
5. Configure any required Supabase Edge Functions.
6. Add optional Gemini or image-inference integrations only through secure configuration.
7. Test each user role and protected workflow.
8. Verify that the application handles missing integrations and empty data states correctly.

Do not use real farmer, buyer, or business data in a public demo unless you have permission to do so.


##  AI & Development Tools

- **ChatGPT:** Feature planning, UI/UX ideas, code generation, debugging, and documentation.
- **Claude:** Code development, feature implementation, refinement, and troubleshooting.
- **Google Antigravity:** AI-assisted application development, code editing, and debugging.
- **Supabase:** Backend-as-a-Service (BaaS) for PostgreSQL database management, user authentication, and storing application data.

### Application of Technologies
These technologies supported the development of PatSathi's Dashboard, Jute Quality AI, RettingSense, Smart Mill, Trading & Export AI, Farmer Help Bot, Marketplace, user authentication, and data management.
---


## Team

**Dale & Larry**

Built for the **TechArenaX Vibe Coding Challenge — Season 01**.

**PatShathi — Connecting the people. Empowering the ecosystem.**
