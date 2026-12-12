import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronRight, LoaderCircle, RefreshCw } from "lucide-react";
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
const QUIZ_KEY = "mini.wraps.wrapwiseReturn";

type SavedQuiz = {
  answers: QuizAnswers;
  result: AIRecommendation;
  pickIndex: number;
};

function readSavedQuiz(raw: string | null): SavedQuiz | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<SavedQuiz>;
    if (!data.result || typeof data.result.giftName !== "string" || !Array.isArray(data.result.alternatives)) return null;
    if (!data.answers || typeof data.answers.recipient !== "string" || typeof data.answers.budget !== "string") return null;
    return {
      answers: data.answers,
      result: data.result,
      pickIndex: typeof data.pickIndex === "number" ? data.pickIndex : 0,
    };
  } catch {
    return null;
  }
}

const OTHER_STEPS = new Set(["recipient", "age", "place", "occasion", "personality", "interest", "budget"]);
const OTHER_PLACEHOLDER: Record<string, string> = {
  recipient: "Type who they are",
  age: "Type their age",
  place: "Type their city or area",
  occasion: "Type the occasion",
  personality: "Type their personality",
  interest: "Type what they like",
  budget: "Type a budget, such as Rs 4000",
};

const STEPS = [
  {
    key: "recipient" as const,
    question: "Who is this gift for?",
    options: ["Friend", "Mom", "Partner", "Sibling", "Teacher"] as Recipient[],
  },
  {
    key: "gender" as const,
    question: "What is their gender?",
    options: ["Male", "Female"] as Gender[],
  },
  {
    key: "age" as const,
    question: "How old are they?",
    options: ["Under 12", "Teen", "18-25", "26-35", "36-50", "50+"],
  },
  {
    key: "place" as const,
    question: "Where are they?",
    options: ["Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan", "Islamabad"],
  },
  {
    key: "occasion" as const,
    question: "What is the occasion?",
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
    options: ["Funny", "Romantic", "Elegant", "Minimal", "Emotional"] as Personality[],
  },
  {
    key: "interest" as const,
    question: "What are they into?",
    options: ["Books", "Food", "Fashion", "Sports", "Art", "Music"],
  },
  {
    key: "budget" as const,
    question: "What is your budget?",
    options: ["Rs 1000", "Rs 2000", "Rs 3000", "Rs 5000+"] as Budget[],
  },
];

export default function AIPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Partial<QuizAnswers>>({});
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<AIRecommendation | null>(null);
  const [naming, setNaming] = useState(false);
  const [customValue, setCustomValue] = useState("");
  const [pickIndex, setPickIndex] = useState(0);

  useEffect(() => {
    const saved = readSavedQuiz(sessionStorage.getItem(QUIZ_KEY));
    if (!saved) return;
    setAnswers(saved.answers);
    setResult(saved.result);
    setPickIndex(saved.pickIndex);
    setStep(STEPS.length - 1);
    const clearSaved = window.setTimeout(() => sessionStorage.removeItem(QUIZ_KEY), 0);
    return () => window.clearTimeout(clearSaved);
  }, []);

  const currentStep = STEPS[step];
  const progress = (step / STEPS.length) * 100;

  const leaveQuiz = () => {
    if (location.key !== "default") navigate(-1);
    else navigate("/");
  };

  const goBack = () => {
    if (result) {
      setResult(null);
      setStep(STEPS.length - 1);
      return;
    }
    if (step === 0) {
      leaveQuiz();
      return;
    }
    setStep(step - 1);
  };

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

  const savedAnswer = answers[currentStep.key];

  useEffect(() => {
    const stepDef = STEPS[step];
    if (!OTHER_STEPS.has(stepDef.key)) {
      setNaming(false);
      setCustomValue("");
      return;
    }
    const saved = answers[stepDef.key];
    const options = stepDef.options as readonly string[];
    if (typeof saved === "string" && !options.includes(saved)) {
      setNaming(true);
      setCustomValue(saved);
      return;
    }
    setNaming(false);
    setCustomValue("");
  }, [step, savedAnswer]);

  const confirmCustom = () => {
    const value = customValue.trim().slice(0, 40);
    if (!value) return;
    void handleSelect(value);
  };

  const handleReset = () => {
    sessionStorage.removeItem(QUIZ_KEY);
    setStep(0);
    setAnswers({});
    setResult(null);
    setAnalyzing(false);
    setNaming(false);
    setCustomValue("");
    setPickIndex(0);
  };

  const rememberQuiz = (index: number) => {
    if (!result) return;
    setPickIndex(index);
    sessionStorage.setItem(QUIZ_KEY, JSON.stringify({ answers, result, pickIndex: index }));
  };

  if (analyzing) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center text-center">
        <LoaderCircle size={26} className="animate-spin text-accent" />
        <h1 className="mt-6 font-display text-[28px] font-semibold tracking-tight text-ink">Finding a gift</h1>
        <p className="mt-2 text-sm text-muted">Looking through the shop</p>
      </div>
    );
  }

  if (result) {
    return (
      <div className="pt-2">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={goBack}
            className="-ml-1 inline-flex items-center gap-1 text-sm font-medium text-ink"
          >
            <ArrowLeft size={18} />
            Back
          </button>
          <p className="text-[11px] font-medium tracking-[0.2em] text-muted uppercase">WrapWise</p>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted"
          >
            <RefreshCw size={14} />
            Start over
          </button>
        </div>
        <p className="mt-6 text-sm leading-6 text-muted">
          For {answers.recipient?.toLowerCase()}, {answers.age?.toLowerCase()}, {answers.place}, {answers.occasion?.toLowerCase()}
        </p>
        <div className="mt-5">
          <AIRecommendationCard
            key={result.id}
            recommendation={result}
            initialPick={pickIndex}
            onOpenGift={rememberQuiz}
          />
        </div>
      </div>
    );
  }

  const chosen = typeof savedAnswer === "string" ? savedAnswer : "";

  return (
    <div className="mx-auto flex min-h-[68vh] max-w-md flex-col pt-2">
      <div className="flex items-center justify-between">
        {step === 0 ? (
          <button
            type="button"
            onClick={leaveQuiz}
            aria-label="Back"
            className="-ml-2 grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-secondary"
          >
            <ArrowLeft size={20} />
          </button>
        ) : (
          <span className="w-10" />
        )}
        <p className="text-[11px] font-medium tracking-[0.2em] text-muted uppercase">WrapWise</p>
        <span className="w-10 text-right text-xs font-semibold tabular-nums text-accent">
          {step + 1}/{STEPS.length}
        </span>
      </div>
      <div className="mt-4 h-1 overflow-hidden rounded-full bg-accent/20">
        <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${progress}%` }} />
      </div>

      <h1 className="mt-8 font-display text-[32px] leading-[1.15] font-semibold tracking-tight text-ink">{currentStep.question}</h1>

      <div className="mt-6 overflow-hidden rounded-[24px] border border-border bg-surface">
        {currentStep.options.map((opt) => {
          const selected = chosen === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => {
                setNaming(false);
                void handleSelect(opt);
              }}
              className={`flex w-full items-center justify-between gap-3 border-b border-border px-5 py-4 text-left text-[15px] text-ink transition last:border-b-0 hover:bg-secondary/60 ${
                selected ? "bg-secondary font-semibold" : "font-medium"
              }`}
            >
              {opt}
              <ChevronRight size={16} className="text-accent" />
            </button>
          );
        })}
        {OTHER_STEPS.has(currentStep.key) && (
          <button
            type="button"
            onClick={() => setNaming(true)}
            className={`flex w-full items-center justify-between gap-3 border-t border-border px-5 py-4 text-left text-[15px] text-ink transition hover:bg-secondary/60 ${
              naming || (chosen !== "" && !(currentStep.options as readonly string[]).includes(chosen))
                ? "bg-secondary font-semibold"
                : "font-medium"
            }`}
          >
            Other
            <ChevronRight size={16} className="text-accent" />
          </button>
        )}
      </div>

      {OTHER_STEPS.has(currentStep.key) && naming && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            confirmCustom();
          }}
          className="mt-3 flex flex-col gap-2.5"
        >
          <input
            value={customValue}
            onChange={(event) => setCustomValue(event.target.value)}
            placeholder={OTHER_PLACEHOLDER[currentStep.key]}
            maxLength={40}
            autoFocus
            className="rounded-2xl border border-accent bg-surface px-5 py-4 text-[15px] font-medium text-ink outline-none placeholder:text-muted"
          />
          <button
            type="submit"
            disabled={customValue.trim().length === 0}
            className="rounded-full bg-accent py-3.5 text-sm font-semibold text-white disabled:opacity-40"
          >
            Continue
          </button>
        </form>
      )}

      {step > 0 && (
        <button
          type="button"
          onClick={goBack}
          className="mt-6 inline-flex items-center gap-1.5 self-start text-sm font-medium text-muted"
        >
          <ArrowLeft size={15} />
          Back
        </button>
      )}
    </div>
  );
}
