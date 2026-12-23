/**
 * Canonical server-side product catalog and shipping rates.
 * Prefix with underscore (_) so Vercel does not expose this file as an API route.
 * Prices and shipping costs here are the single source of truth for order creation.
 */

const PAYMENT_METHOD = "كاش عند الاستلام";

const PRODUCTS = {
  "madar-headphones": {
    id: "madar-headphones",
    name: "سماعة أفق اللاسلكية",
    price: 890,
    colors: ["فحمي مطفي", "فضي مصقول", "رملي دافئ"]
  },
  "madar-lamp": {
    id: "madar-lamp",
    name: "مصباح مكتب شعاع",
    price: 420,
    colors: ["نحاسي وكريمي", "أسود مطفي"]
  },
  "madar-watch": {
    id: "madar-watch",
    name: "ساعة نبض الذكية",
    price: 1150,
    colors: ["رملي مع تيتانيوم", "أسود كلاسيكي", "زيتوني داكن"]
  },
  "madar-speaker": {
    id: "madar-speaker",
    name: "مكبّر صوت صدى",
    price: 540,
    colors: ["رمادي وجوز", "بيج دافئ"]
  },
  "madar-bottle": {
    id: "madar-bottle",
    name: "قارورة واحة الحرارية",
    price: 135,
    colors: ["زيتوني مطفي", "كريمي رملي", "فحمي"]
  }
};

const SHIPPING_RATES = {
  "القاهرة": 50,
  "الجيزة": 50,
  "القليوبية": 60,
  "الإسكندرية": 65,
  "الشرقية": 65,
  "الدقهلية": 65,
  "الغربية": 65,
  "المنوفية": 65,
  "البحيرة": 65,
  "كفر الشيخ": 65,
  "دمياط": 65,
  "بورسعيد": 70,
  "الإسماعيلية": 70,
  "السويس": 70,
  "الفيوم": 75,
  "بني سويف": 75,
  "المنيا": 80,
  "أسيوط": 85,
  "سوهاج": 85,
  "قنا": 85,
  "الأقصر": 85,
  "أسوان": 90,
  "البحر الأحمر": 95,
  "مطروح": 95,
  "الوادي الجديد": 95,
  "شمال سيناء": 95,
  "جنوب سيناء": 95
};

module.exports = {
  PAYMENT_METHOD,
  PRODUCTS,
  SHIPPING_RATES
};
