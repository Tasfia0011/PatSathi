import { useEffect } from "react";
import { useTranslation } from "react-i18next";

// Safety net for legacy UI copy that was written directly into JSX instead of
// using i18next keys. It only changes visible UI text/labels, never form values
// or application data.
const translations: Record<string, string> = {
  "Variety / Grade": "জাত / গ্রেড",
  Variety: "জাত",
  Price: "দাম",
  Unit: "একক",
  Fashion: "ফ্যাশন",
  "Home Décor": "গৃহসজ্জা",
  Furniture: "আসবাবপত্র",
  Packaging: "প্যাকেজিং",
  Lifestyle: "জীবনধারা",
  Innovative: "উদ্ভাবনী",
  All: "সবগুলো",
  Selected: "নির্বাচিত",
  Sort: "সাজান",
  Quantity: "পরিমাণ",
  "Seller:": "বিক্রেতা:",
  "Seller quotes": "বিক্রেতার দরপ্রস্তাব",
  "Requested by": "অনুরোধকারী",
  "Lead time:": "সরবরাহের সময়:",
  days: "দিন",
  "Submit request": "অনুরোধ জমা দিন",
  "Send quote": "দরপ্রস্তাব পাঠান",
  "Send seller quote": "বিক্রেতার দরপ্রস্তাব পাঠান",
  "New custom request": "নতুন কাস্টম অনুরোধ",
  "Custom & Bulk Jute Product Requests":
    "পাটপণ্যের কাস্টম ও বাল্ক অর্ডারের অনুরোধ",
  "Request custom branding, corporate packaging, or bulk artisan orders.":
    "নিজস্ব ব্র্যান্ডিং, প্রাতিষ্ঠানিক প্যাকেজিং অথবা কারুশিল্প পণ্যের বাল্ক অর্ডারের অনুরোধ জানান।",
  "Post custom / bulk request": "কাস্টম / বাল্ক অনুরোধ প্রকাশ করুন",
  "No custom requests posted yet": "এখনো কোনো কাস্টম অনুরোধ প্রকাশ করা হয়নি",
  "Choose up to 3 samples": "সর্বোচ্চ ৩টি নমুনা নির্বাচন করুন",
  "Sample ID": "নমুনা আইডি",
  Moisture: "আর্দ্রতা",
  Length: "দৈর্ঘ্য",
  Grade: "গ্রেড",
  "In this competition version, physical IoT sensor hardware is out of scope. You can still record manual measurements or test with clearly labelled simulated readings inside the Sample Assessment Wizard.":
    "প্রতিযোগিতার এই সংস্করণে বাস্তব আইওটি সেন্সর হার্ডওয়্যার অন্তর্ভুক্ত নয়। তবে নমুনা মূল্যায়ন ধাপে নিজে পরিমাপ লিখতে পারবেন অথবা স্পষ্টভাবে সিমুলেটেড হিসেবে চিহ্নিত নমুনা রিডিং পরীক্ষা করতে পারবেন।",
  "Open Sample Wizard": "নমুনা মূল্যায়ন খুলুন",
  "No raw-jute batches match your filters":
    "আপনার নির্বাচিত ফিল্টারের সঙ্গে মেলে এমন কাঁচা পাটের ব্যাচ নেই",
  "No samples available": "কোনো নমুনা পাওয়া যায়নি",
  "Connected Sign-In Accounts": "সংযুক্ত সাইন-ইন অ্যাকাউন্ট",
  "Connect Google Account": "গুগল অ্যাকাউন্ট সংযুক্ত করুন",
  "Connecting...": "সংযুক্ত হচ্ছে...",
  "No linked sign-in providers recorded yet.":
    "এখনো কোনো সাইন-ইন সেবা সংযুক্ত করা হয়নি।",
  "Preferred language / ভাষা": "পছন্দের ভাষা",
  English: "ইংরেজি",
  "Role:": "ভূমিকা:",
  "Harvest & storage info": "ফসল সংগ্রহ ও সংরক্ষণের তথ্য",
  "Batch photos": "ব্যাচের ছবি",
  "Choose JPG, PNG, WebP (max 5 MB)":
    "JPG, PNG বা WebP নির্বাচন করুন (সর্বোচ্চ ৫ এমবি)",
  Camera: "ক্যামেরা",
  "No samples available to compare": "তুলনা করার মতো কোনো নমুনা নেই",
  "Trade Smart. Grow Better.": "বুদ্ধিমত্তার সাথে বাণিজ্য করুন, ভালো ফলন গড়ুন।",
  "Open Guides": "নির্দেশিকা খুলুন",
  "Trading Tips for Buyers & Mills": "ক্রেতা ও মিলের জন্য বাণিজ্য পরামর্শ",
  "Need help comparing grades or retting standards? Ask PatShathi Guides & Gemini Helper.":
    "গ্রেড তুলনা বা জাগ দেওয়ার মানদণ্ড বুঝতে সাহায্য দরকার? পাটসাথী নির্দেশিকা ও জেমিনি সহায়কের সাহায্য নিন।",
  "Check linked Quality Passports, compare district maund rates in Market Insights, and verify moisture (≤14%) before confirming bulk transport.":
    "সংযুক্ত মান পাসপোর্ট পরীক্ষা করুন, বাজার তথ্যে জেলাভিত্তিক মণপ্রতি দর তুলনা করুন এবং বাল্ক পরিবহনের আগে আর্দ্রতা (≤১৪%) নিশ্চিত করুন।",
  "Profile and language preferences saved":
    "প্রোফাইল ও ভাষার পছন্দ সংরক্ষণ করা হয়েছে",
  "Professional Credentials (shown on verified grading reports)":
    "পেশাগত যোগ্যতা (যাচাইকৃত গ্রেডিং প্রতিবেদনে দেখানো হবে)",
  Pending: "অপেক্ষমাণ",
  Normal: "স্বাভাবিক",
  Elevated: "বেশি",
  "Week 1": "১ম সপ্তাহ",
  "Week 2": "২য় সপ্তাহ",
  "Week 3": "৩য় সপ্তাহ",
  "Week 4": "৪র্থ সপ্তাহ",
  Faridpur: "ফরিদপুর",
  Tangail: "টাঙ্গাইল",
  Sirajganj: "সিরাজগঞ্জ",
  Jamalpur: "জামালপুর",
  Kushtia: "কুষ্টিয়া",
  Dhaka: "ঢাকা",
  Tossa: "তোষা",
  Deshi: "দেশি",
  "White/Deshi": "সাদা/দেশি",
  "BDT / Maund (40 kg)": "টাকা / মণ (৪০ কেজি)",
  "Maund (40 kg)": "মণ (৪০ কেজি)",
  "VARIETY / GRADE": "জাত / গ্রেড",
  PRICE: "দাম",
  UNIT: "একক",
  STATUS: "অবস্থা",
  Source: "তথ্যের উৎস",
  "Kanaipur Bazar Weekly Bulletin":
    "কানাইপুর বাজারের সাপ্তাহিক মূল্য প্রতিবেদন",
  "Regional Cooperative Feed": "আঞ্চলিক সমবায় তথ্য",
  "Sarishabari Trader Survey": "সরিষাবাড়ী ব্যবসায়ী জরিপ",
  "Local Aratdar Estimate": "স্থানীয় আড়তদারের অনুমান",
  "District Market Officer Log": "জেলা বাজার কর্মকর্তার নথি",
  "Kenaipur Bazar Weekly Bulletin": "কেনাইপুর বাজারের সাপ্তাহিক বুলেটিন",
  Verified: "যাচাইকৃত",
  "Indicative price": "সূচক মূল্য",
  Indicative: "সূচক",
  Seller: "বিক্রেতা",
  "In stock": "মজুত আছে",
  "Expected delivery:": "সম্ভাব্য সরবরাহ:",
  "Customization available": "কাস্টমাইজেশনের সুবিধা আছে",
  "Customization note (optional)": "কাস্টমাইজেশনের নোট (ঐচ্ছিক)",
  "AI Jute Vision — YOLO26s-seg": "এআই পাট বিশ্লেষণ — YOLO26s-seg",
  "Analysis Results": "বিশ্লেষণের ফলাফল",
  "Run YOLO26s-seg": "YOLO26s-seg চালান",
  "Upload Image": "ছবি আপলোড করুন",
  Upload: "আপলোড",
  "Detected objects": "শনাক্তকৃত বস্তু",
  "Confidence score": "নির্ভরযোগ্যতার স্কোর",
  "Detected defects": "শনাক্তকৃত ত্রুটি",
  "Retting Information": "জাগ দেওয়ার তথ্য",
  "Retting Progress": "জাগ দেওয়ার অগ্রগতি",
  "Retting Method": "জাগ দেওয়ার পদ্ধতি",
  "Water Temperature (°C)": "পানির তাপমাত্রা (°C)",
  "Water pH": "পানির পিএইচ",
  "Water Clarity": "পানির স্বচ্ছতা",
  "Days in Water": "পানিতে থাকার দিন",
  "Batch History & Comparison": "ব্যাচের ইতিহাস ও তুলনা",
  Batch: "ব্যাচ",
  "Water & Days": "পানি ও দিন",
  Progress: "অগ্রগতি",
  "Expected Grade": "প্রত্যাশিত মান",
  Risk: "ঝুঁকি",
  Cost: "খরচ",
  "Waste Information": "বর্জ্যের তথ্য",
  "Waste Type": "বর্জ্যের ধরন",
  "Waste Quantity (kg)": "বর্জ্যের পরিমাণ (কেজি)",
  "Waste Moisture (%)": "বর্জ্যের আর্দ্রতা (%)",
  "Water Used in Batch (litres)": "ব্যাচে ব্যবহৃত পানি (লিটার)",
  "Clean Fibre Output (kg)": "পরিষ্কার আঁশের উৎপাদন (কেজি)",
  "Electricity / Pump Power (kWh)": "বিদ্যুৎ / পাম্পের শক্তি (kWh)",
  "Waste Photo (optional)": "বর্জ্যের ছবি (ঐচ্ছিক)",
  "Save Waste & Eco Data": "বর্জ্য ও পরিবেশগত তথ্য সংরক্ষণ করুন",
  "Waste Utilization Rate": "বর্জ্য ব্যবহারের হার",
  "Environmental Impact": "পরিবেশগত প্রভাব",
  "Advice & Tips": "পরামর্শ ও টিপস",
  "Sustainable Farming Guide": "টেকসই চাষাবাদ নির্দেশিকা দেখুন",
  "Waste Net Recovery Value (BDT)":
    "বর্জ্য থেকে সম্ভাব্য পুনরুদ্ধার মূল্য (টাকা)",
  "Mill Demand Analyzer": "মিলের চাহিদা বিশ্লেষক",
  "Required Variety": "প্রয়োজনীয় জাত",
  "Minimum Quantity (maund)": "সর্বনিম্ন পরিমাণ (মণ)",
  "Maximum Unit Price (BDT)": "সর্বোচ্চ একক মূল্য (টাকা)",
  "Expert-confirmed passport required": "বিশেষজ্ঞ-নিশ্চিত পাসপোর্ট আবশ্যক",
  "Production Planner & Stock Gap": "উৎপাদন পরিকল্পনা ও মজুদের ঘাটতি",
  "Daily Spinning / Loom Capacity (kg/day)":
    "দৈনিক স্পিনিং / তাঁতের সক্ষমতা (কেজি/দিন)",
  "Current Raw Jute Stock (maund)": "বর্তমান কাঁচা পাটের মজুত (মণ)",
  "Current Mill Orders (kg)": "চলমান মিল অর্ডার (কেজি)",
  "8-Week Stock Forecast (kg)": "৮-সপ্তাহের মজুদ পূর্বাভাস (কেজি)",
  "Machine Maintenance Alerts": "মেশিন রক্ষণাবেক্ষণ সতর্কতা",
  "Add 24 hours": "২৪ ঘণ্টা যোগ করুন",
  "Service Complete": "সার্ভিস সম্পন্ন",
  "Production Loss Analyzer": "উৎপাদন ক্ষতি বিশ্লেষক",
  "Production Stage": "উৎপাদনের ধাপ",
  "Input (kg)": "ইনপুট (কেজি)",
  "Output (kg)": "আউটপুট (কেজি)",
  Loss: "ক্ষতি",
  Reason: "কারণ",
  "Hard barky root ends separated for batching.":
    "ব্যাচ তৈরির সময় শক্ত ও বাকলযুক্ত শিকড়ের অংশ আলাদা করা হয়েছে।",
  "Short caddies and dust extraction.": "ছোট আঁশের অংশ ও ধুলা অপসারণ।",
  "Yarn breaks during high-speed drafting.":
    "উচ্চগতিতে সুতা টানার সময় সুতা ছিঁড়ে যায়।",
  "Smart Buyer Matching": "স্মার্ট ক্রেতা মিল",
  "Batch Comparison": "ব্যাচ তুলনা",
  "No raw-jute trade requests yet": "এখনো কোনো কাঁচা পাট কেনাবেচার অনুরোধ নেই",
  "No linked passport": "কোনো মান পাসপোর্ট যুক্ত নেই",
  "Linking an expert-confirmed passport builds buyer confidence.":
    "বিশেষজ্ঞ-নিশ্চিত মান পাসপোর্ট যুক্ত করলে ক্রেতার আস্থা বাড়ে।",
  "Harvest month, storage condition, pickup ghat...":
    "ফসল কাটার মাস, সংরক্ষণের অবস্থা, সংগ্রহের ঘাট...",
  "Live Moisture Probe Sync": "লাইভ আর্দ্রতা সেন্সর সংযোগ",
  "Direct physical IoT moisture hardware integration is planned for a future release.":
    "বাস্তব আইওটি আর্দ্রতা সেন্সরের সংযোগ ভবিষ্যৎ সংস্করণে যুক্ত করার পরিকল্পনা রয়েছে।",
  "Live Moisture Probe": "লাইভ আর্দ্রতা সেন্সর",
  "Coming Soon": "শীঘ্রই আসছে",
  "Shop / Organization Name": "দোকান / প্রতিষ্ঠানের নাম",
  "Owner Name": "মালিকের নাম",
  "Shop Description": "দোকানের বিবরণ",
  "Contact Number": "যোগাযোগের নম্বর",
  "Workshop Address / District": "কারখানার ঠিকানা / জেলা",
  "Main Product Category": "প্রধান পণ্যের বিভাগ",
  "Mobile Number": "মোবাইল নম্বর",
  "Accounts linked to your PatShathi profile for future sign-in.":
    "ভবিষ্যতে সাইন-ইন করার জন্য আপনার পাটসাথী প্রোফাইলে যুক্ত অ্যাকাউন্টসমূহ।",
  "Email & Password": "ইমেইল ও পাসওয়ার্ড",
  Saved: "সংরক্ষিত",
  "Faridpur Plot-3 Tossa": "ফরিদপুর প্লট-৩ তোষা",
  "Bangla White B / C (Indicative)": "বাংলা সাদা বি / সি (সূচক)",
  "Bangla Tossa A / B (Indicative)": "বাংলা তোষা এ / বি (সূচক)",
};

const entries = Object.entries(translations).sort(
  (a, b) => b[0].length - a[0].length,
);
const reverse = Object.fromEntries(entries.map(([en, bn]) => [bn, en]));

function convert(value: string, lang: string) {
  const map = lang === "bn" ? translations : reverse;
  let result = value;
  for (const [from, to] of Object.entries(map).sort(
    (a, b) => b[0].length - a[0].length,
  )) {
    if (result === from) return to;
  }
  // Replace known labels inside mixed text nodes, preserving names/numbers.
  for (const [from, to] of Object.entries(map).sort(
    (a, b) => b[0].length - a[0].length,
  )) {
    if (from.length < 4) continue;
    result = result.replaceAll(from, to);
  }
  return result;
}

export function AutoLocalize() {
  const { i18n } = useTranslation();
  useEffect(() => {
    const root = document.querySelector("main");
    if (!root) return;
    const lang = i18n.language === "bn" ? "bn" : "en";
    const process = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const parent = node.parentElement;
        if (
          !parent ||
          ["SCRIPT", "STYLE", "TEXTAREA", "INPUT"].includes(parent.tagName) ||
          parent.closest("[data-no-autolocalize]")
        )
          return;
        const original = node.nodeValue ?? "";
        const updated = convert(original, lang);
        if (updated !== original) node.nodeValue = updated;
      } else if (node instanceof HTMLElement || node instanceof SVGElement) {
        if (
          node.hasAttribute("data-no-autolocalize") ||
          node.closest("[data-no-autolocalize]")
        ) {
          return;
        }
        for (const attr of ["placeholder", "aria-label", "title"]) {
          const value = node.getAttribute(attr);
          if (value) {
            const updated = convert(value, lang);
            if (updated !== value) node.setAttribute(attr, updated);
          }
        }
        if (node.childNodes.length) node.childNodes.forEach(process);
      }
    };
    process(root);
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "characterData" || mutation.type === "attributes")
          process(mutation.target);
        mutation.addedNodes.forEach(process);
      }
    });
    observer.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["placeholder", "aria-label", "title"],
    });
    return () => observer.disconnect();
  }, [i18n.language]);
  return null;
}
