export type Category =
  | "Gift Boxes"
  | "Baskets"
  | "Bouquets"
  | "Custom Hampers"
  | "Eid"
  | "Birthday";

export interface Product {
  id: string;
  name: string;
  category: Category;
  price: number;
  description: string;
  imageUrl: string;
  customizable?: boolean;
  tags?: string[];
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
    name: "Memories Gift Box",
    category: "Gift Boxes",
    price: 2000,
    description:
      "A personalized romantic gift box with a framed photo collage, Cadbury Dairy Milk, Opus chocolates, and handwritten notes, “My heart is, and always will be, yours.”",
    imageUrl: "",
    tags: ["premium", "popular"],
  },
  {
    id: "p2",
    name: "Custom Love & Treats Hamper",
    category: "Gift Boxes",
    price: 1500,
    description:
      "A fun gift box packed with Candyland snacks, Choco Pie, a pink scrunchie, flower hair clip, unicorn pen, and a handwritten note.",
    imageUrl: "",
    tags: ["bestseller"],
  },
  {
    id: "p1b",
    name: "Fashion & Clothes Gift Box",
    category: "Gift Boxes",
    price: 2500,
    description:
      "Two ribbon-tied hijabs (burgundy and mint), flower hair clips, and a personalised mini.wraps card, a stylish present for the fashion-lover in your life.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "p1c",
    name: "Happy Anniversary Gift Box",
    category: "Gift Boxes",
    price: 2200,
    description:
      "A stacked mini.wraps box with heart- and star-wrapped gifts, Cadbury Dairy Milk, a gold heart chocolate, a Happy Half Graduation note, and a handmade HAPPY ANNIVERSARY kraft banner.",
    imageUrl: "",
    tags: ["romantic", "popular"],
  },
  {
    id: "p1d",
    name: "Bracelet & Verse Jar Gift Box",
    category: "Gift Boxes",
    price: 1800,
    description:
      "A curated box with beaded bracelets, flower hair claws, a peach macrame keychain, a Quran Verse Jar, and a thank-you card, ready to unbox.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "p1e",
    name: "Hijab & Self-Care Gift Box",
    category: "Gift Boxes",
    price: 2800,
    description:
      "A black gift box with a red-ribbon hijab, Polaroid photos, Young’s Choco Bliss, a digital tasbih counter, celestial notebook, BIOAQUA sheet mask, scrunchie, and hijab pins.",
    imageUrl: "",
    tags: ["premium", "popular"],
  },
  {
    id: "p1f",
    name: "Happy To See You Gift Box",
    category: "Gift Boxes",
    price: 1800,
    description:
      "A white gift box tied with a deep purple satin bow and a mini.wraps sticker that reads “This package is happy to see you.”",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "p1g",
    name: "Heart Wrap & Treats Gift Box",
    category: "Gift Boxes",
    price: 2000,
    description:
      "Heart-print kraft wrap tied with twine, a pink beaded bracelet, folded pink fabric, Candyland Sonnet chocolate, and the “happy to see you” box sticker.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "p1h",
    name: "Verse Jar & Jewellery Gift Box",
    category: "Gift Boxes",
    price: 2800,
    description:
      "A white box with a Quran Verse Jar, name-bead bracelet, flower necklace, charm bracelet, Polaroid photos, and a purple-ribbon memory bundle.",
    imageUrl: "",
    tags: ["premium", "popular"],
  },
  {
    id: "p1i",
    name: "Verse Jar & Navy Hijab Box",
    category: "Gift Boxes",
    price: 2500,
    description:
      "A navy ribbon-tied hijab, Quran Verse Jar with Read Me When mood tags, heart-print wrap, a mini.wraps card, and a crochet-bow hair accessory.",
    imageUrl: "",
    tags: ["premium", "popular"],
  },
  {
    id: "p1j",
    name: "Sage & Terracotta Hijab Box",
    category: "Gift Boxes",
    price: 2200,
    description:
      "Two ribbon-tied hijabs in sage and terracotta, colourful hijab pins on a mini.wraps sticker card, and a personalised “unbox moments that matter” note.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "p1k",
    name: "Orange Mug & Name Bracelet Box",
    category: "Gift Boxes",
    price: 2000,
    description:
      "A ribbon-tied orange mug, flower hair clips, a pink flower hair claw, a personalised name-bead bracelet, and a handwritten Happy Birthday card.",
    imageUrl: "",
    tags: ["birthday", "popular"],
  },

  // Baskets
  {
    id: "p4",
    name: "Snacks Basket",
    category: "Baskets",
    price: 2200,
    description:
      "A wicker basket with Lay’s chips, Como triple chocolate biscuits, a Quran Verse Jar by mini.wraps, and a Happy Birthday note.",
    imageUrl: "",
    tags: ["fresh"],
  },
  {
    id: "p3",
    name: "Elegant Self-Care Gift Hamper",
    category: "Baskets",
    price: 2000,
    description:
      "A self-care hamper with press-on nails, body mist, a branded pouch, and beauty treats, wrapped in pink mesh with a white satin bow.",
    imageUrl: "",
    tags: ["premium", "large"],
  },
  {
    id: "p6",
    name: "Gourmet Snack Basket",
    category: "Baskets",
    price: 2800,
    description:
      "A men’s gift basket with a Zellbury t-shirt and socks, leather wallet, Forever perfume, chocolate, a Quran Verse Jar, and a Happy Birthday card.",
    imageUrl: "",
    tags: ["premium"],
  },
  {
    id: "p4b",
    name: "Bangles & Beauty Basket",
    category: "Baskets",
    price: 3200,
    description:
      "A festive basket with gold hoop earrings, beaded bangles, Kurkure, Jubilee chocolate, and a Happy Eid card from @mini_wraps.",
    imageUrl: "",
    tags: ["premium", "popular"],
  },
  {
    id: "p4c",
    name: "Scarf & Earbuds Gift Basket",
    category: "Baskets",
    price: 3200,
    description:
      "A cream-and-gold handled basket with Air31 true-wireless earbuds, a wrapped scarf, Cake Up, Candyland Puffs, and LU Milco biscuits.",
    imageUrl: "",
    tags: ["premium", "popular"],
  },
  {
    id: "p4d",
    name: "Men's Birthday Perfume Basket",
    category: "Baskets",
    price: 3200,
    description:
      "A tulle-wrapped basket with a black bow, Activity Sky men’s eau de toilette, Cadbury Dairy Milk, a HAPPY BIRTHDAY gift box, folded fabric, and a “we bee-long together” card.",
    imageUrl: "",
    tags: ["premium", "popular"],
  },

  // Bouquets
  {
    id: "p7",
    name: "Butterfly Fairy Lights Bouquet",
    category: "Bouquets",
    price: 1800,
    description:
      "A glowing bouquet of pink butterflies and warm fairy lights, wrapped in peach paper, a dreamy gift that lights up the room.",
    imageUrl: "",
    tags: ["romantic", "bestseller"],
  },
  {
    id: "p8",
    name: "Crochet Flower Gift Box",
    category: "Bouquets",
    price: 1600,
    description:
      "Handmade crochet tulips and a crochet sunflower, wrapped in kraft paper, paired with a Quran Verse Jar and “Read me when you are” mood tags.",
    imageUrl: "",
    tags: ["elegant"],
  },
  {
    id: "p9",
    name: "Chocolate Bouquet",
    category: "Bouquets",
    price: 2000,
    description:
      "A bouquet of Cadbury Dairy Milk, Dairy Milk Bubbly, Fruit & Nut, Snickers, and Opus bars, wrapped in lilac paper with a purple satin bow.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "p10",
    name: "Crochet Sunflower Bouquet",
    category: "Bouquets",
    price: 1400,
    description:
      "A single handmade crochet sunflower wrapped in kraft paper and twine, a long-lasting bouquet she can keep forever.",
    imageUrl: "",
    tags: ["cheerful"],
  },
  {
    id: "p10b",
    name: "Jewellery & Treats Gift Bouquet",
    category: "Bouquets",
    price: 2400,
    description:
      "A gold-grid gift bouquet with jhumka earrings, Bittens chocolate, a star hair claw, glitter tape, and a mini.wraps note, shown with purple- and lilac-ribbon gift boxes.",
    imageUrl: "",
    tags: ["popular"],
  },
  {
    id: "p10c",
    name: "Happy Eid Gift Bouquet",
    category: "Bouquets",
    price: 2200,
    description:
      "A peach-and-gold bouquet with white jhumkas, Bittens chocolate, a flower hair clip, and a Happy Eid card from @mini.wraps, lots of love and duas on this blessed day.",
    imageUrl: "",
    tags: ["eid", "popular"],
  },
  {
    id: "p10d",
    name: "Polaroid Memory Bouquet",
    category: "Bouquets",
    price: 2200,
    description:
      "Polaroid photos gathered in lilac paper with a deep purple satin bow, shown with a Quran Verse Jar, name jewellery, and a mini.wraps “unbox moments that matter” card.",
    imageUrl: "",
    tags: ["romantic", "popular"],
  },

  // Custom Hampers
  {
    id: "p11",
    name: "Build Your Own Hamper",
    category: "Custom Hampers",
    price: 3000,
    description:
      "A custom birthday set with a photo bouquet, snack basket (chips and Dairy Milk), and a handwritten happy birthday card.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "popular"],
  },
  {
    id: "p12",
    name: "Personalized Gift Set",
    category: "Custom Hampers",
    price: 2500,
    description:
      "An orange mug, flower hair clips, a name-bead bracelet, and birthday cards, tailored with their name on the mini.wraps note.",
    imageUrl: "",
    customizable: true,
    tags: ["custom"],
  },
  {
    id: "p12b",
    name: "Couple's Memory Hamper",
    category: "Custom Hampers",
    price: 4000,
    description:
      "A framed “5 Year with you” photo collage, Cadbury cookies, love notes, memory scrolls, and a mini letter jar for two.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "romantic"],
  },
  {
    id: "p12c",
    name: "Nikah & Wedding Gift Hamper",
    category: "Custom Hampers",
    price: 3500,
    description:
      "A framed Nikahnama keepsake with names, date, and Qur’an verse, a lasting gift for the nikah and wedding day.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "premium"],
  },
  {
    id: "p12d",
    name: "Wedding Favour Cones",
    category: "Custom Hampers",
    price: 3200,
    description:
      "Personalised wedding favour cones with colourful saunf treats, plus gold-heart chocolate cards printed with the couple’s names and date.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "popular"],
  },
  {
    id: "p12e",
    name: "Lyrics & Love Letters Hamper",
    category: "Custom Hampers",
    price: 2800,
    description:
      "A navy gift box with shredded filler, Cadbury Dairy Milk, a heart-print kraft wrap, song-lyric cards, a photo letter, and a lipstick-kiss note.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "romantic"],
  },
  {
    id: "p12f",
    name: "My Man Jeans Hamper",
    category: "Custom Hampers",
    price: 3500,
    description:
      "Ribbon-tied denim jeans, a kraft “my man” envelope, a twine-wrapped memory scroll, and a rose illustration card, a custom hamper for him.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "popular"],
  },
  {
    id: "p12g",
    name: "Soulmates Sticker Gift Bag",
    category: "Custom Hampers",
    price: 1800,
    description:
      "A light-blue gift bag personalised with SoulMates, evil-eye, pretty boy, and love-you stickers, wrap their hamper with a message that feels theirs.",
    imageUrl: "",
    customizable: true,
    tags: ["custom"],
  },
  {
    id: "p12h",
    name: "Friendship Photo Collage Frame",
    category: "Custom Hampers",
    price: 2500,
    description:
      "A framed scrapbook collage with black-and-white memories and colour cut-outs of you two, a keepsake to tuck into any custom hamper.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "popular"],
  },
  {
    id: "p12i",
    name: "Framed Certificate of Appreciation",
    category: "Custom Hampers",
    price: 2200,
    description:
      "A black-framed certificate of appreciation, tied with a white satin bow, personalised with their name, date, and a message from mini.wraps.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "premium"],
  },
  {
    id: "p12j",
    name: "Personalised Name Jewellery Set",
    category: "Custom Hampers",
    price: 1800,
    description:
      "A purple butterfly necklace and beaded name bracelets on mini.wraps cards, spell their name and add it to any custom hamper.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "popular"],
  },
  {
    id: "p12k",
    name: "Read Me When Mood Jar",
    category: "Custom Hampers",
    price: 1500,
    description:
      "A glass jar of colourful notes labelled “Read me when you are” happy, angry, thankful, anxious, lonely, or sad, plus a mini.wraps card in a black gift box.",
    imageUrl: "",
    customizable: true,
    tags: ["custom", "popular"],
  },

  // Eid
  {
    id: "p13",
    name: "Eid Perfume & Luxury Gift Set",
    category: "Eid",
    price: 3500,
    description:
      "J. Janan Gold Edition perfume, kraft-wrapped treats, a Happy Eid card, and a personalised mini.wraps note.",
    imageUrl: "",
    tags: ["eid", "premium"],
  },
  {
    id: "p14",
    name: "Eid Jewellery & Jhumka Box",
    category: "Eid",
    price: 2200,
    description:
      "Black jhumka earrings, a stack of purple bangles, a mehndi cone, Bittens chocolate, a flower hair clip, and an Eid Mubarak card.",
    imageUrl: "",
    tags: ["eid"],
  },
  {
    id: "p14b",
    name: "Eid Mubarak Bouquet",
    category: "Eid",
    price: 2800,
    description:
      "Gold jhumkas, glitter bangles, a mehndi cone, gold heart chocolate, and an Eid Mubarak card, wrapped in black marble paper.",
    imageUrl: "",
    tags: ["ramadan", "popular"],
  },
  {
    id: "p14c",
    name: "Eid Mubarak Surprise Box",
    category: "Eid",
    price: 2200,
    description:
      "Gold jhumkas, dark bangles, a blue flower hair clip, Cocomo biscuits, and an Eid Mubarak card on purple tissue, unbox moments that matter.",
    imageUrl: "",
    tags: ["eid", "popular"],
  },
  {
    id: "p14d",
    name: "Eid Ribbon Boxes & Treats Set",
    category: "Eid",
    price: 2800,
    description:
      "Two white Eid gift boxes with purple and lilac satin bows, plus a gold-grid bouquet of jhumkas, Bittens chocolate, a star hair claw, and a blessed-day note.",
    imageUrl: "",
    tags: ["eid", "popular"],
  },
  {
    id: "p14e",
    name: "Happy Eid Jhumka Bouquet",
    category: "Eid",
    price: 2200,
    description:
      "A peach-and-gold Eid bouquet with white jhumkas, Bittens chocolate, a flower hair clip, and a Happy Eid card from @mini.wraps.",
    imageUrl: "",
    tags: ["eid", "popular"],
  },
  {
    id: "p14f",
    name: "Eid Jhumka & Cocomo Box",
    category: "Eid",
    price: 2200,
    description:
      "Gold jhumkas, black bangles with a white ribbon, a gold-tied mehndi cone, Cocomo biscuits, a blue flower clip, and an Eid Mubarak card on purple tissue.",
    imageUrl: "",
    tags: ["eid", "popular"],
  },
  {
    id: "p14g",
    name: "Happy Eid Cocomo Surprise Box",
    category: "Eid",
    price: 2000,
    description:
      "Cocomo Triple Chocolate, gold jhumkas, a purple-ribbon treat, a glitter flower, and a Happy Eid card from @mini.wraps on purple shredded paper.",
    imageUrl: "",
    tags: ["eid"],
  },
  {
    id: "p14h",
    name: "Eid Purple Bangles & Mehndi Box",
    category: "Eid",
    price: 2200,
    description:
      "Purple glitter bangles, navy earrings, Bittens chocolate, a foil-wrapped mehndi cone, a purple flower clip, and a Happy Eid card from @mini.wraps.",
    imageUrl: "",
    tags: ["eid", "popular"],
  },

  // Birthday
  {
    id: "p5",
    name: "Birthday Present",
    category: "Birthday",
    price: 1500,
    description:
      "A birthday gift box with a bow tumbler, Choco Pie, custom chocolate, gold heart chocolate, Big Fresh mints, and “unbox moments that matter” cards.",
    imageUrl: "",
    tags: ["birthday", "popular"],
  },
  {
    id: "p15",
    name: "Birthday Celebration Box",
    category: "Birthday",
    price: 2000,
    description:
      "Knorr noodles, Gluco Teddy, Choco-Moco, Wispy chocolate, a strawberry lollipop, flower clips, a scrunchie, colourful pens, and a Happy Birthday card.",
    imageUrl: "",
    tags: ["birthday", "bestseller"],
  },
  {
    id: "p16",
    name: "Birthday Cake & Flowers",
    category: "Birthday",
    price: 2800,
    description:
      "A custom bento cake with piped lettering, paired with the butterfly fairy-lights bouquet, delivered together as one birthday surprise.",
    imageUrl: "",
    tags: ["birthday", "popular"],
  },
  {
    id: "p16b",
    name: "Chocolate Birthday Bouquet",
    category: "Birthday",
    price: 1800,
    description:
      "Seven Cadbury Dairy Milk bars with red roses, wrapped in gold-grid paper and a maroon satin bow, plus a personalised birthday card.",
    imageUrl: "",
    tags: ["birthday"],
  },
  {
    id: "p16c",
    name: "Fun Birthday Snack Box",
    category: "Birthday",
    price: 2500,
    description:
      "Spicy noodles, Gluco Teddy, glitter pens, a scrunchie, an All Love lollipop, and a handwritten Happy Birthday card, made for teens and fun-lovers.",
    imageUrl: "",
    tags: ["birthday", "popular"],
  },
  {
    id: "p16d",
    name: "Happy Birthday Perfume Box",
    category: "Birthday",
    price: 2800,
    description:
      "A HAPPY BIRTHDAY banner box with ribbon-tied green fabric, Polaroid photos, Blue Lady perfume, Dream Cherry chocolates, and personalised “my girl” stickers.",
    imageUrl: "",
    tags: ["birthday", "popular"],
  },
  {
    id: "p16e",
    name: "Lyrics & Rose Necklace Birthday Box",
    category: "Birthday",
    price: 2500,
    description:
      "A HAPPY BIRTHDAY banner box with a “Lyrics That Remind Me of You” card, a twine-tied memory scroll, a rose pendant necklace, and purple tissue.",
    imageUrl: "",
    tags: ["birthday", "romantic"],
  },
  {
    id: "p16f",
    name: "Photo Bouquet & Snack Basket Set",
    category: "Birthday",
    price: 3000,
    description:
      "A Polaroid photo bouquet in lilac paper, a gold-rim snack basket, and a handwritten happy birthday card, a full birthday surprise in one set.",
    imageUrl: "",
    tags: ["birthday", "popular"],
  },
];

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
};

export const PRODUCTS: Product[] = RAW_PRODUCTS.map((p) => ({
  ...p,
  imageUrl: IMAGE_FILE[p.id] ?? `/images/prod_${p.id}.jpg`,
}));

export const BESTSELLERS: Product[] = [
  {
    ...PRODUCTS.find((p) => p.id === "p16b")!,
    name: "Dairy Milk Chocolate Bouquet",
    category: "Bouquets",
    price: 1800,
  },
  {
    ...PRODUCTS.find((p) => p.id === "p15")!,
    name: "Happy Birthday Gift Box",
    category: "Gift Boxes",
    price: 2500,
  },
  PRODUCTS.find((p) => p.id === "p12d")!,
  {
    ...PRODUCTS.find((p) => p.id === "p12b")!,
    name: "Romantic Memory Box",
    category: "Gift Boxes",
    price: 2800,
  },
  PRODUCTS.find((p) => p.id === "p7")!,
  PRODUCTS.find((p) => p.id === "p1c")!,
  PRODUCTS.find((p) => p.id === "p4d")!,
  PRODUCTS.find((p) => p.id === "p14e")!,
  PRODUCTS.find((p) => p.id === "p12k")!,
  PRODUCTS.find((p) => p.id === "p16f")!,
  PRODUCTS.find((p) => p.id === "p1e")!,
  PRODUCTS.find((p) => p.id === "p10d")!,
];

export const SHIPPING = 200;
