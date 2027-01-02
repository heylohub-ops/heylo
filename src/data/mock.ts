/**
 * Demo content for the landing page. All names are fictional placeholders.
 * Shapes mirror the planned Supabase tables so swapping to real queries is a drop-in.
 */

export type KnownCategorySlug =
  | "actors"
  | "creators"
  | "singers"
  | "cricketers"
  | "comedians"
  | "sports"
  | "hosts"
  | "financial-gurus";

export type CategorySlug = KnownCategorySlug | (string & {});

export interface Category {
  slug: CategorySlug;
  name: string;
}

export interface Talent {
  id: string;
  slug: string;
  name: string;
  category: CategorySlug;
  categoryLabel: string;
  avatarUrl: string;
  price: number; // PKR, starting price for a personal video
  rating: number;
  reviewCount: number;
  deliveryHours: number;
  verified: boolean;
  urgentAvailable: boolean;
  hasServices?: boolean;
  /** Placeholder star from the demo catalogue: shown on the site but can't be booked. */
  demo?: boolean;
}

export interface Review {
  id: string;
  author: string;
  occasion: string;
  talentName: string;
  rating: number;
  body: string;
}

export interface Occasion {
  slug: string;
  title: string;
  blurb: string;
  tone: "violet" | "rose" | "amber" | "emerald" | "sky" | "fuchsia";
}

export const categories: Category[] = [
  { slug: "actors", name: "Actors" },
  { slug: "creators", name: "Creators" },
  { slug: "singers", name: "Singers" },
  { slug: "cricketers", name: "Cricketers" },
  { slug: "comedians", name: "Comedians" },
  { slug: "sports", name: "Sports stars" },
  { slug: "hosts", name: "Hosts" },
  { slug: "financial-gurus", name: "Financial gurus" },
];

const avatar = (n: number) => `https://i.pravatar.cc/600?img=${n}`;

const demoTalents: Omit<Talent, "demo">[] = [
  { id: "t1", slug: "aryan-khan", name: "Aryan Khan", category: "actors", categoryLabel: "Actors", avatarUrl: avatar(12), price: 15000, rating: 4.9, reviewCount: 214, deliveryHours: 72, verified: true, urgentAvailable: true },
  { id: "t2", slug: "zara-noor", name: "Zara Noor", category: "actors", categoryLabel: "Actors", avatarUrl: avatar(47), price: 18000, rating: 4.9, reviewCount: 188, deliveryHours: 48, verified: true, urgentAvailable: false },
  { id: "t3", slug: "rayyan-ali", name: "Rayyan Ali", category: "singers", categoryLabel: "Singers", avatarUrl: avatar(33), price: 12000, rating: 4.8, reviewCount: 96, deliveryHours: 72, verified: true, urgentAvailable: true },
  { id: "t4", slug: "hania-mir", name: "Hania Mir", category: "creators", categoryLabel: "Creators", avatarUrl: avatar(45), price: 8000, rating: 4.9, reviewCount: 402, deliveryHours: 24, verified: true, urgentAvailable: true },
  { id: "t5", slug: "saad-qureshi", name: "Saad Qureshi", category: "cricketers", categoryLabel: "Cricketers", avatarUrl: avatar(53), price: 25000, rating: 5.0, reviewCount: 77, deliveryHours: 96, verified: true, urgentAvailable: false },
  { id: "t6", slug: "fahad-sheikh", name: "Fahad Sheikh", category: "comedians", categoryLabel: "Comedians", avatarUrl: avatar(59), price: 9500, rating: 4.8, reviewCount: 156, deliveryHours: 48, verified: true, urgentAvailable: true },
  { id: "t7", slug: "mahnoor-aziz", name: "Mahnoor Aziz", category: "hosts", categoryLabel: "Hosts", avatarUrl: avatar(44), price: 11000, rating: 4.7, reviewCount: 63, deliveryHours: 72, verified: true, urgentAvailable: false },
  { id: "t8", slug: "usman-tariq", name: "Usman Tariq", category: "sports", categoryLabel: "Sports stars", avatarUrl: avatar(60), price: 20000, rating: 4.9, reviewCount: 41, deliveryHours: 96, verified: true, urgentAvailable: false },
  { id: "t9", slug: "ayesha-malik", name: "Ayesha Malik", category: "singers", categoryLabel: "Singers", avatarUrl: avatar(49), price: 14000, rating: 4.8, reviewCount: 129, deliveryHours: 48, verified: true, urgentAvailable: true },
  { id: "t10", slug: "bilal-hassan", name: "Bilal Hassan", category: "creators", categoryLabel: "Creators", avatarUrl: avatar(68), price: 6500, rating: 4.7, reviewCount: 310, deliveryHours: 24, verified: true, urgentAvailable: true },

  // Extra demo stars so every category page has a full shelf of faces.
  { id: "t11", slug: "maya-siddiqui", name: "Maya Siddiqui", category: "actors", categoryLabel: "Actors", avatarUrl: avatar(13), price: 22000, rating: 4.8, reviewCount: 152, deliveryHours: 48, verified: true, urgentAvailable: true },
  { id: "t12", slug: "danish-raza", name: "Danish Raza", category: "actors", categoryLabel: "Actors", avatarUrl: avatar(16), price: 17500, rating: 4.7, reviewCount: 88, deliveryHours: 72, verified: true, urgentAvailable: false },
  { id: "t13", slug: "iqra-shah", name: "Iqra Shah", category: "creators", categoryLabel: "Creators", avatarUrl: avatar(25), price: 7500, rating: 4.8, reviewCount: 264, deliveryHours: 24, verified: true, urgentAvailable: true },
  { id: "t14", slug: "omar-javed", name: "Omar Javed", category: "creators", categoryLabel: "Creators", avatarUrl: avatar(66), price: 9000, rating: 4.6, reviewCount: 119, deliveryHours: 48, verified: true, urgentAvailable: false },
  { id: "t15", slug: "nida-farooq", name: "Nida Farooq", category: "singers", categoryLabel: "Singers", avatarUrl: avatar(31), price: 16000, rating: 4.9, reviewCount: 203, deliveryHours: 48, verified: true, urgentAvailable: true },
  { id: "t16", slug: "ali-hamza", name: "Ali Hamza", category: "singers", categoryLabel: "Singers", avatarUrl: avatar(58), price: 12500, rating: 4.7, reviewCount: 74, deliveryHours: 72, verified: true, urgentAvailable: false },
  { id: "t17", slug: "babar-sultan", name: "Babar Sultan", category: "cricketers", categoryLabel: "Cricketers", avatarUrl: avatar(51), price: 28000, rating: 4.9, reviewCount: 112, deliveryHours: 96, verified: true, urgentAvailable: false },
  { id: "t18", slug: "sana-mirza", name: "Sana Mirza", category: "cricketers", categoryLabel: "Cricketers", avatarUrl: avatar(41), price: 24000, rating: 4.8, reviewCount: 67, deliveryHours: 72, verified: true, urgentAvailable: true },
  { id: "t19", slug: "haris-nawaz", name: "Haris Nawaz", category: "cricketers", categoryLabel: "Cricketers", avatarUrl: avatar(55), price: 21000, rating: 4.6, reviewCount: 49, deliveryHours: 96, verified: false, urgentAvailable: false },
  { id: "t20", slug: "zain-abbas", name: "Zain Abbas", category: "comedians", categoryLabel: "Comedians", avatarUrl: avatar(61), price: 10500, rating: 4.8, reviewCount: 187, deliveryHours: 48, verified: true, urgentAvailable: true },
  { id: "t21", slug: "mariam-q", name: "Mariam Q.", category: "comedians", categoryLabel: "Comedians", avatarUrl: avatar(43), price: 8500, rating: 4.6, reviewCount: 95, deliveryHours: 24, verified: true, urgentAvailable: true },
  { id: "t22", slug: "kamran-akhtar", name: "Kamran Akhtar", category: "sports", categoryLabel: "Sports stars", avatarUrl: avatar(52), price: 23000, rating: 4.8, reviewCount: 58, deliveryHours: 72, verified: true, urgentAvailable: false },
  { id: "t23", slug: "sara-baig", name: "Sara Baig", category: "sports", categoryLabel: "Sports stars", avatarUrl: avatar(26), price: 19500, rating: 4.7, reviewCount: 36, deliveryHours: 48, verified: true, urgentAvailable: true },
  { id: "t24", slug: "adeel-rizvi", name: "Adeel Rizvi", category: "hosts", categoryLabel: "Hosts", avatarUrl: avatar(64), price: 13000, rating: 4.8, reviewCount: 141, deliveryHours: 48, verified: true, urgentAvailable: true },
  { id: "t25", slug: "farah-nadeem", name: "Farah Nadeem", category: "hosts", categoryLabel: "Hosts", avatarUrl: avatar(48), price: 10000, rating: 4.7, reviewCount: 79, deliveryHours: 72, verified: true, urgentAvailable: false },
];

export const talents: Talent[] = demoTalents.map((talent) => ({ ...talent, demo: true }));

export const topTen = talents; // ranked order for the spotlight section

export const reviews: Review[] = [
  { id: "r1", author: "Sana R.", occasion: "Birthday", talentName: "Aryan Khan", rating: 5, body: "My sister screamed, then cried, then watched it 20 times. Worth every rupee." },
  { id: "r2", author: "Hamza K.", occasion: "Pep talk", talentName: "Saad Qureshi", rating: 5, body: "Got my brother a pep talk before his trials. He walked in like a different person." },
  { id: "r3", author: "Mehwish A.", occasion: "Anniversary", talentName: "Ayesha Malik", rating: 5, body: "She sang two lines of our wedding song. My husband pretended he wasn't emotional. He was." },
  { id: "r4", author: "Ali Z.", occasion: "Roast", talentName: "Fahad Sheikh", rating: 5, body: "The whole office lost it. Personal, savage and somehow still wholesome." },
  { id: "r5", author: "Noor F.", occasion: "Eid surprise", talentName: "Hania Mir", rating: 5, body: "Delivered in under a day and it felt like she actually knew my mum." },
];

export const occasions: Occasion[] = [
  { slug: "birthday", title: "Birthday wishes", blurb: "The gift they never saw coming.", tone: "violet" },
  { slug: "love", title: "Love & celebrations", blurb: "Big love. Beautiful memories.", tone: "rose" },
  { slug: "motivation", title: "A little motivation", blurb: "A familiar voice. A fresh start.", tone: "amber" },
  { slug: "just-because", title: "Just because", blurb: "You don't need a reason.", tone: "emerald" },
  { slug: "eid", title: "Eid & festivals", blurb: "Mubarak, from someone they adore.", tone: "sky" },
  { slug: "roast", title: "Roasts & jokes", blurb: "Laughs they'll replay forever.", tone: "fuchsia" },
];

export const howItWorks = [
  { step: "01", title: "Find their favorite", body: "Browse stars across acting, music, cricket, comedy and more." },
  { step: "02", title: "Make it personal", body: "Share the occasion, their name and the little details that matter." },
  { step: "03", title: "Book securely", body: "Once approved, pay with JazzCash, Easypaisa or Bank Card." },
  { step: "04", title: "Let the magic happen", body: "Receive a video made just for them. Keep it forever." },
] as const;
