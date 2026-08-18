import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  DollarSign,
  Heart,
  LoaderCircle,
  RefreshCw,
  ShoppingCart,
  User,
  Users,
  Zap,
} from "lucide-react";
import { AIRecommendationCard } from "../components/AIRecommendationCard";
import { fetchRecommendation } from "../lib/ai/fetchRecommendation";
import type {
  AIRecommendation,
  Budget,
  Gender,
  Occasion,
  Personality,
  QuizAnswers,
  Recipient,
} from "../types/ai";
import type { LucideIcon } from "lucide-react";

const STEPS = [
  {
    key: "recipient" as const,
    question: "Who is this gift for?",
    icon: User,
    options: ["Friend", "Mom", "Partner", "Sibling", "Teacher"] as Recipient[],
  },
  {
    key: "gender" as const,
    question: "What is their gender?",
    icon: Users,
    options: ["Male", "Female"] as Gender[],
  },
  {
    key: "occasion" as const,
    question: "What is the occasion?",
    icon: Calendar,
    options: [
      "Birthday",
      "Anniversary",
      "Sorry",
      "Congratulations",
      "Just Because",
      "Eid",
    ] as Occasion[],
  },
  {
    key: "personality" as const,
    question: "Choose their personality",
    icon: Heart,
    options: ["Funny", "Romantic", "Elegant", "Minimal", "Emotional"] as Personality[],
  },
  {
    key: "budget" as const,
    question: "What is your budget?",
    icon: DollarSign,
    options: ["Rs 1000", "Rs 2000", "Rs 3000", "Rs 5000+"] as Budget[],
  },
];

export default function AIPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Partial<QuizAnswers>>({});
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<AIRecommendation | null>(null);
  const [addedToCart, setAddedToCart] = useState(false);

  const currentStep = STEPS[step];
  const progress = (step / STEPS.length) * 100;
  const StepIcon: LucideIcon = currentStep.icon;

  const handleSelect = async (value: string) => {
    const newAnswers = { ...answers, [currentStep.key]: value };
    setAnswers(newAnswers);

    if (step < STEPS.length - 1) {
      setStep(step + 1);
    } else {
      setAnalyzing(true);
      try {
        setResult(await fetchRecommendation(newAnswers as QuizAnswers));
      } finally {
        setAnalyzing(false);
      }
    }
  };

  const handleReset = () => {
    setStep(0);
    setAnswers({});
    setResult(null);
    setAnalyzing(false);
    setAddedToCart(false);
  };

  if (analyzing) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-5 text-center">
        <div className="flex h-[100px] w-[100px] items-center justify-center rounded-[30px] bg-primary/15">
          <Zap size={40} className="text-primary" />
        </div>
        <h1 className="text-2xl font-bold text-ink">Finding a gift...</h1>
        <p className="px-10 text-sm text-muted">One moment</p>
        <LoaderCircle size={32} className="mt-2 animate-spin text-gold" />
      </div>
    );
  }

  if (result) {
    return (
      <div className="mx-auto max-w-xl">
        <p className="mb-3 text-sm text-muted">
          For {answers.recipient?.toLowerCase()}, {answers.gender?.toLowerCase()},{" "}
          {answers.occasion?.toLowerCase()}
        </p>
        <AIRecommendationCard
          key={result.id}
          recommendation={result}
          onAddedToCart={() => setAddedToCart(true)}
        />
        {addedToCart && (
          <button
            type="button"
            onClick={() => navigate("/cart")}
            className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl bg-ink py-3.5 text-[15px] font-bold text-white"
          >
            <ShoppingCart size={16} className="text-gold" />
            View Cart
          </button>
        )}
        <button
          type="button"
          onClick={handleReset}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-border py-3 text-sm font-medium text-muted"
        >
          <RefreshCw size={15} />
          Start Over
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-7">
        <div className="mb-2 flex justify-between text-xs font-medium">
          <span className="text-muted">
            Step {step + 1} of {STEPS.length}
          </span>
          <span className="text-gold">{Math.round(progress)}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
          <div className="h-full rounded-full bg-gold" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>
      </div>

      <div className="mb-8 flex items-center gap-1.5">
        {STEPS.map((_, i) => (
          <span
            key={i}
            className={`h-2 rounded-full ${i <= step ? "bg-primary" : "bg-secondary"} ${
              i === step ? "w-5" : "w-2"
            }`}
          />
        ))}
      </div>

      <div className="mb-8 text-center">
        <div className="mx-auto mb-5 flex h-[72px] w-[72px] items-center justify-center rounded-[22px] bg-primary/10">
          <StepIcon size={28} className="text-primary" />
        </div>
        <h1 className="mb-2 text-2xl font-bold text-ink">{currentStep.question}</h1>
        <p className="text-sm text-muted">Select one option to continue</p>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        {currentStep.options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => handleSelect(opt)}
            className="min-w-[100px] rounded-2xl border-[1.5px] border-border bg-surface px-[22px] py-4 text-[15px] font-semibold text-ink shadow-[0_2px_6px_rgba(45,27,74,0.04)] hover:border-primary"
          >
            {opt}
          </button>
        ))}
      </div>

      {step > 0 && (
        <button
          type="button"
          onClick={() => setStep(step - 1)}
          className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-border py-3 text-sm font-medium text-muted"
        >
          <ArrowLeft size={15} />
          Back
        </button>
      )}
    </div>
  );
}
