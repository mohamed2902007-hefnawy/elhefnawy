/**
 * بيانات الموقع المركزية — الحفناوى (Elhefnawy)
 * يمكنك تعديل اسم المتجر، بيانات التواصل، أسعار الشحن، والمنتجات من هذا الملف فقط.
 */

const SITE_DATA = {
  brand: {
    name: "الحفناوى",
    tagline: "منتجات عصرية منتقاة لحياة أذكى وأبسط",
    description:
      "نقدّم مجموعة مختارة بعناية من الإلكترونيات الذكية، إكسسوارات المكتب، ومقتنيات المنزل العصري بتصاميم تجمع بين الجمال الوظيفي والجودة العالية.",
    currency: "جنيها",
    email: "mohamed2902007@gmail.com",
    phone: "01129231778",
    whatsapp: "201129231778",
    instagram: "https://www.instagram.com/mohamed_elhefnawy7",
    tiktok: "https://www.tiktok.com/@mohamed_elhefnawy1",
    address: "مصر، الجيزة",
    year: 2026
  },

  /**
   * إعداد قاعدة البيانات المجانية (Supabase) لحفظ التقييمات والطلبات والنشرة البريدية
   */
  supabase: {
    url: "https://cxvkqpqyjlucdzwfwlwr.supabase.co",
    anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN4dmtxcHF5amx1Y2R6d2Z3bHdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc5MzQ4ODEsImV4cCI6MjExMzUxMDg4MX0.LClMFpqoCuubBi608QQJM6CMXmfWSVsnXaxVydVmEQQ"
  },

  /**
   * إعدادات الشحن والدفع كاش عند الاستلام (COD)
   */
  shipping: {
    paymentMethod: "كاش عند الاستلام",
    governorates: [
      { name: "القاهرة", cost: 50 },
      { name: "الجيزة", cost: 50 },
      { name: "القليوبية", cost: 60 },
      { name: "الإسكندرية", cost: 65 },
      { name: "الشرقية", cost: 65 },
      { name: "الدقهلية", cost: 65 },
      { name: "الغربية", cost: 65 },
      { name: "المنوفية", cost: 65 },
      { name: "البحيرة", cost: 65 },
      { name: "كفر الشيخ", cost: 65 },
      { name: "دمياط", cost: 65 },
      { name: "بورسعيد", cost: 70 },
      { name: "الإسماعيلية", cost: 70 },
      { name: "السويس", cost: 70 },
      { name: "الفيوم", cost: 75 },
      { name: "بني سويف", cost: 75 },
      { name: "المنيا", cost: 80 },
      { name: "أسيوط", cost: 85 },
      { name: "سوهاج", cost: 85 },
      { name: "قنا", cost: 85 },
      { name: "الأقصر", cost: 85 },
      { name: "أسوان", cost: 90 },
      { name: "البحر الأحمر", cost: 95 },
      { name: "مطروح", cost: 95 },
      { name: "الوادي الجديد", cost: 95 },
      { name: "شمال سيناء", cost: 95 },
      { name: "جنوب سيناء", cost: 95 }
    ]
  },

  categories: [
    { id: "all", label: "الكل", icon: "grid" },
    { id: "electronics", label: "إلكترونيات ذكية", icon: "headphones" },
    { id: "desk", label: "إكسسوارات المكتب", icon: "lamp" },
    { id: "home", label: "المنزل العصري", icon: "home" },
    { id: "everyday", label: "العناية اليومية", icon: "briefcase" }
  ],

  products: [
    {
      id: "madar-headphones",
      name: "سماعة أفق اللاسلكية",
      subtitle: "عزل ضوضاء نشط وتصميم مريح من الألومنيوم المصقول",
      category: "electronics",
      categoryLabel: "إلكترونيات ذكية",
      price: 890,
      oldPrice: 1050,
      badge: "الأكثر مبيعاً",
      badgeType: "popular",
      featured: true,
      inStock: true,
      image: "assets/headphones.jpg",
      colors: [
        { name: "فحمي مطفي", hex: "#2A2B2E" },
        { name: "فضي مصقول", hex: "#C8C6C2" },
        { name: "رملي دافئ", hex: "#B9A894" }
      ],
      description:
        "سماعة رأس لاسلكية بتصميم معماري هادئ، توفر صوتاً نقياً متوازناً مع تقنية عزل الضوضاء التكيّفي وبطارية تدوم حتى 40 ساعة من الاستخدام المتواصل.",
      specs: [
        "بلوتوث 5.3 مع اتصال متزامن بجهازين",
        "بطارية حتى 40 ساعة وشحن سريع عبر USB-C",
        "وسائد أذن من الجلد النباتي الفاخر",
        "وزن خفيف 255 جم مع حقيبة سفر قماشية"
      ]
    },
    {
      id: "madar-lamp",
      name: "مصباح مكتب شعاع",
      subtitle: "إضاءة LED دافئة بهيكل من النحاس المصقول",
      category: "desk",
      categoryLabel: "إكسسوارات المكتب",
      price: 420,
      oldPrice: null,
      badge: "جديد",
      badgeType: "new",
      featured: true,
      inStock: true,
      image: "assets/lamp.jpg",
      colors: [
        { name: "نحاسي وكريمي", hex: "#B07D4F" },
        { name: "أسود مطفي", hex: "#242423" }
      ],
      description:
        "مصباح مكتب عصري يجمع بين الدفء البصري والعملية. يتيح لك التحكم بدرجة حرارة الإضاءة وسطوعها بلمسة واحدة ليناسب القراءة والعمل المسائي المريح للعين.",
      specs: [
        "3 درجات حرارة لونية (2700K – 5000K)",
        "تعتيم لمسي سلس مع ذاكرة آخر إعداد",
        "ذراع قابل للإمالة والتدوير بزوايا متعددة",
        "استهلاك منخفض للطاقة بعمر افتراضي 50,000 ساعة"
      ]
    },
    {
      id: "madar-watch",
      name: "ساعة نبض الذكية",
      subtitle: "هيكل تيتانيوم داكن وسوار جلد طبيعي رملي",
      category: "electronics",
      categoryLabel: "إلكترونيات ذكية",
      price: 1150,
      oldPrice: 1290,
      badge: "عرض خاص",
      badgeType: "sale",
      featured: true,
      inStock: true,
      image: "assets/watch.jpg",
      colors: [
        { name: "رملي مع تيتانيوم", hex: "#C2B096" },
        { name: "أسود كلاسيكي", hex: "#1F2022" },
        { name: "زيتوني داكن", hex: "#4D5A47" }
      ],
      description:
        "ساعة ذكية أنيقة تحافظ على مظهر الساعات الكلاسيكية الفاخرة مع تتبّع دقيق للنشاط اليومي، جودة النوم، ومعدل النبض، وشاشة AMOLED واضحة تحت أشعة الشمس.",
      specs: [
        "شاشة AMOLED قياس 1.43 بوصة محمية بزجاج ياقوتي",
        "مقاومة للماء بمعيار 5ATM",
        "بطارية تدوم حتى 12 يوماً",
        "متوافقة مع نظامي iOS و Android"
      ]
    },
    {
      id: "madar-speaker",
      name: "مكبّر صوت صدى",
      subtitle: "نسيج كتان دافئ ولمسة من خشب الجوز الطبيعي",
      category: "home",
      categoryLabel: "المنزل العصري",
      price: 540,
      oldPrice: null,
      badge: "الأكثر مبيعاً",
      badgeType: "popular",
      featured: true,
      inStock: true,
      image: "assets/speaker.jpg",
      colors: [
        { name: "رمادي وجوز", hex: "#7C7974" },
        { name: "بيج دافئ", hex: "#CFC5B6" }
      ],
      description:
        "مكبّر صوت محمول مصمم ليكون قطعة ديكور راقية في غرفة المعيشة أو المكتب. يقدم صوتاً محيطياً 360 درجة بوضوح غني وتوازن مثالي للترددات.",
      specs: [
        "صوت محيطي 360 درجة بقدرة 24 واط",
        "إمكانية ربط مكبّرين معاً بصوت ستيريو",
        "تشغيل متواصل حتى 16 ساعة",
        "مدخل AUX + بلوتوث 5.3 + شحن USB-C"
      ]
    },
    {
      id: "madar-bottle",
      name: "قارورة واحة الحرارية",
      subtitle: "فولاذ مقاوم للصدأ مطفي بغطاء خيزران طبيعي",
      category: "everyday",
      categoryLabel: "العناية اليومية",
      price: 135,
      oldPrice: null,
      badge: "جديد",
      badgeType: "new",
      featured: false,
      inStock: true,
      image: "assets/bottle.jpg",
      colors: [
        { name: "زيتوني مطفي", hex: "#5A654D" },
        { name: "كريمي رملي", hex: "#DCD5C9" },
        { name: "فحمي", hex: "#2D2E30" }
      ],
      description:
        "قارورة حرارية مزدوجة الجدار تحافظ على برودة مشروباتك حتى 24 ساعة وحرارتها حتى 12 ساعة، بطلاء مطفي مقاوم للخدوش وتصميم مريح للحمل اليومي.",
      specs: [
        "سعة 600 مل مثالية للعمل والسفر",
        "فولاذ غذائي 304 خالٍ من مادة BPA",
        "غطاء محكم مانع للتسرّب من الخيزران الطبيعي",
        "عزل مفرغ يمنع تكثّف الرطوبة خارجياً"
      ]
    }
  ],

  testimonials: [],

  faqs: [
    {
      q: "كيف يمكنني طلب منتج من الموقع؟",
      a: "اضغط على «اطلب الآن» داخل صفحة أي منتج، أو أضف المنتجات التي تريدها إلى قائمة الطلبات ثم اضغط على «إتمام الطلب (كاش عند الاستلام)»، واختر محافظتك ليظهر لك السعر الإجمالي شامل الشحن ويتم تسجيل طلبك فوراً."
    },
    {
      q: "ما هي طريقة الدفع المتاحة؟",
      a: "نوفر الدفع كاش عند الاستلام (COD) في جميع المحافظات، حيث تدفع قيمة المنتجات ومصاريف الشحن لمندوب التوصيل عند استلام طلبك."
    },
    {
      q: "هل يتوفر شحن لجميع المحافظات؟",
      a: "نعم، نوفر شحناً سريعاً وموثوقاً إلى جميع محافظات مصر خلال 2 إلى 4 أيام عمل، وتوصيل خلال 24 إلى 48 ساعة داخل القاهرة والجيزة."
    },
    {
      q: "ما هي سياسة الاستبدال والاسترجاع؟",
      a: "يمكن استبدال أو استرجاع أي منتج بحالته الأصلية خلال يومين (48 ساعة) من تاريخ الاستلام، مع التأكد من سلامة المنتج وجميع ملحقاته."
    }
  ]
};