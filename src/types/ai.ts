export type Recipient = "Friend" | "Mom" | "Partner" | "Sibling" | "Teacher";
export type Occasion =
  | "Birthday"
  | "Anniversary"
  | "Sorry"
  | "Congratulations"
  | "Just Because"
  | "Eid";
export type Personality = "Funny" | "Romantic" | "Elegant" | "Minimal" | "Emotional";
export type Gender = "Male" | "Female";
export type Budget = "Rs 1000" | "Rs 2000" | "Rs 3000" | "Rs 5000+";

export interface QuizAnswers {
  recipient: string;
  gender: Gender;
  age: string;
  place: string;
  occasion: string;
  personality: string;
  interest: string;
  budget: string;
}

export interface SuggestedGift {
  productId?: string;
  giftName: string;
  description: string;
  estimatedPrice: string;
  imageUrl: string;
  contents: string[];
  reason?: string;
}

export interface AIRecommendation extends SuggestedGift {
  id: string;
  explanation: string;
  occasionTag: string;
  alternatives: SuggestedGift[];
}
