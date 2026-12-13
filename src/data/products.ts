import type { DetailGroup } from "../lib/groupDetails.js";
export type Category =
  | "Gift Boxes"
  | "Baskets"
  | "Bouquets"
  | "Custom Hampers"
  | "Eid"
  | "Birthday";

export interface Product {
  id: string;
  alsoIn?: Category[]; // also show this product in these categories
  name: string;
  category: Category;
  price: number;
  description: string;
  imageUrl: string;
  customizable?: boolean;
  tags?: string[];
    details?: string[]; // what is inside the product
      detailGroups?: DetailGroup[]; // optional: your own groups for "What is inside"
      
  size?: string; // e.g. "Box 25 x 20 cm"
  prepTime?: string; // e.g. "Ready in 2-3 days"
  note?: string; // e.g. "Colours may vary slightly"
  archived?: boolean;
}

export const CATEGORIES: Category[] = [
  "Gift Boxes",
  "Baskets",
  "Bouquets",
  "Custom Hampers",
  "Eid",
  "Birthday",
];

const RAW_PRODUCTS: Product[] = [
  // Gift Boxes
  {
    id: "p1",
    name: "Thoughtfully Curated Gift Box",
    category: "Gift Boxes",
    price: 2200,
    description:
      "A beautiful collection of heartfelt memories, sweet surprises, and little things chosen with love. Every detail holds a special meaning, making this gift a timeless reminder of precious moments and someone truly special.",
    imageUrl: "",
    tags: ["premium", "popular"],
  },
  {
    id: "p2",
    name: "Personalized Gift Collections",
    category: "Gift Boxes",
    price: 1500,
    description:
      "A thoughtfully curated box filled with sweet treats, cute accessories, and little surprises to bring a smile. Every item is picked with love to make someone feel special, cherished, and remembered.",
    imageUrl: "",
    tags: ["bestseller"],
  },
  {
    id: "p1b",
    name: "Custom Gift Bundle",
    category: "Gift Boxes",
    price: 3000,
    description:
      "A beautiful blend of elegance, comfort, and thoughtful details. Delicately wrapped outfits, charming floral accessories, and a heartfelt note come together to create a gift filled with warmth, love, and little moments to treasure.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "p1c",
    name: "Curated Anniversary Gift Box",
    category: "Gift Boxes",
    price: 2000,
    description:
      "Make every anniversary extra special with a thoughtfully curated gift hamper, featuring delicious chocolates, heartfelt notes, and beautifully wrapped surprises. A perfect way to celebrate love, create memories, and make someone feel truly cherished.",
    imageUrl: "",
    tags: ["romantic", "popular"],
  },
  {
    id: "p1h",
    name: "Personalized Keepsake Gift Box",
    category: "Gift Boxes",
    price: 3000,
    description:
      "A little box of forever moments, where handwritten details, delicate keepsakes, and captured memories come together. Thoughtfully curated with love, each piece tells a story worth holding onto because the most beautiful gifts are the ones that make memories last.",
    imageUrl: "",
    tags: ["premium", "popular"],
  },
  {
    id: "gb11",
    name: "Sunlit Plum Gift Box",
    category: "Gift Boxes",
    price: 800,
    description:
      "Crisp, uplifting, and effortlessly refined, this box pairs clean simplicity with a vibrant, celebratory accent. Soft morning light and a neat finish give it a fresh, welcoming mood suited for thoughtful gestures. Crafted to turn everyday appreciation into a special moment, it feels warm and intentional. A charming keepsake box made to delight.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "p1k",
    name: "Personalized Self-Care & Good Wishes Gift Box",
    category: "Gift Boxes",
    price: 2000,
    description:
      "A charming blend of everyday treasures and thoughtful surprises, wrapped in warmth and a hint of sunshine. From delicate floral details to personalised keepsakes, every little piece is chosen to make someone feel loved, remembered, and truly special.",
    imageUrl: "",
    tags: ["birthday", "popular"],
  },
  {
    id: "p1e",
    name: "Personalized Gift & Accessory Box",
    category: "Gift Boxes",
    price: 5000,
    description:
      "A beautiful collection of fashion accessories, beauty products, and personalized gifts, thoughtfully arranged with elegant packaging. This charming gift hamper combines style, beauty, and creativity, making it perfect for special occasions and memorable celebrations.",
    imageUrl: "",
    tags: ["premium", "popular"],
  },
  {
    id: "p1i",
    name: "Comfort Gift Box",
    category: "Gift Boxes",
    price: 2700,
    description:
      "A thoughtful collection of heartfelt surprises, where every detail holds a special meaning. From handwritten notes to charming little keepsakes, each element is carefully put together to turn simple moments into memories that last forever.",
    imageUrl: "",
    tags: ["premium", "popular"],
  },
  {
    id: "p1j",
    name: "Personalized Hijab's Bundle",
    category: "Gift Boxes",
    price: 2800,
    description:
      "Thoughtfully folded, beautifully tied, and made to feel special. A soft blend of earthy tones and delicate details, bringing together little essentials in the sweetest way. Because sometimes, the simplest surprises hold the most beautiful feelings.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "p12b",
    name: "Personalized Anniversary Memory Box",
    category: "Gift Boxes",
    price: 3000,
    description:
      "Celebrate your special moments with a beautifully curated anniversary gift box. Featuring personalized photo frames, memorable pictures, heartfelt notes, and sweet treats, it's a thoughtful way to turn your favorite memories into a timeless keepsake.",
    imageUrl: "images/prod_p12b.jpg",
    customizable: true,
    tags: ["custom", "romantic"],
  },
  {
    id: "p1g",
    name: "The Art of Thoughtful Gifting",
    category: "Gift Boxes",
    price: 2000,
    description:
      "A little pink, a touch of sweetness, and countless tiny details that make the moment unforgettable. A beautiful reminder that the loveliest gifts aren't just wrapped in paper, but in love, warmth, and thoughtful gestures.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "p1f",
    name: "Signature Gift Wrapping",
    category: "Gift Boxes",
    price: 800,
    description:
      "A beautifully wrapped white gift box adorned with an elegant purple satin ribbon. The heartfelt message, “This package is happy to see you,” adds a personal and welcoming touch, making the gift extra special and memorable.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "p1d",
    name: "Curated Accessories with Quran Verse Jar Box",
    category: "Gift Boxes",
    price: 1800,
    description:
      "A thoughtfully arranged collection of handmade bracelets, decorative accessories, and beautifully packaged gifts. Each piece reflects creativity, elegance, and attention to detail, making it perfect for gifting and special occasions.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "gb2",
    name: "Curated Accessories Gift Box",
    category: "Gift Boxes",
    price: 3000,
    description:
      "A delicate collection of thoughtful touches, bringing together charm, style, and a little sparkle in one beautifully presented surprise.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "gb10",
    name: "Champagne & Blush Gift Box",
    category: "Gift Boxes",
    price: 800,
    description:
      "Sweet, warm, and delicately styled, this box brings a tender, affectionate charm to personal gifting. Soft tones and a graceful ribbon finish give it a polished, boutique appeal that feels inviting. Suited for moments centered on care and closeness, it radiates gentle warmth. A lovely presentation crafted to leave a sweet impression.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "gb3",
    name: "Birthday Curated Gift Box",
    category: "Gift Boxes",
    price: 4500,
    description:
      " A celebration of her beauty, personality, and special moments created to add a little extra happiness to her birthday.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "gb4",
    name: "Charm Collection Gift Box",
    category: "Gift Boxes",
    price: 6000,
    description:
      " A beautifully curated gifting experience that combines elegance, personal style, and thoughtful details for someone special.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "gb14",
    name: "Plum Satin Gift Box",
    category: "Gift Boxes",
    price: 800,
    description:
      "Softly polished and full of gentle charm, this presentation pairs clean simplicity with a rich, festive accent. Its neat finish creates a warm, welcoming mood that feels personal and cared for. Well-suited for bright wishes and thoughtful surprises, it carries an easy sense of delight. A graceful box crafted to spark a smile.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "gb5",
    name: "Meaningful Gift Box",
    category: "Gift Boxes",
    price: 5000,
    description:
      " A heartfelt way to celebrate meaningful milestones, creating memories that last long after the moment has passed.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "gb6",
    name: "Trio Hijab Set Gift Box",
    category: "Gift Boxes",
    price: 2500,
    description:
      "Thoughtfully curated expression of affection, designed to make ordinary moments feel extraordinary. A timeless gesture of appreciation, wrapped in elegance and made to leave a lasting impression.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "gb7",
    name: "Violet Reverie Gift Box",
    category: "Gift Boxes",
    alsoIn: ["Birthday"],
    price: 6500,
    description:
      "Inspired by the beauty of soft hues and dreamy aesthetics, this collection captures a sense of delicate luxury and heartfelt affection. A beautiful way to make someone feel cherished beyond words.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "gb8",
    name: "Affection Gift Box",
    category: "Gift Boxes",
    price: 3500,
    description:
      "Designed to turn simple gestures into lasting memories, this curated gift box radiates warmth, care, and personal charm from the moment it is opened. Every detail inside feels intentionally chosen to make someone feel truly valued and celebrated.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "gb15",
    name: "Festive Grace Gift Box",
    category: "Gift Boxes",
    alsoIn: ["Eid"],
    price: 3000,
    description:
      "Rooted in timeless tradition and warm hospitality, this curated box captures the spirit of joyful gatherings and heartfelt blessings. Soft tones and delicate finishing touches give it an elevated, celebratory presence. It is designed to honor meaningful occasions with elegance and quiet sophistication.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "gb16",
    name: "Personalised Birthday Gift Box",
    category: "Gift Boxes",
    alsoIn: ["Birthday"],
    price: 3500,
    description:
      "A thoughtfully curated birthday surprise designed to make someone feel celebrated, cherished, and truly special on their day.",
    imageUrl: "",
    tags: ["popular"],
  },
   {
    id: "gb17",
    name: "Little Birthday Magic Gift Box",
    category: "Gift Boxes",
    alsoIn: ["Birthday"],
    price: 5000,
    description:
      "Created to turn an ordinary birthday into a memorable moment filled with warmth, excitement, and thoughtful surprises.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "gb18",
    name: "Sweetest Birthday Surprise Gift Box",
    category: "Gift Boxes",
    alsoIn: ["Birthday"],
    price: 8000,
    description:
      "A playful and charming gift experience, thoughtfully designed for someone who appreciates the little things that make life beautiful.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "gb19",
    name: "Pink Custom Birthday Gift Box",
    category: "Gift Boxes",
     alsoIn: ["Birthday"],
    price: 3000,
    description:
      "A feminine, joyful gifting experience designed to make her special day feel even more beautiful and unforgettable.",
    imageUrl: "",
    tags: ["popular"],
  },
   {
    id: "gb20",
    name: "Midnight Charm Gift Box",
    category: "Gift Boxes",
    alsoIn: ["Birthday"],
    price: 3500,
    description:
      "An understated statement of elegance, thoughtfully designed for those who appreciate simplicity with character. A distinctive gifting experience that speaks through its aesthetic, making every gesture feel intentional.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "gb21",
    name: "Premium Birthday Gift Box",
    category: "Gift Boxes",
    alsoIn: ["Birthday"],
    price: 3500,
    description:
      "Crafted to turn a special milestone into an unforgettable moment, this keepsake box brings festive warmth, playful charm, and celebratory energy from the very first glance.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "gb9",
    name: "Midnight Ribbon Gift Box",
    category: "Gift Boxes",
    price: 800,
    description:
      "Crisp, understated, and gracefully finished, this box sets a calm, inviting tone before it is even opened. Soft styling and a bold ribbon accent give it a polished, boutique appeal. Ideal for thoughtful surprises that carry genuine care, it feels neat and intentional. A refined presentation designed to make a moment feel special.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "gb12",
    name: "Soulful Reflection Gift Box",
    category: "Gift Boxes",
    price: 2200,
    description:
      "Grounded, comforting, and full of quiet warmth, this box is crafted to bring peace, encouragement, and care. Natural textures and a thoughtful layout give it an earnest, heartfelt presence. Suited for moments of gratitude, reflection, or gentle support, it feels meaningful and sincere. A deeply thoughtful presentation that lingers with warmth.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "gb13",
    name: "Pastel Keepsake Gift Box",
    category: "Gift Boxes",
    price: 2000,
    description:
      "Playful, warm, and thoughtfully styled, this presentation captures lighthearted affection with a refined, boutique touch. Soft tones and balanced details give it an inviting energy that feels personal and uplifting. Designed to celebrate connection and cheerful moments, it feels sweet and intentional. A charming gesture full of warmth and character.",
    imageUrl: "",
    tags: ["popular"],
  },
  // Baskets
  {
    id: "p4",
    name: "Custom Birthday Basket",
    category: "Baskets",
    alsoIn: ["Birthday"],
    price: 2500,
    description:
      "A little bundle of happiness filled with favourite treats, sweet surprises, and thoughtful touches. Curated to bring a smile, spark a little nostalgia, and make someone's special day even more memorable. Because the best gifts are the ones that feel like you.",
    imageUrl: "",
    tags: ["fresh"],
  },
  {
    id: "p6",
    name: "Premium Personalized Basket",
    category: "Baskets",
    alsoIn: ["Birthday"],
    price: 10000,
    description:
      "A thoughtfully curated collection of everyday essentials, sweet indulgences, and little keepsakes, brought together in timeless style. Wrapped in understated elegance and finished with delicate details, this gift is a beautiful way to celebrate someone who deserves to feel extra special.",
    imageUrl: "",
    tags: ["premium"],
  },
  {
    id: "p4b",
    name: "Curated Festive Basket",
    category: "Baskets",
    alsoIn: ["Eid"],
    price: 1800,
    description:
      "A charming mix of sweet treats, delicate jewellery, and thoughtful surprises, all nestled in a beautifully woven basket. With golden accents and pretty little details, this gift brings together a touch of sparkle and a whole lot of happiness.",
    imageUrl: "",
    tags: ["premium", "popular"],
  },
  {
    id: "p4c",
    name: "Signature Luxe Basket",
    category: "Baskets",
    price: 2500,
    description:
      "A playful little collection of cosy essentials, favourite treats, and thoughtful surprises, all brought together in one charming basket. From sweet indulgences to useful little treasures, every detail is chosen to make an ordinary day feel a little more special.",
    imageUrl: "",
    tags: ["premium", "popular"],
  },
  {
    id: "p4d",
    name: "Gentleman's Birthday Basket",
    category: "Baskets",
    alsoIn: ["Birthday"],
    price: 9000,
    description:
      "A thoughtful blend of sweet indulgences, everyday luxuries, and personal touches, beautifully brought together for someone special. From little treats to delightful surprises, every detail is chosen to make their birthday feel extra meaningful.",
    imageUrl: "",
    tags: ["premium", "popular"],
  },
  {
    id: "p3",
    name: "Blush Beauty Basket",
    category: "Baskets",
    price: 2700,
    description:
      "A dreamy blend of beauty, sweetness, and thoughtful surprises, dressed in delicate red tulle and finished with elegant ribbons. Every little detail adds a touch of magic, turning a collection of lovely treats into a gift worth remembering.",
    imageUrl: "",
    tags: ["premium", "large"],
  },
  {
    id: "p11",
    name: "Personalized Birthday Basket",
    category: "Baskets",
    alsoIn: ["Birthday"],
    price: 3000,
    description:
      "Make their birthday memorable with a customized gift basket filled with favorite snacks, chocolates, printed pictures, and thoughtful surprises. Add a personal touch with memorable photographs and heartfelt birthday messages.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "popular"],
  },
  {
    id: "bk1",
    name: "Golden Indulgence Basket",
    category: "Baskets",
    price: 7000,
    description:
      " Bold, generous, and richly presented, this basket is made to bring a sense of abundance and celebratory flair to any occasion. Its layered styling and contrasting accents create an inviting centerpiece that feels both festive and refined. Ideal for sharing joy across gatherings or surprising someone who appreciates a grand gesture.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "bk2",
    name: "Velvet Vanity Crate",
    category: "Baskets",
    price: 15000,
    description:
      "Refined, polished, and thoughtfully composed, this crate brings together self-care elegance and everyday poise in a graceful presentation. Subtle accents and a structured layout give it an inviting, boutique-style appeal. It is suited for someone who values routine, pampering, and understated luxury.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "bk3",
    name: "Cozy Glow Wicker Basket",
    category: "Baskets",
    price: 5000,
    description:
      "Warm, comforting, and full of gentle charm, this basket creates an inviting sense of closeness and celebration. Soft lighting and thoughtful arrangement give it a cozy, memorable presence that feels extra special. It is crafted to bring comfort, affection, and a touch of magic to a meaningful moment.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "bk4",
    name: " Rose & Tulle Wooden Basket",
    category: "Baskets",
    price: 8000,
    description:
      "Playful, vibrant, and full of celebratory spirit, this arrangement brings an upbeat charm to special occasions. Its lively palette and delicate detailing create a warm, welcoming look that feels festive and bright. Designed to add joy and color to thoughtful surprises, it stands out with cheerful character.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "bk5",
    name: "Signature Keepsake Tray",
    category: "Baskets",
    price: 9000,
    description:
      "Understated yet refined, this presentation feels thoughtfully composed and effortlessly elevated for meaningful gifting. Soft accents and a clean structure give it a calm, polished presence that suits special milestones. It carries a sense of quiet poise that makes the gesture feel personal and lasting.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "bk6",
    name: " Soft Ribbon Hamper Basket",
    category: "Baskets",
    price: 12000,
    description:
      " Gentle, neat, and full of thoughtful character, this presentation balances everyday warmth with a delicate finish. Its soft styling creates an inviting mood that feels personal and cared for. Well-suited for warm wishes and spontaneous surprises, it brings an easy sense of delight. A charming gesture crafted to leave a sweet impression.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "bk7",
    name: "FLoral Engagement Duo Baskets",
    category: "Baskets",
    price: 10000,
    description:
      "Poised, celebratory, and rich with occasion-ready elegance, this pair marks a major chapter with grace and warmth. Balanced proportions and refined accents give both pieces a cohesive, upscale look. They feel intentional, festive, and suited for sharing joy across special gatherings. A timeless presentation crafted to honor new beginnings.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "bk8",
    name: " Noir Reserve Basket",
    category: "Baskets",
    price: 9000,
    description:
      "Confident, modern, and distinctly styled, this dark-toned basket carries a sharp, sophisticated presence. Its bold aesthetic gives it an unmistakable character that feels polished and deliberate. Ideal for making a strong, thoughtful impression on a special day, it balances edge with warmth. A sleek presentation designed for memorable gifting.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "bk9",
    name: "Mauve Veil Hamper Basket",
    category: "Baskets",
    price: 8000,
    description:
      " Softly romantic and gracefully layered, this hamper offers an inviting, boutique-style presentation with gentle depth. Muted tones and delicate finishing touches give it an elevated, soothing appeal. It feels thoughtful, indulgent, and well-suited for occasions that call for refined charm. A poised gesture that feels special without feeling overdone.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "bk10",
    name: "Blossom Halo Basket",
    category: "Baskets",
    price: 5000,
    description:
      " Crisp, harmonious, and visually balanced, this arrangement creates a serene, celebratory centerpiece. Clean framing and soft color contrast give it a polished look that feels effortless and refined. It is crafted to bring quiet elegance and warmth to meaningful moments. A graceful presentation that lingers in memory.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "bk11",
    name: "Gilded Floral Tray",
    category: "Baskets",
    price: 7000,
    description:
      "Polished, warm, and distinctly composed, this presentation brings a refined, celebratory poise to special gifting. Soft accents and a structured frame give it an inviting presence that feels thoughtful and upscale. It is suited for moments where you want a gesture to feel generous yet gracefully styled. A timeless piece that elevates everyday appreciation.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "bk12",
    name: "Golden Indulgence Basket",
    category: "Baskets",
    price: 2000,
    description:
      "",
    imageUrl: "",
    tags: ["birthday"],
  },
  // Bouquets
  {
    id: "p7",
    name: "Enchanted Butterfly Bouquet with Fairy Lights",
    category: "Bouquets",
    price: 2700,
    description:
      "A celebration of love, wrapped in glowing lights, delicate butterflies, and a little sweetness. Paired with a heartwarming cake, this thoughtful surprise captures the magic of new beginnings and the beautiful little moments that make togetherness unforgettable.",
    imageUrl: "",
    tags: ["romantic", "bestseller"],
  },
  {
    id: "p8",
    name: "Artisanal Crochet Floral Collection",
    category: "Bouquets",
    price: 2500,
    description:
      "A bouquet that never fades, blooming with soft colours, delicate textures, and the warmth of handmade love. Each little crochet flower is thoughtfully crafted to turn a simple gesture into a timeless keepsake because some beautiful things deserve to last forever.",
    imageUrl: "",
    tags: ["elegant"],
  },
  {
    id: "p9",
    name: "Premium Chocolate's Bouquet",
    category: "Bouquets",
    price: 2500,
    description:
      "A dreamy twist on traditional flowers, where favourite chocolates take the place of petals. Wrapped in soft lavender tones, this delicious bouquet is a playful blend of sweetness, creativity, and thoughtful gifting made to satisfy cravings and brighten someone's day.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "p10",
    name: "Crochet Sunflower Bouquet",
    category: "Bouquets",
    price: 1200,
    description:
      "A beautiful pairing of delicate gift boxes and a thoughtfully arranged chocolate bouquet, dressed in soft peach tones and graceful purple ribbons. A little touch of luxury, a sprinkle of sweetness, and plenty of heartfelt details to make every occasion feel extraordinary.",
    imageUrl: "",
    tags: ["cheerful"],
  },
  {
    id: "p10c",
    name: "Personalised Eid Bouquet",
    category: "Bouquets",
    alsoIn: ["Eid"],
    price: 1400,
    description:
      "A little chocolate, a touch of elegance, and lots of love. Our customized gift bouquets are the perfect way to make someone's day special.",
    imageUrl: "",
    tags: ["eid", "popular"],
  },
  {
    id: "p16b",
    name: "Classic Chocolate's & Rose Bouquet",
    category: "Bouquets",
    price: 2500,
    description:
      "A timeless blend of sweetness and romance, beautifully arranged. Perfect for making every moment feel extra special and unforgettable.",
    imageUrl: "/images/prod_p16b.jpg",
    tags: ["birthday"],
  },
  {
    id: "b28",
    name: "Marble-Lilac Treat & Glam Bouquet",
    category: "Bouquets",
    price: 4700,
    description:
      " Generous, expressive, and richly styled, this bouquet brings a sense of abundance and boutique elegance to special gifting. Subtle metallic accents and soft tones create a cohesive, celebratory look that stands out naturally. Designed for moments that call for a thoughtful, elevated gesture, it feels warm and complete. A refined centerpiece made to delight.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b27",
    name: "Lilac Eid Bouquet",
    category: "Bouquets",
    alsoIn: ["Eid"],
    price: 1500,
    description:
      " Charming, poised, and softly festive, this arrangement blends gentle color with a structured, celebratory wrap. Its balanced styling gives it a refined, approachable presence suited for special greetings and warm wishes. It feels thoughtful, neat, and effortlessly stylish from every angle. A lovely gesture crafted to bring festive cheer.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b26",
    name: "Festive Eid Bouquet",
    category: "Bouquets",
    alsoIn: ["Eid"],
    price: 2500,
    description:
      " Lively, celebratory, and full of traditional warmth, this bouquet brings cheerful energy to seasonal occasions. Rich contrast and neat wrapping give it an upbeat, festive presence that feels special and complete. Ideal for extending joyful greetings with character, it radiates care and celebration. A vibrant presentation made for festive moments.",
    imageUrl: "",
    tags: ["birthday"],
  },
   {
    id: "b25",
    name: "Pink Eid Bouquet",
    category: "Bouquets",
    alsoIn: ["Eid"],
    price: 2000,
    description:
      " Light, sweet, and effortlessly endearing, this arrangement captures gentle affection in a neat, modern presentation. Its soft palette and delicate finish create a warm, welcoming mood suited for heartfelt surprises. Crafted to turn simple wishes into bright moments, it feels personal and charming. A graceful option for everyday warmth.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b24",
    name: "Crimson Gold Luxury Glamour Bouquet",
    category: "Bouquets",
    price: 2500,
    description:
      "Rich, expressive, and distinctly styled, this bouquet pairs bold warmth with polished, festive character. Thoughtful layering and refined accents give it a confident presence suited for special occasions. Designed to make a memorable impression at a glance, it balances richness with charm. A striking gesture full of celebratory spirit.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b23",
    name: "Fairy Lights Sparkle Bouquet",
    category: "Bouquets",
    price: 1500,
    description:
      "Softly radiant and gracefully finished, this arrangement brings a warm, boutique charm to thoughtful gifting. Gentle light and clean framing give it an inviting, elevated presence that feels personal and cared for. Ideal for brightening a special moment with quiet style, it radiates affection effortlessly. A refined presentation crafted to leave a warm memory.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b22",
    name: "Vibrant Eid Bouquet Collection",
    category: "Bouquets",
    alsoIn: ["Eid"],
    price: 3000,
    description:
      "Cohesive, vibrant, and full of celebratory spirit, this trio brings together distinct moods for joyful seasonal gifting. Each piece carries its own lively character while contributing to a warm, festive collection. Ideal for sharing cheer across special gatherings, it feels generous, expressive, and well-considered. A spirited set designed to celebrate together.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b21",
    name: "Noir Milestone Bouquet",
    category: "Bouquets",
    alsoIn: ["Birthday"],
    price: 3000,
    description:
      "Sleek, celebratory, and distinctly styled, this bouquet brings bold sophistication to a special day. Clean contrast and a polished finish give it a confident, occasion-ready presence that stands out effortlessly. Crafted to mark a personal milestone with style, it balances modern edge with warmth. A refined presentation made for lasting memories.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b20",
    name: "Monochrome Polaroid Pictures Bouquet",
    category: "Bouquets",
    price: 800,
    description:
      "Sentimental, personal, and rich with emotional warmth, this arrangement turns shared moments into a lasting tribute. Its bold framing highlights the heart of the gesture, creating a deeply meaningful presentation. Designed for milestones centered on connection and affection, it feels intimate and unforgettable. A keepsake gesture that speaks straight to the heart.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b19",
    name: "Custom Themed Bouquet",
    category: "Bouquets",
    price: 2000,
    description:
      "Earthy, poised, and subtly refined, this bouquet brings a calm, sophisticated aesthetic to meaningful gifting. Warm tones and neat detailing give it a balanced presence that feels intentional and timeless. It is well-suited for occasions that call for understated elegance and genuine affection. A graceful piece with quiet character.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b18",
    name: "Press-On Nail Glamour Bouquet",
    category: "Bouquets",
    price: 3000,
    description:
      " Delicate, charming, and softly styled, this bouquet offers a dreamy, feminine aesthetic with gentle polish. Harmonious tones and layered framing give it an inviting presence that feels personal and thoughtful. Suited for warm surprises and memorable occasions, it brings an effortless sense of grace. A lovely creation designed to delight.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b17",
    name: "Blush Pink Beauty Accessory Bouquet",
    category: "Bouquets",
    price: 3000,
    description:
      " Vibrant, polished, and full of boutique character, this arrangement blends soft warmth with lively contrast. Thoughtful styling and a structured wrap give it an upbeat, celebratory look that feels special. Great for making a thoughtful gesture stand out with style, it radiates joy and care. A charming presentation crafted for memorable moments.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b15",
    name: "Obsidian & Gold Eid Bouquet",
    category: "Bouquets",
    alsoIn: ["Eid"],
    price: 2000,
    description:
      "Bold, refined, and rich with celebratory poise, this arrangement pairs sleek contrast with warm festive character. Clean lines and a deliberate finish give it an elevated, modern presence suited for special greetings. It feels confident, expressive, and crafted to make a lasting impression on a meaningful occasion. A striking presentation that balances elegance with warmth.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b14",
    name: "Pastel Trio Accent Bouquet",
    category: "Bouquets",
    price: 1800,
    description:
      "Playful, cheerful, and full of fresh energy, this bouquet brings lighthearted charm and color to everyday gifting. Its lively styling and neat wrap create a friendly, upbeat mood that feels modern and inviting. Ideal for brightening someone's day or marking casual milestones with friends, it radiates warmth. A spirited presentation with a sweet, contemporary touch.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b13",
    name: "Crimson & Ivory Festive Bouquet",
    category: "Bouquets",
    alsoIn: ["Eid"],
    price: 2000,
    description:
      "Bright, festive, and full of joyful warmth, this arrangement brings an uplifting celebratory spirit to seasonal occasions. Crisp contrast and neat structure give it a polished, inviting presence that feels thoughtful and spirited. Designed to share cheerful wishes with ease, it turns a simple gesture into a lively moment. A radiant presentation made for festive warmth.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b12",
    name: "Royal Lavender Bouquet",
    category: "Bouquets",
    alsoIn: ["Birthday"],
    price: 2500,
    description:
      "Rich, charming, and distinctly styled, this bouquet balances soft tones with bold, celebratory contrast. Thoughtful arrangement and clean wrapping give it a polished, expressive look that feels special. Crafted for joyful milestones and warm surprises, it brings an inviting sense of occasion. A refined presentation designed to delight.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b11",
    name: "Azure Blue Accessory Bouquet",
    category: "Bouquets",
    price: 4000,
    description:
      " Delicate, airy, and thoughtfully styled, this bouquet offers a soft, refined aesthetic with gentle charm. Its soothing palette and detailed finish create an elevated presentation that feels calm and personal. Suited for warm gestures and special milestones, it carries a graceful, boutique appeal. A poised keepsake presentation full of care.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b10",
    name: "Personalised Chocolate's Bouquet",
    category: "Bouquets",
    price: 2000,
    description:
      "Lighthearted, sweet, and effortlessly cheerful, this arrangement brings a bright, welcoming energy to casual or celebratory gifting. Soft patterns and a neat wrap give it an endearing, approachable charm. Ideal for simple surprises that carry genuine affection, it feels warm and uplifting. A lovely option whenever you want to keep things sweet and memorable.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b9",
    name: "Festive Traditional Eid Bouquet",
    category: "Bouquets",
    alsoIn: ["Eid"],
    price: 2000,
    description:
      "Crisp, celebratory, and gracefully framed, this bouquet brings a refined, festive feel to special moments. Clean lines and a bright accent ribbon give it a poised, occasion-ready presence. It is designed to convey warmth and good wishes with ease and polish. A sleek, thoughtful gesture for memorable days.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b8",
    name: "Pastel Purple Trinket Bouquet",
    category: "Bouquets",
    price: 2500,
    description:
      "Playful, polished, and full of boutique charm, this bouquet pairs soft color with delicate finishing touches. Its neat structure and lively details create an inviting look that feels upbeat and personal. Great for brightening someone's day or celebrating a special occasion with style, it radiates warmth. A charming presentation with an expressive touch.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b7",
    name: "Ocean Hues Hijab Rose Bouquet",
    category: "Bouquets",
    price: 2200,
    description:
      "Calm, artistic, and rich in visual harmony, this arrangement offers a fresh, modern take on thoughtful gifting. Balanced tones and soft framing give it an elevated, serene presence that feels refined and intentional. Well-suited for meaningful gestures and graceful surprises, it stands out with understated charm. A poised creation designed to leave a lasting impression.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b6",
    name: "Royal Hijab & Floral Bouquet",
    category: "Bouquets",
    price: 3200,
    description:
      "Graceful, textured, and subtly rich in tone, this bouquet blends quiet elegance with thoughtful craftsmanship. Its harmonious palette and neat finish give it a poised, refined aesthetic suited for special occasions. It feels personal, composed, and effortlessly stylish from every angle. A distinctive presentation that brings warmth and character.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b5",
    name: "Pastel Keepsake Bouquet",
    category: "Bouquets",
     alsoIn: ["Birthday"],
    price: 5000,
    description:
      "Sweet, expressive, and full of affectionate charm, this arrangement turns a special day into a personal tribute. Its soft palette and layered styling create a warm, celebratory mood that feels genuine and thoughtful. Ideal for marking meaningful bonds and joyful milestones, it carries an endearing, boutique-style presence. A heartfelt gesture crafted to be remembered.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b4",
    name: "Blossom Accent Pair Bouquet",
    category: "Bouquets",
    price: 1200,
    description:
      "Bright, playful, and full of fresh energy, this pair of bouquets brings color and cheerful personality to everyday gifting. Their lively accents and neat wrapping create an upbeat look that feels modern and fun. Great for brightening someone's mood or celebrating lighthearted milestones with friends.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b3",
    name: " Duo Elegance Bouquets",
    category: "Bouquets",
    price: 1200,
    description:
      "Balanced, expressive, and rich in contrast, this duo pairs distinct moods to celebrate connection, style, and thoughtful gifting. Each arrangement carries its own character while complementing the other harmoniously. Ideal for gifting together or offering a choice of distinct aesthetics for a special occasion.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b2",
    name: "Heritage Eid Bouquet",
    category: "Bouquets",
    alsoIn: ["Eid"],
    price: 1200,
    description:
      " Blending festive spirit with graceful presentation, this bouquet brings traditional charm and celebratory warmth into a clean floral-inspired silhouette. Thoughtful styling gives it a refined, occasion-ready look that feels special without being overdone. It is a lovely way to extend seasonal greetings with character and care.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b1",
    name: "Chocolate's Bouquet",
    category: "Bouquets",
    price: 2000,
    description:
      "Soft, sweet, and effortlessly endearing, this bouquet captures lighthearted affection in a neat, modern wrap. Its gentle color palette gives it a friendly, uplifting feel suited for casual surprises and warm wishes. Compact yet expressive, it turns a simple gesture into a bright moment.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b29",
    name: "Velvet Plum Bouquet",
    category: "Bouquets",
    price: 1700,
    description:
      "Softly luminous and rich in depth, this arrangement captures quiet elegance and warm charm in a clean wrap. Layered tones create a soothing, boutique aesthetic that feels personal and graceful. Ideal for heartfelt wishes and special surprises, it carries an inviting sense of poise. A timeless presentation full of gentle beauty.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b30",
    name: "Rosewing Glow Bouquet",
    category: "Bouquets",
    price: 2000,
    description:
      "Delicate, dreamy, and softly luminous, this arrangement brings an airy, enchanting charm to thoughtful gifting. Gentle movement and a dark, dramatic wrap create a striking visual contrast that feels magical. Ideal for romantic gestures and special surprises, it carries a graceful, poetic presence. A captivating presentation full of wonder.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b32",
    name: "Noir Polaroid Keepsake Bouquet",
    category: "Bouquets",
    price: 700,
    description:
      "Bold, nostalgic, and distinctly styled, this arrangement pairs sleek framing with deep emotional warmth. Its clean contrast highlights the personal heart of the gesture, creating a memorable presentation. Suited for occasions centered on closeness and shared history, it feels thoughtful and striking. A refined tribute to moments that matter.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b33",
    name: " Velvet Chocolate Bouquet",
    category: "Bouquets",
    price: 2500,
    description:
      "Rich, inviting, and effortlessly expressive, this bouquet brings a cozy, celebratory warmth to special gifting. Soft shading and a neat finish give it a charming presence that feels sweet and generous. Crafted for warm surprises and joyful moments, it radiates care and affection. A lovely presentation made to delight.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b34",
    name: "Lilac Polaroid Bouquet",
    category: "Bouquets",
    price: 2000,
    description:
      " Sentimental, graceful, and softly framed, this arrangement turns cherished memories into a deeply personal gesture. Its muted palette and clean styling give it a tender, boutique-style presence. Ideal for marking meaningful bonds and special milestones, it feels intimate and heartfelt. A keepsake presentation designed to stay close to the heart.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "b35",
    name: "Gilded Lattice Bouquet",
    category: "Bouquets",
    price: 1500,
    description:
      "Sleek, expressive, and rich with warm contrast, this bouquet brings a modern, celebratory poise to gifting. Crisp lines and a soft accent create an inviting look that feels stylish without being loud. Crafted to turn a simple gesture into a memorable treat, it radiates warmth and care. A polished arrangement suited for joyful occasions.",
    imageUrl: "",
    tags: ["birthday"],
  },
  // Custom Hampers
  {
    id: "p12c",
    name: "Custom Nikkah Certificate",
    category: "Custom Hampers",
    price: 1500,
    description:
      "A timeless symbol of love, faith, and togetherness, beautifully preserved to honour the beginning of a blessed journey.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "premium"],
  },
  {
    id: "h9",
    name: "Executive Gift Hamper",
    category: "Custom Hampers",
    price: 15000,
    description:
      "Poised, composed, and rich with refined character, this presentation brings a sharp, elevated feel to meaningful gifting. Clean structure and deliberate accents give it a confident presence suited for special milestones. It feels purposeful, generous, and thoughtfully put together from every angle. A distinguished gesture crafted to leave a lasting impression.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "premium"],
  },
  {
    id: "p12d",
    name: "Custom Wedding Favour's",
    category: "Custom Hampers",
    price: 2500,
    description:
      "A graceful celebration of love and tradition, crafted to leave a lasting impression. Elegant, heartfelt, and beautifully presented to make every guest feel truly cherished.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "popular"],
  },
  {
    id: "p12e",
    name: "The Melody of Us Keepsake Hamper",
    category: "Custom Hampers",
    price: 2500,
    description:
      "A heartfelt tribute to the songs and moments that define your story. Soft, romantic, and deeply personal crafted to make every feeling beautifully unforgettable.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "romantic"],
  },
  {
    id: "p12f",
    name: "Classic Gift Hamper",
    category: "Custom Hampers",
    price: 4500,
    description:
      "A timeless gesture, wrapped with elegance and care. Simple, stylish, and thoughtfully presented to make the moment feel truly special.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "popular"],
  },
  {
    id: "p12g",
    name: "Custom Sticker Gift Bag Hamper",
    category: "Custom Hampers",
    price: 800,
    description:
      "A beautiful celebration of a bond written in the stars. Charming, heartfelt, and made to protect every memory you hold dear.",
    imageUrl: "",
    customizable: true,
    tags: ["custom"],
  },
  {
    id: "p12h",
    name: "Custom Photo Collage Frame",
    category: "Custom Hampers",
    price: 1500,
    description:
      "A timeless tribute to laughter, love, and unforgettable moments. Beautifully crafted to keep your favourite memories close, forever.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "popular"],
  },
  {
    id: "p12i",
    name: "Framed Certificate of Appreciation",
    category: "Custom Hampers",
    price: 1500,
    description:
      "A dignified tribute to dedication, leadership, and excellence. Elegantly presented to honour an achievement truly worth remembering.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "premium"],
  },
  {
    id: "p12j",
    name: "Personalised Jewellery Hamper",
    category: "Custom Hampers",
    price: 1300,
    description:
      "A delicate expression of love, made personal in every detail. Elegant, meaningful, and crafted to be treasured every day.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "popular"],
  },
  {
    id: "p12k",
    name: "Quran Verse Jar",
    category: "Custom Hampers",
    price: 1500,
    description:
      "A comforting companion for every emotion, in every moment. Thoughtfully made to remind you that you are never alone, no matter how you feel.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "popular"],
  },
{
    id: "p10b",
    name: "Signature Curated Gift Hamper",
    category: "Custom Hampers",
    price: 3500,
    description:
      "Surprise someone special with our beautifully customized boxes, handcrafted gift bouquet, filled with sweet treats, elegant accessories, and thoughtful little details.",
    imageUrl: "/images/prod_p10b.png",
    tags: ["popular"],
  },
  {
    id: "h1",
    name: "Signature Grand Milestone Custom Hamper",
    category: "Custom Hampers",
    alsoIn: ["Birthday"],
    price: 9000,
    description:
      "Designed as a complete celebratory experience, this pairing brings together romance, festivity, and thoughtful abundance in one cohesive display. Every element works together to set a warm, joyful mood for a major occasion. It feels expressive, celebratory, and crafted to make a lasting impression the moment it is seen.",
    imageUrl: "/images/prod_p10b.png",
    tags: ["popular"],
  },
   {
    id: "h2",
    name: "Crimson & Gold Pairing Custom Hamper",
    category: "Custom Hampers",
    price: 6000,
    description:
      "Rich in contrast and romantic energy, this pairing brings together bold warmth and celebratory abundance. Each side complements the other to create a cohesive, eye-catching presentation. It feels expressive, festive, and tailored for occasions centered on affection and joy. A striking set designed to make a lasting mark.",
    imageUrl: "/images/prod_p10b.png",
    tags: ["popular"],
  },
   {
    id: "h3",
    name: "Celebratory Centerpiece Custom Hamper",
    category: "Custom Hampers",
    alsoIn: ["Birthday"],
    price: 9500,
    description:
      " Built for big moments and joyful gatherings, this complete setup radiates excitement, warmth, and generous spirit. Every element comes together to create a festive atmosphere that feels special from afar. It is made to turn a single day into a cherished memory filled with affection. A grand, heartfelt presentation for unforgettable milestones.",
    imageUrl: "/images/prod_p10b.png",
    tags: ["popular"],
  },
   {
    id: "h4",
    name: "Structured Harvest Custom Tray",
    category: "Custom Hampers",
    price: 5000,
    description:
      "Neat, generous, and thoughtfully divided, this presentation brings order and abundance together in one clean layout. Its structured feel gives it a refined, hospitable presence suited for sharing across occasions. Practical yet celebratory, it feels welcoming and well-considered from every angle. A dependable, stylish choice for thoughtful gifting.",
    imageUrl: "/images/prod_p10b.png",
    tags: ["popular"],
  },
   {
    id: "h5",
    name: "Celebratory Crate Collection Custom Hampers",
    category: "Custom Hampers",
    alsoIn: ["Baskets"],
    price: 25000,
    description:
      "Joyful, abundant, and rich with occasion spirit, this ensemble captures the warmth of shared milestones and festive gatherings. Each piece carries a cohesive, celebratory character while offering its own distinct presence. Designed to make a vibrant impression at a glance, it brings energy and affection to major moments.",
    imageUrl: "/images/prod_p10b.png",
    tags: ["popular"],
  },
  {
    id: "h6",
    name: "Personalized Calligraphy Frame",
    category: "Custom Hampers",
    price: 4000,
    description:
      "A timeless piece of art, beautifully crafted with elegant calligraphy and delicate embellishments. Personalized with your chosen name and a special date, this frame makes a meaningful keepsake for life's most cherished moments. Perfect for weddings, anniversaries, engagements, or thoughtful gifting. A beautiful blend of elegance, personalization, and love.",
    imageUrl: "/images/prod_p10b.png",
    tags: ["popular"],
  },
  {
    id: "h8",
    name: "Personalized Wedding Chocolate Favors",
    category: "Custom Hampers",
    price: 7000,
    description:
      "Make your special day even sweeter with beautifully customized chocolate favors. Featuring elegant personalized cards paired with delicious heart-shaped chocolates, each piece is thoughtfully designed to delight your guests. Perfect for weddings, Nikkah ceremonies, engagements, and other memorable celebrations.",
    imageUrl: "/images/prod_p10b.png",
    tags: ["popular"],
  },
  {
    id: "h10",
    name: "Personalized Photo Frame",
    category: "Custom Hampers",
    price: 1300,
    description:
      "Turn treasured photographs into meaningful displays with custom-designed photo frames. Each frame combines carefully arranged pictures, personalized messages, and elegant layouts to tell a unique story. Whether created for a special relationship or a memorable occasion, these frames offer a thoughtful way to preserve important moments and celebrate personal connections.",
    imageUrl: "/images/prod_p10b.png",
    tags: ["popular"],
  },
  {
    id: "h12",
    name: "Premium Gift Collection Custom Hamper",
    category: "Custom Hampers",
    price: 9000,
    description:
      "A thoughtfully coordinated gift collection combining apparel, chocolates, personal care products, and selected accessories. Each item is individually arranged and wrapped with attention to presentation, using elegant ribbons and refined packaging. Collections can be customized according to personal preferences, making them suitable for birthdays, celebrations, and other special occasions.",
    imageUrl: "/images/prod_p10b.png",
    tags: ["popular"],
  },
  {
    id: "h13",
    name: "Custom Accessories Hamper",
    category: "Custom Hampers",
    price: 1000,
    description:
      "A collection of personalized bracelets, necklaces, and statement accessories, presented on custom-branded display cards. Designed with attention to detail, each piece offers a distinctive and personal touch.",
    imageUrl: "/images/prod_p10b.png",
    tags: ["popular"],
  },
  {
    id: "h7",
    name: "Personalized Nikkah Certificate Frame",
    category: "Custom Hampers",
    price: 1500,
    description:
      "A beautifully designed Nikah certificate frame, created to celebrate the beginning of a blessed journey together. Featuring elegant floral details, personalized names, and a meaningful Quranic verse, it captures the beauty of a sacred bond. A timeless keepsake to cherish forever and a thoughtful gift for weddings and Nikkah celebrations.",
    imageUrl: "/images/prod_p10b.png",
    tags: ["popular"],
  },
  {
    id: "h14",
    name: "Customized Jewelry & Accessories Hamper",
    category: "Custom Hampers",
    price: 1400,
    description:
      "Explore a collection of personalized jewelry and accessories, including customized bracelets, delicate necklaces, floral earrings, and distinctive designs. Each piece is carefully presented on custom-branded display cards with attention to detail and packaging. From personalized name bracelets to elegant statement pieces, these accessories offer a unique combination of style, individuality, and thoughtful presentation.",
    imageUrl: "/images/prod_p10b.png",
    tags: ["popular"],
  },
  {
    id: "h17",
    name: "Personalized Floral Nikkah Pen",
    category: "Custom Hampers",
    price: 1300,
    description:
      "An elegant decorative pen featuring a rich red artificial rose, a delicate feather accent, and customized golden name detailing. Enhanced with satin ribbon embellishments, this distinctive design combines functionality with personalized craftsmanship.",
    imageUrl: "/images/prod_p10b.png",
    tags: ["popular"],
  },
  {
    id: "h18",
    name: "Customized Trio Bracelets",
    category: "Custom Hampers",
    price: 800,
    description:
      "A coordinated set of three personalized bracelets, thoughtfully designed to complement one another. Featuring customized details and carefully selected finishes, each piece reflects individuality while maintaining a cohesive aesthetic. An elegant accessory set ideal for meaningful gifting and personal expression.",
    imageUrl: "/images/prod_p10b.png",
    tags: ["popular"],
  },
  // Eid
  {
    id: "p13",
    name: "Elegant Eid Hamper",
    category: "Eid",
    alsoIn: ["Custom Hampers"],
    price: 3500,
    description:
      "A refined expression of love, thoughtfulness, and festive joy. Beautifully curated to make this Eid truly unforgettab",
    imageUrl: "",
    tags: ["eid", "premium"],
  },
  {
    id: "p14",
    name: "Royal Purple Eid Gift Box",
    category: "Eid",
    alsoIn: ["Gift Boxes"],
    price: 1500,
    description:
      "A luxurious celebration of elegance, joy, and festive charm. Thoughtfully curated to make this Eid truly special and memorable.",
    imageUrl: "",
    tags: ["eid"],
  },
  {
    id: "p14b",
    name: "Festive Black Eid Bouquet",
    category: "Eid",
    alsoIn: ["Bouquets"],
    price: 1400,
    description:
      "A joyful celebration of tradition, beauty, and heartfelt blessings. Elegantly arranged to make this Eid truly memorable and special.",
    imageUrl: "",
    tags: ["ramadan", "popular"],
  },
  {
    id: "p14c",
    name: "Festive Eid Gift Box",
    category: "Eid",
    alsoIn: ["Gift Boxes"],
    price: 1500,
    description:
      "A delightful celebration of colour, charm, and heartfelt blessings. Beautifully curated to spread happiness this Eid.",
    imageUrl: "",
    tags: ["eid", "popular"],
  },
  {
    id: "p14d",
    name: "Elegant Eid Gift Duo & Bouquet",
    category: "Eid",
    price: 3500,
    description:
      "Surprise someone special with our beautifully customized boxes, handcrafted gift bouquet, filled with sweet treats, elegant accessories, and thoughtful little details.",
    imageUrl: "",
    tags: ["eid", "popular"],
  },
  {
    id: "p14e",
    name: "Personalised Eid Bouquet",
    category: "Eid",
    alsoIn: ["Bouquets"],
    price: 1400,
    description:
      "A little chocolate, a touch of elegance, and lots of love. Our customized gift bouquets are the perfect way to make someone's day special",
    imageUrl: "",
    tags: ["eid", "popular"],
  },
  {
    id: "p14g",
    name: "Eid Treasure Gift Box",
    category: "Eid",
    alsoIn: ["Gift Boxes"],
    price: 1500,
    description:
      "A cheerful celebration of love, laughter, and festive blessings. Thoughtfully arranged to make this Eid truly special.",
    imageUrl: "",
    tags: ["eid"],
  },
  {
    id: "p14h",
    name: "Royal Blue Eid Gift Box",
    category: "Eid",
    alsoIn: ["Gift Boxes"],
    price: 1500,
    description:
      "A luxurious celebration of elegance, love, and festive joy. Beautifully curated to make this Eid truly unforgettable.",
    imageUrl: "",
    tags: ["eid", "popular"],
  },

  // Birthday
  {
    id: "p5",
    name: "Premium Birthday Gift Box",
    category: "Birthday",
    alsoIn: ["Gift Boxes"],
    price: 2500,
    description:
      "An exquisite curation of warmth, affection, and celebration, designed to convey heartfelt sentiments and create a truly memorable birthday experience.",
    imageUrl: "",
    tags: ["birthday", "popular"],
  },
  {
    id: "p15",
    name: "Personalised Birthday Gift Box",
    category: "Birthday",
    price: 1500,
    description:
      "A thoughtfully curated expression of affection, joy, and celebration, designed to create cherished memories and make the occasion truly unforgettable.",
    imageUrl: "",
    tags: ["birthday", "bestseller"],
  },
 {
    id: "h11",
    name: "Custom Photo Frame",
    category: "Birthday",
    price: 1300,
    description:
      "Celebrate special milestones with personalized birthday photo frames featuring curated photo collages, custom typography, and memorable dates. Each design is tailored to the recipient, bringing together their favorite photographs in a visually appealing arrangement. Thoughtfully created to make birthdays more personal, these frames serve as lasting reminders of meaningful celebrations.",
    imageUrl: "/images/prod_p10b.png",
    tags: ["popular"],
  }, 
  {
    id: "p16d",
    name: "Cherished Birthday Keepsake Box",
    category: "Birthday",
    alsoIn: ["Gift Boxes"],
    price: 1800,
    description:
      "A heartfelt curation of love, memories, and celebration, elegantly presented to make the birthday truly special and unforgettable.",
    imageUrl: "",
    tags: ["birthday", "popular"],
  },
  {
    id: "p16e",
    name: "Melodic Birthday Surprise Box",
    category: "Birthday",
    alsoIn: ["Gift Boxes"],
    price: 1500,
    description:
      "A beautifully personalised celebration of love, music, and heartfelt emotions, thoughtfully curated to make the birthday truly memorable.",
    imageUrl: "",
    tags: ["birthday", "romantic"],
  },
  {
    id: "h16",
    name: "Customized Photo Collage Frame",
    category: "Birthday",
    price: 1500,
    description:
      "A personalized photo collage presented in a premium black frame, featuring a curated selection of photographs and custom celebratory lettering. Finished with elegant satin ribbon detailing, creating a sophisticated keepsake for birthdays and other special occasions.",
    imageUrl: "/images/prod_p10b.png",
    tags: ["popular"],
  },
];
const DETAILS: Record<string, string[]> = {
  // Gift Boxes
  gb2: ["Butterfly beaded bracelet", "Mini clips pack", "2 Scrunchies", "Pik claw clip", "Earrings"],
  gb3: ["2 Pack of earrings",  "Studs earrings set", "2 Bracelets pack", "Golden Bracelet", "Bow hair clip", "Scrunchies"],
  gb4: ["Opio perfume", "Scrunchie", "2 Nail polishes", "Cadbury Dairy Milk", "2 KitKats"],
  gb5: ["Cadbury Dairy Milk Chocolate Miniature Pouch", "Parle Hide & Seek Choco Chip Biscuits", "Face mask", "2 Pendants", "Bow hairtie", "Bow earrings", "Pink scrunchie", "Purple hair claw clip"],
  gb6: ["Ferrero Rocher chocolates", "Lilac hijab", "Purple hijab", "Beige hijab", "Flowers decoration"],
  gb7: ["3 Bow hair clips", "Tulip scrunchie", "Bow keychain", "Kinder Schoko Bons", "Birthday cards", "Bow charm", "2 Beaded bracelets", "Heart shape earrings", "Pendant", "Ring", "Bracelet", "Scrunchie", "Fluffy furr claw clip", "2 flower claw clips", "Dark Fantasy Choco Fills"],
  gb8: ["2 Cadbury Dairy Milk", "Pendant", "2 Scrunchies", "2 Pack of earrings", "Ring", "Flower hair claw clip", "Pink beaded bracelet", "Bangles Set with Pearl Kara"],
  gb12: ["White shredded paper filling", "White cardboard box", "Cadbury Cookies chocolate filled biscuits", "Cadbury Dairy Milk chocolate", "Silk chocolate", "Quran Verse Jar", "Handwritten note"],
  gb13: ["White box with purple sticker", "Bisconni Cocomo Triple Chocolate biscuits pack", "Butterfly pendant necklace", "Custom name beaded bracelet", "Pink satin scrunchie", "3 Flower hair clips - grey/pink, green, red", "Coastline notepad / memo pad", "Personalised  mini.wraps card"],
  gb15: ["Cadbury Dairy Milk", "2 You chocolates", "Cone mehndi", "Jhumkas", "Bow hair clip", "Eid Mubarak card", "Bangles Set with Pearl Kara"],
  gb16: ["Cadbury Dairy Milk", "Pack of bow earrings", "Pink flower claw clip", "Fluffy furr claw clip", "3 Pack of earrings", "Bow bracelet", "Pendant"],
  gb17: ["2 Flower claw clips", "Set of chooriyan", "Tulip bracelet", "Bow pendant", "Lip pencil", "Nail polish", "Rhode lipgloss", "Jhumkas", "Press-on nails set", "Face mask"],
  gb18: ["2 blush", "Mini Diary", "Pink beaded bracelet", "3 Flower claw clips", "Mini pouch", "4 Sets of chooriyan", "Eyebrow powder", "Fluffy furr claw clip", "3 Scrunchies", "2 Keychains"],
  gb19: ["Stainless steel bracelet", "2 Flower hair clips",  "Beaded bracelet", "Tulip scrunchie", "Hair claw clip", "Pendant", "Bracelet",],
  gb20: ["Beaded bracelet","Flower claw clip", "Heart earrings", "Scrunchie",  "Keychain", "Bracelet"],
  gb21: ["2 Set of press-on nails", "2 Flower claw clips", "2 mini keychains", "Blush", "Scrunchie", "Mini teddybear", "Mini glam pouch"],
  p1: ["Customized framed photo collage",  "Personalised mini.wraps card", "2 Opus bar chocolates", "2 Cadbury Dairy Milk", "Handwritten notes", "Stickers on box"],
  p2: ["Personalised mini.wraps card", "Candyland snacks", "Lotte Choco Pie", "Flower claw clip", "Pink scrunchie", "Unicorn pen", "Chili Mili"],
  p1b: ["2 ribbon-tied hijabs (burgundy and mint)", "Personalised mini.wraps card", "2 Flower hair clips"],
  p1c: ["Handmade HAPPY ANNIVERSARY kraft banner", "Happy Half Graduation note", "Stacked mini.wraps box", "2 Cadbury Dairy Milk", "Gold heart chocolate", "Handwritten note"],
  p1d: ["Peach crochet keychain", "2 Beaded bracelets",  "Quran Verse Jar", "Thank-you card", "Flower hair clip"],
  p1e: ["Polaroid pictures bouquet", "2 BIOAQUA sheet mask", "Digital tasbih counter", "Young's Choco Bliss", "Celestial notebook", "Brown scrunchie", "Red-ribbon hijab", "Black gift box", "Hijab pins"],
  p1f: ["White gift box", "Deep purple satin bow", "mini.wraps “happy to see you” sticker"],
  p1g: ["Heart-print kraft wrap tied with twine", "2 Candyland Sonnet chocolate", "“Happy to see you” box sticker", "Pink hijaab & niqab set", "Pink beaded bracelet"],
  p1h: ["Personalised mini.wraps card", "Polaroid pictures bouquet", "2 Name-beaded bracelets", "Quran Verse Jar", "Flower pendant", "White gift box", "Bracelet"],
  p1i: ["White crochet-bow hair accessory", "Personalised mini.wraps card", "Navy hijaab & niqab set", "Handwritten note", "Quran Verse Jar"],
  p1j: ["Colourful hijab pins on a mini.wraps sticker card","2 hijaab & niqab set (sage and terracotta)", "Personalised mini.wraps card"],
  p1k: ["Personalised name-beaded bracelet", "Handwritten Happy Birthday card", "Personalised mini.wraps card", "Pink flower hair claw clip", "Ribbon-tied orange mug", "2 Flower hair clips" ],
  // Baskets
  p4: ["Handwritten Happy Birthday card", "2 opus bar chocolates", "Handwritten note", "Quran Verse Jar", "Wicker basket", "2 Lay's chips", "Cocomo"],
  p3: ["Red mesh wrap with a white satin bow", "Personalised mini.wraps card", "2 Cadbury Dairy Milk", "Beaded bangles", "Press-on nails", "Noms Nachos", "Body mist", "Jhumaky"],
  p6: [ "Handwritten Happy Birthday card", "Personalised mini.wraps card", "Zellbury t-shirt and socks", "Zellbury leather wallet", "Forever perfume", "Quran Verse Jar", "Watch with box", "Jerry keychain", "Wicker basket", "Candies pack", "2 Chocolates"],
  p4b: ["Wicker basket with golden ribbon bow", "Gold heart chocolate", "Gold hoop earrings", "Jubilee chocolate", "Beaded bangles", "Purple claw clip", "Happy Eid card", "Cocomo"],
  p4c: ["Cream-and-gold wicker basket", "Air31 true-wireless earbuds", "Wrapped headcap", "Crochet pink bow", "LU Milco biscuits", "Polaroid pictures", "Candyland Puffs", "NOW chocolate", "Cake Up"],
  p4d: ["Tulle-wrapped wicker basket with a black bow", "Activity Sky men's eau de toilette perfume", "Handwritten Happy Birthday card", "Leather wallet with box", "2 Cadbury Dairy Milk", "Shirt cuffs with box", "Personalised cards", "Watch with box", "Brown t-shirt" ],
  bk1: ["2 Tinpacks", "Ferrero Rocher chocolates", "Pringles potato chips", "Snickers chocolate", "Nutella Hazelnut Spread Jar", "Mars chocolate", "Twix chocolate", "KitKat chocolate"],
  bk2: ["Garnier Micellar Cleansing Water", "Pond's Bright Beauty Face Wash", "Artificial Pink and White Flowers", "Swiss Beauty Makeup Products", "Mamaearth Face Care Product", "Euphiduddy Makeup Product", "Swiss Beauty Makeup Fixer", "Decorative Wooden Basket", "RENEE Makeup Product", "Pearl Decorative String", "Makeup Accessories", "Gulabari Rose Water", "Swiss Beauty Primer", "Swiss Beauty Blush", "Black Hair pins", "Cotton Pads"],
  bk3: ["Pink Teddy Bear", "8 KitKat chocolates", "6 Cadbury Dairy Milk chocolates", "4 Snickers choclates", "Decorated wicker basket"],
  bk4: ["Wooden basket", "Pink organza ribbon with artificial roses", "Pearl bead string decoration", "Handwritten card with red hearts", "Lakme product box", "Red gift box with white ribbon", "Gold foil wrapped chocolates", "Face mask", "Black spray bottle", "Small gold decorative flowers"],
  bk5: ["Wooden basket with handle", "Michael Kors watch", "Michael Kors watch box", "Ferrero Rocher chocolates", "2 KitKat chocolates", "White shredded paper filler", "Yellow organza wrap with purple and white artificial flowers"],
  bk6: ["Wooden basket with handle", "Pink net organza wrap", "3 Cadbury Dairy Milk chocolates", "Polaroid pictures", "Flower claw clip", "Jhumkas", "Assorted chocolates and snacks"],
  bk7: ["2 Wooden baskets", "Dry fruits / Mixed nuts", "White net organza wrap", "2 Acrylics Engaged signs", "Red artificial roses with green leaves", "Cadbury Cookies"],
  bk8: ["Wooden basket with handle", "Black net wrap with gold dots", "Blue Happy Birthday card", "Red Pop Nosh Popcorns", "Outfitters Wallet", "2 Sting Energy", "Black satin bow", "Zarar Men by J. Perfume", "Janan Platinum by J. Perfume", "Yellow Noms Nachos", "Orange Noms Nachos", "2 Cadbury Dairy Milk chocolates"],
  bk9: ["Wooden basket with handle", "Pink net organza drape", "Pink and maroon artificial flowers with gold balls and gold leaves", "6 KitKat chocolates", "Ferrero Rocher chocolates", "4 Galaxy Smooth Milk chocolates", "2 Dairy Milk Silk chocolates", "5 Snickers chocolate bars"],
  bk10: ["Wooden basket with handle", "Pink net organza drape", "Pink and beige artificial roses on handle", "Ferrero Rocher chocolates", "White artificial roses"],
  bk11: ["Gold metal basket with handle", "White net organza drape", "Pink and purple artificial flowers", "2 Bounty chocolates", "Cadbury Dairy Milk chocolate", "2 Mars chocolates", "Ferrero Rocher chocolates", "2 Snickers chocolates", "2 KitKat chocolates", "Purple artificial rose", "Kinder Bueno chocolate"],
  bk12: ["Edenrobe formal shirt", "Zellbury check formal shirt", "Wallet", "Counter tasbeeh", "Ferry Rose Chocolate Heart Shape Box"],

  // Bouquets
  p7: ["Pink butterfly bouquet with warm fairy lights", "Peach wrapping paper", "1 pound vanilla cake"],
  p8: ["Handmade crochet tulips", "Crochet sunflower", "Kraft paper wrap", "Quran Verse Jar"],
  p9: ["Lilac paper with a purple satin bow", "3 Cadbury Dairy Milk", "Diary Milk Fruit & Nut", "Dairy Milk Bubbly", "2 Opus bars", "Snickers" ],
  p10: ["Handmade crochet sunflower", "Kraft paper and twine wrap"],
  p10b: [ "2 white Eid gift boxes with purple and lilac satin bows", "Flower hair claw clip",  "Bittens chocolate", "Jhumka earrings", "Happy Eid card", "Gold-grid wrap", "Cone mehndi", "Chooriyan"],
  p10c: ["Flower hair claw clip",  "Bittens chocolate", "White Jhumkas", "Happy Eid card", "Gold-grid wrap", "Cone mehndi", "Chooriyan"],
  p10d: ["Personalised mini.wraps card", "Polaroid pictures bouquet", "2 Name-beaded bracelets", "Quran Verse Jar", "Flower pendant", "White gift box", "Bracelet"],
  b28: ["Dairy Milk Silk chocolates", "KitKat chocolates", "Blue stone earrings", "Daisy flower earrings", "Pearl earrings", "Floral hair clips", "Hair accessories", "Just Her perfume box", "Butterfly decorations", "Lavender wrapping with satin bow"],
  b27: ["Jhumka earrings","Flower hair claw clip", "Metal bangles set with pearls kara", "Pearl bracelet", "Lavender striped bouquet wrapping with satin bow", "Eid Mubarak card", "Cone Mehndi"],
  b26:["Pink bouquet wrapping with silver border", "Red satin bow", "Mehndi cone", "White flower gajra with red accent", "Yellow beaded bangles set", "Yellow jhumka earrings", "Black and gold jhumka earrings", "Cadbury Dairy Milk chocolate", "Eid Mubarak holographic topper"],
  b25:["White bouquet wrapping with silver border", "Pink satin bow", "Pink and white striped cone", "Baby Lips lip balm", "Pair of jhumka earrings", "Heart pendant on card", "Press-on nails", "Pink bangles set with pearls"],
  b24:["Red bouquet wrapping with gold marble pattern", "Red satin bow", "Red bow hair clip with pearls", "Flower claw clip", "Dr. Rashel face mask", "Red bangles set", "Press-on nails", "Necklace with heart earrings", "Earrings on card"],
  b23:["Pink bouquet wrapping with gold border", "Black satin bow", "Fairy lights", "Earrings", "Red lipgloss", "Press-on nails", "Necklace with pearls", "Pink bangles set with pearls kara"],
  b22:["Bouquet wrapping", "Eid Mubarak card", "Mehndi cone", "Satin bow", "Jhumkas", "Bangles set with pearls"],
  b21:["Black bouquet wrapping with gold border", "Happy Birthday silver topper", "Creamy Matte lipstick", "Black satin bow", "White flower claw clip", "BellaVita White Oud perfume", "Pair of silver jhumka earrings", "Pair of silver square jhumka earrings", "White hair clip"],
  b20:["Black bouquet wrapping with gold border",  "8 Polaroid style photos", "Red satin bow"],
  b19:["Cream and gold bouquet wrapping", "White satin bow", "Olive brown hijab / scarf folded as rose",  "Crochet sunflower keychain", "Yellow flower claw clip", "Gold hoop earrings"],
  b18:["Lilac bouquet wrapping with scalloped edge", "Purple butterfly stickers", "White artificial roses", "Purple satin bow", "5 LINQI NAIL press-on nails"],
  b17:["Light pink bouquet wrapping with gold border", "Blue iridescent bow", "DR.RASHEL Age Defying Collagen face mask", "Pendant", "Pink butterfly hair clip", "2 Set of earrings", "Gold hoop earrings", "Pink heart hair clip", "Green flower hair clip", "Beige satin scrunchie"],
  b15:["Black bouquet wrapping with gold border", "Black and golden satin bow ribbon", "Mehndi cone", "Eid Mubarak card", "Jhumkas", "Black bangles set with pearls kara", "White flower hair clip"],
  b14:["White bouquet wrapping with scalloped edge", "White polka dot bow", "Purple plumeria hair clip", "Black plumeria hair clip", "Yellow plumeria hair clip", "White artificial roses", "Purple filler flowers"],
  b13:["White bouquet wrapping with gold border", "Red satin bow", "Eid Mubarak card", "2 Cadbury Dairy Milk chocolates", "Mehndi cone", "Jhumkas", "Yellow bangles set with pearls kara"],
  b12:["Light purple bouquet wrapping", "Dark purple satin bow", "Happy Birthday card", "Purple plumeria hair clip", "Necklace with gold heart pendant", "Gold bow earrings", "Gold bangle / bracelet", "White and pink flower claw clip"],
  b11:["Light blue bouquet wrapping", "Light blue organza bow with pearls", "Silver earrings", "Silver jhumka earrings", "Black butterfly necklace set", "Regal Art gold bow hair clip", "Pearl bracelet", "Peach satin scrunchie", "Bow earrings", "Purple satin bow hair clip", "Black flower hair clip"],
  b10:["White and pink checkered bouquet wrapping", "Pink tissue / organza flower", "Pink satin bow", "5 Cadbury Dairy Milk chocolates"],
  b9:["White bouquet wrapping with gold border", "Mehndi cone with teal and white stripes", "Eid Mubarak card", "Teal satin bow", "Gold and blue jhumka earrings", "Teal flower hair clip", "Black bangles set"],
  b8:["Light purple bouquet wrapping with gold bow print", "White satin bow with gold stripes", "Maroon satin bow hair clip with pearls", "Red flower hair clip", "Designer Jewelry necklace and earrings set with red stars", "Pearl bracelet", "Pair of black and silver earrings", "Iridescent flower hair clip", "Bunny card topper clips"],
  b7:["Peach bouquet wrapping", "Peach satin bow", "Teal hijab folded as rose", "Olive green hijab folded as rose", "Light blue hijab folded as rose", "White baby's breath filler flowers"],
  b6:["White and pink bouquet wrapping", "Beige organza bow with gold ribbon", "Brown hijab roll", "Purple hijab roll", "Dusty pink hijab roll", "Mustard hijab roll", "Maroon hijab roll", "Artificial roses - pink and peach", "Gold decorative balls", "Green leaves"],
  b5:["Light pink bouquet wrapping", "Pink satin bow", "Happy Birthday topper", "Mini stickers", "Paper soap strips", "Swan necklace", "Heart-shaped eyeshadow / makeup palette", "Jhumka earrings", "Pink heart mirror", "Pink bow clip", "Press-on nails", "Sapphire box", "Pink bangles set with pearls and gold kara", "Pink artificial roses"],
  b4: ["Purple bouquet wrapping", "Purple satin bow", "2 Orange / yellow plumeria flower clips", "Green iridescent flower clip", "Light purple sparkle bouquet wrapping", "Pink satin bow", "Yellow flower clip", "Hot pink flower clip", "Light purple flower clip"],
  b3: ["Bouquet wrapping with gold dots and lines", "Silver glitter bow", "Pair of jumka earrings"],
  b2: ["White bouquet wrapping with gold pattern", "Pink satin bow", "Eid Mubarak card", "Cadbury Dairy Milk chocolate", "Pair of gold jhumka earrings with blue beads", "Pink bangles"],
  b1: ["Light pink bouquet wrapping", "Pink satin bow", "5 KitKat chocolates"],
  b29: ["White bouquet wrapping with grey stars", "7 Satin ribbon roses - 4 dark purple, 3 light purple"],
  b30: ["Black bouquet wrapping", "Transparent tissue's", "Pink paper butterflies", "Fairy lights"],
  b32: ["Black bouquet wrapping with gold floral pattern", "Black satin bow", "5 Polaroid style photos"],
  b33: ["Light purple bouquet wrapping", "Purple satin bow", "3 Cadbury Dairy Milk chocolates", "2 Cadbury Cookies"],
  b34: ["Light purple bouquet wrapping", "8 Polaroid style photos", "Happy Birthday card", "Personalised mini.wraps card"],
  b35: ["Black bouquet wrapping with gold lines", "Gold satin bow", "4 Cadbury Dairy Milk Wafer Rolls", "Rush chocolate bar"],

  // Custom Hampers
  p11: ["Handwritten happy birthday card", "Personalised mini.wraps card", "Polaroid pictures bouquet", "Snack's basket"],
  p12: ["Personalised name-bead bracelet", "Handwritten Happy Birthday card", "Personalised mini.wraps card", "Pink flower hair claw clip", "Ribbon-tied orange mug", "2 Flower hair clips" ],
  p12b: ["Framed “5 Year with you” photo collage", "Handwritten notes","Cadbury cookies", "Customized Box", "Mini letter jar"],
  p12d: ["10 Personalised wedding favour cones", "20 Gold-heart chocolate cards with the couple’s names and date"],
  p12e: ["Navy gift box with shredded filler", "2 Cadbury Dairy Milk", "Handwritten Notes", "Song-lyric cards"],
  p12f: ["Ribbon-tied Outfitter's baggy jeans", "Rose illustration card", "Handwritten notes"],
  p12g: ["Light-blue gift bag", "Customized stickers"],
  p12j: ["Purple butterfly necklace", "3 Name-beaded bracelets", "Beaded bracelet"],
  p12k: ["Glass jar of colourful “Read me when you are” notes", "Personalised mini.wraps card", "Black gift box"],
  h1: ["Pink fresh flowers bouquet", "Wicker snacks basket", "2 pound chocolate cake", "2 pink heart foil balloons"],
  h2: ["Red fresh flowers bouquet", "Floral snacks basket"],
  h3:["Pink fresh flowers bouquet", "Wicker personalised basket", "1 pound chocolate cake", "3 pink heart foil balloons", "Custom birthday cards"],
  h4: ["6 KitKat chocolate bars", "6 Snickers chocolate bars",  "Black Raisins", "Pistachios", "Cashews", "Raisins"],
  h5: ["5 different chocolates baskets", "Mixed dry fruits floral basket"],
  h8: ["200 customized mehndi favours"],
  h9: ["White sweatshirt in plastic packaging", "Dark grey / black t-shirt in plastic packaging", "Wintex men's suit", "2 Black body spray / perfume bottles tied with gold ribbon", "Digital tasbeeh", "Black wallet in gift box", "Black leather keychain", "Bracelet in plastic packaging"],
  h12: ["Edenrobe formal shirt", "Zellbury check formal shirt", "Wallet", "Counter tasbeeh", "Ferry Rose Chocolate Heart Shape Box"],
  h13: [ "Lilac leaf pendant", "Golden earrings", "Pink claw clip"],
  h14: ["2 Name-beaded bracelets", "Flower pendant", "Bracelet"],
  h18: ["Personalised mini.wraps note", "3 Name-beaded bracelets"],
  // Eid
  p13: ["J. Janan Gold Edition perfume", "Personalised mini.wraps note", "Gold heart chocolate", "Handwritten note", "Happy Eid card"],
  p14: ["Personalised mini.wraps note", "Stack of purple bangles", "Eid Mubarak card", "Bittens chocolate", "Flower hair clip", "Black jhumkas", "Cone mehndi"],
  p14b: ["Flower hair claw clip",  "Bittens chocolate", "Jhumka earrings", "White-grid wrap", "Happy Eid card", "Cone mehndi", "Chooriyan"],
  p14c: ["Personalised mini.wraps note", "Blue flower hair clip", "Dark blue bangles", "Eid Mubarak card", "Cocomo biscuits", "Gold jhumkas", "Cone mehndi"],
  p14d: [ "2 white Eid gift boxes with purple and lilac satin bows", "Flower hair claw clip",  "Bittens chocolate", "Jhumka earrings", "Happy Eid card", "Gold-grid wrap", "Cone mehndi", "Chooriyan"],
  p14e: ["Flower hair claw clip",  "Bittens chocolate", "White Jhumkas", "Happy Eid card", "Gold-grid wrap", "Cone mehndi", "Chooriyan"],
  p14f: ["Gold jhumkas", "Black bangles with a white ribbon", "Gold-tied mehndi cone", "Cocomo biscuits", "Blue flower clip", "Eid Mubarak card on purple tissue"],
  p14g: ["Personalised mini.wraps note", "Purple flower hair clip", "Eid Mubarak card", "Cocomo biscuits", "Black bangles", "Gold jhumkas", "Cone mehndi"],
  p14h: ["Personalised mini.wraps note", "Purple flower hair clip", "Eid Mubarak card", "Cocomo biscuits", "Blue jhumkas", "Cone mehndi", "Blue bangles"],
  // Birthday
  p5: ["Personalised mini.wraps note", "Pinteresty bow coffee mug", "Customized Birthday box", "Gold heart chocolate", "Lotte Choco Pie", "Pocket perfume", "Big Fresh mints", "You chocolate"],
  p15: ["Mini notepad with pen", "Happy Birthday card", "Strawberry lollipop", "3 Flower hair clips", "Purple Scrunchie", "Cocomo biscuits", "Wispy chocolate",  "Colourful pens", "Knorr noodles", "Gluco Teddy"],
  p16: ["Pink butterfly bouquet with warm fairy lights", "Peach wrapping paper", "1 pound vanilla cake"],
  p16b: ["Gold-grid paper with a maroon satin bow", "7 Cadbury Dairy Milk bars", "6 Red roses"],
  p16c: ["Spicy noodles", "Gluco Teddy", "Glitter pens", "Scrunchie", "All Love lollipop", "Handwritten Happy Birthday card"],
  p16d: ["Ribbon-tied olive green hijab", "2 Dream Cherry chocolates", "Blue Lady pocket perfume", "Customized Birthday box", "4 Polaroid pictures", "Black jhumkas"],
  p16e: ["“Lyrics That Remind Me of You” card", "Customized Birthday box", "Rose pendant necklace", "Handwritten note"],
  p16f: ["Polaroid photo bouquet in lilac paper", "Gold-rim snack basket", "Handwritten happy birthday card"],
};
// Optional: write the groups yourself for any product. If a product is not here,
// its "What is inside" list is sorted into groups automatically.
const DETAIL_GROUPS: Record<string, DetailGroup[]> = {
  // p9: [
  //   { title: "Chocolates", items: ["Dairy Milk Silk", "KitKat"] },
  //   { title: "Jewellery & Accessories", items: ["Blue stone earrings", "Daisy flower hair clips"] },
  //   { title: "Other Items", items: ["Butterfly decorations", "Lavender marble paper with a satin bow"] },
  // ],
};
// Optional: size, prep time and note for any product. Jo likhoge wahi dikhega.
const EXTRA: Record<string, Pick<Product, "size" | "prepTime" | "note">> = {
  // p1: { size: "Box 30 x 25 cm", prepTime: "Ready in 2-3 days", note: "Items may vary slightly." },
};
const IMAGE_FILE: Record<string, string> = {
  p12d: "/images/wedding-favors.jpg",
  p1c: "/images/prod_p1c.png",
  p1d: "/images/prod_p1d.png",
  p1e: "/images/prod_p1e.png",
  p12e: "/images/prod_p12e.png",
  p12f: "/images/prod_p12f.png",
  p12g: "/images/prod_p12g.png",
  p12h: "/images/prod_p12h.png",
  p10b: "/images/prod_p10b.png",
  p10c: "/images/prod_p10c.png",
  p4c: "/images/prod_p4c.png",
  p16d: "/images/prod_p16d.png",
  p4d: "/images/prod_p4d.png",
  p12i: "/images/prod_p12i.png",
  p12j: "/images/prod_p12j.png",
  p12k: "/images/prod_p12k.png",
  p1f: "/images/prod_p1f.png",
  p1g: "/images/prod_p1g.png",
  p1h: "/images/prod_p1h.png",
  p10d: "/images/prod_p1h.png",
  p1i: "/images/prod_p1i.png",
  p1j: "/images/prod_p1j.png",
  p14d: "/images/prod_p14d.png",
  p14e: "/images/prod_p14e.png",
  p16e: "/images/prod_p16e.png",
  p14f: "/images/prod_p14f.png",
  p14g: "/images/prod_p14g.png",
  p14h: "/images/prod_p14h.png",
  p16f: "/images/prod_p16f.png",
  p1k: "/images/prod_p1k.png",
  b35: "/Pictures/Bouquets/b35.jpeg",
  b34: "/Pictures/Bouquets/b34.jpeg",
  b33: "/Pictures/Bouquets/b33.jpeg",
  b32: "/Pictures/Bouquets/b32.jpeg",
  b30: "/Pictures/Bouquets/b30.jpeg",
  b29: "/Pictures/Bouquets/b29.jpeg",
  b28: "/Pictures/Bouquets/b28.jpeg",
  b27: "/Pictures/Bouquets/b27.jpeg",
  b26: "/Pictures/Bouquets/b26.jpeg",
  b25: "/Pictures/Bouquets/b25.jpeg",
  b24: "/Pictures/Bouquets/b24.jpeg",
  b23: "/Pictures/Bouquets/b23.jpeg",
  b22: "/Pictures/Bouquets/b22.jpeg",
  b21: "/Pictures/Bouquets/b21.jpeg",
  b20: "/Pictures/Bouquets/b20.jpeg",
  b19: "/Pictures/Bouquets/b19.jpeg",
  b18: "/Pictures/Bouquets/b18.jpeg",
  b17: "/Pictures/Bouquets/b17.jpeg",
  b16: "/Pictures/Bouquets/b16.jpeg",
  b15: "/Pictures/Bouquets/b15.jpeg",
  b14: "/Pictures/Bouquets/b14.jpeg",
  b13: "/Pictures/Bouquets/b13.jpeg",
  b12: "/Pictures/Bouquets/b12.jpeg",
  b11: "/Pictures/Bouquets/b11.jpeg",
  b10: "/Pictures/Bouquets/b10.jpeg",
  b9: "/Pictures/Bouquets/b9.jpeg",
  b8: "/Pictures/Bouquets/b8.jpeg",
  b7: "/Pictures/Bouquets/b7.jpeg",
  b6: "/Pictures/Bouquets/b6.jpeg",
  b5: "/Pictures/Bouquets/b5.jpeg",
  b4: "/Pictures/Bouquets/b4.jpeg",
  b3: "/Pictures/Bouquets/b3.jpeg",
  b2: "/Pictures/Bouquets/b2.jpeg",
  b1: "/Pictures/Bouquets/b1.jpeg",
  h1: "/Pictures/Custom Hampers/h1.jpeg",
  h2: "/Pictures/Custom Hampers/h2.jpeg",
  h3: "/Pictures/Custom Hampers/h3.jpeg",
  h4: "/Pictures/Custom Hampers/h4.jpeg",
  h5: "/Pictures/Custom Hampers/h5.jpeg",
  h6: "/Pictures/Custom Hampers/h6.jpeg",
  h7: "/Pictures/Custom Hampers/h7.jpeg",
  h8: "/Pictures/Custom Hampers/h8.jpeg",
  h9: "/Pictures/Custom Hampers/h9.jpeg",
  h10: "/Pictures/Custom Hampers/h10.jpeg",
  h11: "/Pictures/Custom Hampers/h11.jpeg",
  h12: "/Pictures/Custom Hampers/h12.jpeg",
  h13: "/Pictures/Custom Hampers/h13.jpeg",
  h14: "/Pictures/Custom Hampers/h14.jpeg",
  h15: "/Pictures/Custom Hampers/h15.jpeg",
  h16: "/Pictures/Custom Hampers/h16.jpeg",
  h17: "/Pictures/Custom Hampers/h17.jpeg", 
  h18: "/Pictures/Custom Hampers/h18.jpeg",
  gb1: "/Pictures/Gift boxes/gb1.jpeg",
  gb2: "/Pictures/Gift boxes/gb2.jpeg",
  gb3: "/Pictures/Gift boxes/gb3.jpeg",
  gb4: "/Pictures/Gift boxes/gb4.jpeg",
  gb5: "/Pictures/Gift boxes/gb5.jpeg",
  gb6: "/Pictures/Gift boxes/gb6.jpeg",
  gb7: "/Pictures/Gift boxes/gb7.jpeg",
  gb8: "/Pictures/Gift boxes/gb8.jpeg",
  gb9: "/Pictures/Gift boxes/gb9.jpeg",
  gb10: "/Pictures/Gift boxes/gb10.jpeg",
  gb11: "/Pictures/Gift boxes/gb11.jpeg",
  gb12: "/Pictures/Gift boxes/gb12.jpeg",
  gb13: "/Pictures/Gift boxes/gb13.jpeg",
  gb14: "/Pictures/Gift boxes/gb14.jpeg",
  gb15: "/Pictures/Gift boxes/gb15.jpeg",
  gb16: "/Pictures/Gift boxes/gb16.jpeg",
  gb17: "/Pictures/Gift boxes/gb17.jpeg",
  gb18: "/Pictures/Gift boxes/gb18.jpeg",
  gb19: "/Pictures/Gift boxes/gb19.jpeg",
  gb20: "/Pictures/Gift boxes/gb20.jpeg",
  gb21: "/Pictures/Gift boxes/gb21.jpeg",
  bk1: "/Pictures/Baskets/bk1.jpeg",
  bk2: "/Pictures/Baskets/bk2.jpeg",
  bk3: "/Pictures/Baskets/bk3.jpeg",
  bk4: "/Pictures/Baskets/bk4.jpeg",
  bk5: "/Pictures/Baskets/bk5.jpeg",
  bk6: "/Pictures/Baskets/bk6.jpeg",
  bk7: "/Pictures/Baskets/bk7.jpeg",
  bk8: "/Pictures/Baskets/bk8.jpeg",
  bk9: "/Pictures/Baskets/bk9.jpeg",
  bk10: "/Pictures/Baskets/bk10.jpeg",
  bk11: "/Pictures/Baskets/bk11.jpeg",
  bk12: "/Pictures/Baskets/bk12.jpeg",
};

export const PRODUCTS: Product[] = RAW_PRODUCTS.map((p) => ({
  ...p,
  details: DETAILS[p.id] ?? p.details,
    detailGroups: DETAIL_GROUPS[p.id] ?? p.detailGroups,
  ...EXTRA[p.id],
  imageUrl: IMAGE_FILE[p.id] ?? `/images/prod_${p.id}.jpg`,
}));
export const BESTSELLERS: Product[] = [
  "p16b", "p15", "p12d", "p12b", // Top Seller
  "p7", "p1c", "p4d", "p14e", // Trending
  "p12k", "p9", "p1e", "p8", // New Products
]
  .map((id) => PRODUCTS.find((p) => p.id === id))
  .filter((p): p is Product => p !== undefined);

export const SHIPPING = 300;
export const FREE_SHIPPING_FROM = 10000;

export function shippingFor(subtotal: number) {
  return subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING;
}
