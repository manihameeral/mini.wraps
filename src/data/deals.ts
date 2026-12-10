export type CartKey = "chocolates" | "wrapping" | "ribbon" | "flowers" | "message" | "addons";

type Base = {
  label: string; // customer ko dikhne wala heading
  short?: string; // summary aur cart mein chhota naam
  cart?: CartKey; // jawab cart ke kaun se field mein jaye (default: addons)
};

export type DealField =
  | (Base & { type: "list"; text?: string; items: string[] })
  | (Base & {
      type: "pick";
      key: string;
      text?: string;
      count: number;
      options: { name: string; price?: number }[];
    })
  | (Base & { type: "choice"; key: string; options: string[]; optional?: boolean })
  | (Base & {
      type: "text";
      key: string;
      placeholder?: string;
      optional?: boolean;
      long?: boolean;
      maxLength?: number;
    })
      | (Base & {
      type: "number";
      key: string;
      min?: number;
      max?: number;
      placeholder?: string;
      optional?: boolean;
    })
  | (Base & { type: "date"; key: string; minDaysAhead: number; note?: string });
  

export type DealStep = { title: string; fields: DealField[] };

export type Deal = {
  id: string; // link banta hai: /deal/<id>
  title: string;
  badge: string;
  summary: string;
  description: string;
  images: string[];
  includes: string[];
  price?: string;
  oldPrice?: string;
  validUntil?: string;
  terms?: string[];
  notice?: string; // deal page par numayan note
  category?: string;
  steps: DealStep[];
};

export const MAX_DEALS = 10;
// ---------------------------------------------------------------
export const DEALS: Deal[] = [
    {
    id: "custom-hamper",
    title: "Custom Hamper Deal",
    badge: "10% OFF",
    summary: "Thoughtful gifts, made just for you.",

    description:
      "Celebrate life's special moments with our beautifully customized hampers. From engagement gifts to personalized bouquets and elegant surprises, we create gifts that make every occasion memorable.",
    images: ["/Pictures/Deals/Custom%20Hamper%20Deal.png"],
    includes: [
      "Wooden Basket 1: Mixed Dry Fruits",
      "Wooden Basket 2: Your Choice of Chocolates & Snacks",
      "Ribbon Bouquet in Your Choice of Wrap & Ribbon Colours",
      "Embroidered Couple Frame With Your Names & Date",
    ],
    price: "Rs. 11,700",
    oldPrice: "Rs. 13,000",
    terms: ["Colours and items may vary slightly"],
    notice: "Please place your order at least 1 week before the big day.",
    category: "Custom Hampers",
    steps: [
      {
        title: "Basket 1",
        fields: [
          {
            type: "list",
            label: "Wooden basket with dry fruits",
            text: "A wooden basket filled with mixed dry fruits and sweet treats.",
            items: ["Mixed dry fruits", "Sweet treats"],
          },
          
        ],
      },
      {
        title: "Basket 2",
        fields: [
          // SAMPLE: apni asli chocolates aur snacks likho, aur count badlo
          {
            type: "pick",
            key: "basketChocolates",
            label: "Pick 10 chocolates",
            short: "Basket chocolates",
            count: 10,
            options: [
                { name: "Candyland Cosmo Bar" },
              { name: "Cadbury Dairy Milk" },
              { name: "Opus Bar" },
              { name: "Snickers" },
              { name: "Bittens" },
              { name: "Bounty" },
            { name: "KitKat" },
              { name: "Mars" },
              { name: "Twix" },
              { name: "Moro" },
            ],
          },
          {
            type: "pick",
            key: "basketSnacks",
            label: "Pick 10 snacks",
            short: "Basket snacks",
            count: 10,
            options: [
              { name: "Premium Mix Nimco" },
              { name: "Pringles & Kracks" },
              { name: "Gourmet Popcorn" },
              { name: "Cadbury Cookies" },
              { name: "Lotus Biscuits" },
              { name: "Noms Nachos" },
              { name: "Frisky Rolls" },
              { name: "Lays Chips" },
              { name: "Kurkure" },
              { name: "Cocomo" },
              
            ],
          },
        ],
      },
      {
        title: "Bouquet",
        fields: [
        
          {
            type: "choice",
            key: "bouquetRibbon",
            label: "Ribbon colour for flowers",
            options: ["Lavender", "Maroon", "White", "Black", "Pink", "Gold", "Blue"],
            cart: "ribbon",
          },
          {
            type: "choice",
            key: "bouquetWrap",
            label: "Wrap colour",
            options: ["Lavender", "White", "Black", "Pink", "Blue"],
            cart: "wrapping",
          },
          {
            type: "text",
            key: "bouquetIdeas",
            label: "Any design ideas?",
            short: "Box design ideas",
            placeholder: "e.g. Lavender ribbon flowers, Wrapping colour...",
            optional: true,
            long: true,
            cart: "message",
          },
        ],
      },
      {
        title: "Frame",
        fields: [
          {
            type: "text",
            key: "coupleNames",
            label: "Couple names",
            placeholder: "e.g. Ayesha & Ali",
            maxLength: 60,
            cart: "message",
          },
          {
            type: "date",
            key: "bigDay",
            label: "Date that mention on the frame",
            short: "Big day",
            minDaysAhead: 7,
            cart:
            "message",
          },
          {
            type: "date",
            key: "delivery",
            label: "Delivery date",
            minDaysAhead: 3,
            note: "Please place your order at least 1 week before the big day.",
          },
          {
            type: "text",
            key: "bouquetIdeas",
            label: "Any design ideas?",
            short: "Box design ideas",
            placeholder: "e.g. Frame design explanation...",
            optional: true,
            long: true,
            cart: "message",
          },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------
  {
    id: "birthday-box",
    title: "Birthday Deal",
    badge: "20% OFF",
    summary: "Wrapped and ready to surprise.",
    description:
      "Make their birthday unforgettable with our sweetest surprises. From aesthetic gift boxes to chocolate bouquets and birthday cakes, we've got everything to make their day extra special.",
    images: ["/Pictures/Deals/Birthday%20Deal.png"],
    includes: ["1 Pound Birthday Cake", "Chocolates Bouquet", "Birthday Gift Box"],
    price: "Rs. 5,200",
    oldPrice: "Rs. 6,500",
    terms: ["Colours and items may vary slightly"],
    notice: "Please place your order at least 5 days before the birthday.",
    category: "Birthday",
    steps: [
      {
        title: "Gift Box",
        fields: [
          {
            type: "list",
            label: "What is in your gift box",
            text: "A handmade box with these goodies, wrapped with love.",
            items: [
              "Ribbon wrapping & Stickers on Box",
    "Handwritten birthday card",
  "Beads Bracelet",
  "Sweet treats",
  "Scrunchie",
  "Claw Clip",
            ],
          },
          {
            type: "text",
            key: "boxIdeas",
            label: "Any design ideas?",
            short: "Box design ideas",
            placeholder: "e.g. pastel pink theme, his/her favourite colours...",
            optional: true,
            long: true,
            cart: "message",
          },
        ],
      },
      {
        title: "Bouquet",
        fields: [
          {
            type: "pick",
            key: "chocolates",
            label: "Pick 5 chocolates",
            short: "Chocolates",
            text: "Every chocolate is under Rs. 100.",
            count: 5,
            options: [
              { name: "Cosmo Rich Caramel & Nougat" },
   { name: "Cadbury Dairy Milk" },
   { name: "CandyLand You" },
  { name: "Opus Bar" },
  { name: "Bounty" },
  { name: "Moro" },
            ],
            cart: "chocolates",
          },
          {
            type: "choice",
            key: "wrap",
            label: "Wrap colour",
            options: ["Lavender", "Black", "White", "Blue", "Pink"],
            cart: "wrapping",
          },
          {
            type: "text",
            key: "bouquetIdeas",
            label: "Any design ideas?",
            short: "Bouquet design ideas",
            placeholder: "e.g. pink wrap with a white ribbon, small card inside...",
            optional: true,
            long: true,
            cart: "message",
          },
        ],
      },
      {
        title: "Cake",
        fields: [
          {
            type: "choice",
            key: "flavour",
            label: "Flavour",
            short: "Cake flavour",
            options: ["Chocolate", "Vanilla"],
          },
          {
            type: "text",
            key: "cakeText",
            label: "Name or number on the cake",
            short: "On the cake",
            placeholder: "e.g. 20",
            maxLength: 40,
          },
          {
            type: "text",
            key: "cakeIdeas",
            label: "Any design ideas?",
            short: "Cake design ideas",
            placeholder: "e.g. pink flowers, gold topper, simple and minimal...",
            optional: true,
            long: true,
          },
          {
            type: "date",
            key: "delivery",
            label: "Delivery date",
            minDaysAhead: 3,
            note: "Cakes need at least 5 days notice and the cake will be only 1 pond",
          },
        ],
      },
    ],
  },
  
    // ---------------------------------------------------------------
  {
    id: "birthday-deal-2",
    title: "Bouquet & Cake Deal",
    badge: "30% OFF", // BADLO
    summary: "Sweet surprises for their special day.",
    description:
      "A pretty bouquet filled with chocolates and little accessories, plus a cake designed just for them.", // BADLO
    images: ["/Pictures/Deals/Birthday%20Deal%202.png"],
    includes: ["Chocolate & Accessories Bouquet", "1 Pound Customized Cake"],
    terms: ["Colours and items may vary slightly"],
    price: "Rs. 3,200", // BADLO
    oldPrice: "Rs. 4,500", // BADLO
    notice: "Please place your order at least 5 days before the birthday.",
    category: "Birthday",
    steps: [
      {
        title: "Bouquet",
        fields: [
          {
            type: "pick",
            key: "chocolates",
            label: "Pick 4 chocolates",
            short: "Chocolates",
            count: 4,
            options: [
              { name: "Cosmo Rich Caramel & Nougat" },
              { name: "Cadbury Dairy Milk" },
              { name: "CandyLand You" },
              { name: "Opus Bar" },
              { name: "Bounty" },
              { name: "Moro" },
            ],
            cart: "chocolates",
          },
          {
            type: "pick",
            key: "accessories",
            label: "Pick 5 Accessories", // BADLO: apni asli cheezein
            short: "Accessories",
            count: 5,
            options: [
             
               { name: "Lip Gloss" },
               { name: "Scrunchie" },
               { name: "Chooriyan" },
              { name: "Claw Clip" },
               { name: "Earrings" },
              { name: "Bracelet" },
              { name: "Pendant" },
              { name: "Nails" },
              { name: "Pins" },
            ],
          },
          {
            type: "choice",
            key: "wrap",
            label: "Wrap colour",
            options: ["Lavender", "Black", "White", "Pink", "Blue"],
            cart: "wrapping",
          },
          {
            type: "text",
            key: "bouquetIdeas",
            label: "Any design ideas?",
            short: "Bouquet design ideas",
            optional: true,
            long: true,
            cart: "message",
          },
        ],
      },
      {
        title: "Cake",
        fields: [
          {
            type: "choice",
            key: "flavour",
            label: "Flavour",
            short: "Cake flavour",
            options: ["Chocolate", "Vanilla"],
          },
          {
            type: "text",
            key: "cakeText",
            label: "Name or anyhting on the cake",
            short: "On the cake",
            maxLength: 40,
          },
          {
            type: "date",
            key: "delivery",
            label: "Delivery date",
            minDaysAhead: 3,
            note: "Cakes need at least 5 days notice and the cake will be only 1 pound.",
          },
          {
            type: "text",
            key: "cakeIdeas",
            label: "Any design ideas?",
            short: "Cake design ideas",
            placeholder: "e.g. butterflies, purple and white...",
            optional: true,
            long: true,
          },
          
        ],
      },
    ],
  },

  // ---------------------------------------------------------------
  {
    id: "graduation-day",
    title: "Graduation Day Deal",
    badge: "20% OFF", // BADLO
    summary: "Celebrate their big achievement.",
    description: "Make their graduation day unforgettable with thoughtful, personalized gifts! From customized graduation frames and delicious cakes to special cards and surprises, we've got everything to celebrate their success.", // BADLO
    images: ["/Pictures/Deals/Graduation%20Day%20Deal.png"],
    includes: ["Acrylic Plaque With Your Details", "Handmade Graduation Cards", "Bento Cake", ],
    terms: ["Colours and items may vary slightly"],
    price: "Rs. 3,700", // BADLO
    oldPrice: "Rs. 4,500", // BADLO
    notice: "Please place your order at least week before graduation.",
    category: "Gift Boxes", // BADLO: CATEGORIES mein jo naam ho
    steps: [
      {
        title: "Plaque",
        fields: [
          {
            type: "text",
            key: "gradName",
            label: "Graduate's name",
            short: "Plaque name",
            maxLength: 40,
            cart: "message",
          },
          {
            type: "text",
            key: "university",
            label: "University or school",
            maxLength: 60,
            cart: "message",
          },
          {
            type: "text",
            key: "degree",
            label: "Degree",
            placeholder: "e.g. BSc Computing",
            maxLength: 60,
            cart: "message",
          },
          {
            type: "text",
            key: "gradYear",
            label: "Class of",
            placeholder: "e.g. 2026",
            optional: true,
            maxLength: 10,
            cart: "message",
          },
        ],
      },
      {
        title: "Cake & Card",
        fields: [
          {
            type: "choice",
            key: "flavour",
            label: "Flavour",
            short: "Cake flavour",
            options: ["Chocolate", "Vanilla"],
          },
          {
            type: "text",
            key: "cakeText",
            label: "Text on the cake",
            short: "On the cake",
            placeholder: "You did it!",
            maxLength: 40,
          },
                              {
            type: "number",
            key: "cardCount",
            label: "Number of graduation cards",
            short: "Number of cards",
            min: 1,
            max: 25,
            placeholder: "e.g. 3",
          },
          {
            type: "text",
            key: "cardMessage",
            label: "Card message (same on every card)",
            placeholder: "You can explain cards style too.",
            maxLength: 300,
            long: true,
            cart: "message",
          },
          {
            type: "date",
            key: "gradDate",
            label: "Delivery Date",
            short: "Graduation date",
            minDaysAhead: 7,
            note: "Please place your order at least week before graduation.",
            cart: "message",
          },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------
  {
    id: "wedding-day",
    title: "Wedding Day Deal",
    badge: "20% OFF", // BADLO
    summary: "Celebrate love with a complete wedding day gift set.",
    description: "A framed nikah certificate, a dry fruits tray, a hamper and roses.", // BADLO
    images: ["/Pictures/Deals/Wedding%20Day%20Deal.png"],
    includes: [
      "Framed Nikkah Certificate with your Names & Date",
      "Dry Fruits & Chocolates Tray",
      "Fresh Red Roses Bouquet",
      "Gift Hamper Basket",
    ],
    terms: ["Colours and items may vary slightly"],
    price: "Rs. 11,200", 
    oldPrice: "Rs. 14,000", 
    notice: "Please place your order at least 1 week before the wedding.",
    category: "Custom Hampers",
    steps: [
      {
        title: "Frame",
        fields: [
          {
            type: "text",
            key: "coupleNames",
            label: "Couple names",
            placeholder: "e.g. Ayesha & Ali",
            maxLength: 60,
            cart: "message",
          },
          {
            type: "date",
            key: "weddingDate",
            label: "Wedding date",
            short: "Wedding date",
            minDaysAhead: 7,
            cart: "message",
          },
          
        ],
      },
      {
        title: "Tray",
        fields: [
          {
            type: "pick",
            key: "trayDryfruits",
            label: "Pick 4 Dry fruits items",
            text: "A wooden tray with mixed dry fruits.", // BADLO
            short: "Tray Dry fruits",
            count: 4,
            options: [
              { name: "Pistachio" },
              { name: "Pine Nuts" },
                { name: "Hazelnut" },
                { name: "Peanuts" },
              { name: "Almond" },
              { name: "Cashew" },
              { name: "Walnut" },
              { name: "Raisins" },
            ],
          },
          {
            type: "pick",
            key: "trayChocolates",
            label: "Pick 10 chocolates",
            short: "Tray chocolates",
            count: 10,
            options: [
              { name: "Dairy Milk" },
              { name: "Snickers" },
                { name: "KitKat" },
              { name: "Moro" },
            ],
          },
        ],
      },
      {
        title: "Hamper",
        fields: [
          {
            type: "list",
            label: "Gift hamper basket",
            text: "A wooden basket with flowers and gifts.", // BADLO
            items: ["Skincare & beauty items", "Decorative flowers", "Pearl details"],
          },
          {
            type: "text",
            key: "hamperIdeas",
            label: "Any ideas for the hamper?",
            short: "Hamper ideas",
            optional: true,
            long: true,
            cart: "message",
          },
        ],
      },
      {
        title: "Bouquet",
        fields: [
          {
            type: "choice",
            key: "Flowers",
            label: "Fresh Flowers",
            options: ["Red Roses", "Lilly Flowers", "Pink Flowers", "White Flowers"],
            cart: "ribbon",
          },
            {
            type: "choice",
            key: "wrap",
            label: "Wrap colour",
            options: ["Lavendar", "White", "Black", "Pink", "Blue"],
            cart: "wrapping",
          },
          
          {
            type: "date",
            key: "delivery",
            label: "Delivery date",
            minDaysAhead: 7,
             note: "Please place your order at least 1 week before the wedding.",
          },
        ],
      },
    ],
  },
];

export function getDeal(id: string | undefined) {
  return DEALS.find((d) => d.id === id);
}