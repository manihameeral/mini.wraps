import { useNavigate } from "react-router-dom";
import { ArrowLeft, Calendar, DollarSign, Heart, User, Users, Zap } from "lucide-react";

const STEPS = [
  {
    n: "1",
    icon: User,
    title: "Who is this gift for?",
    detail: "Choose Friend, Mom, Partner, Sibling, or Teacher.",
  },
  {
    n: "2",
    icon: Users,
    title: "What is their gender?",
    detail: "Choose Male or Female so gifts match the person.",
  },
  {
    n: "3",
    icon: Calendar,
    title: "What is the occasion?",
    detail: "Choose Birthday, Anniversary, Sorry, Congratulations, Just Because, or Eid.",
  },
  {
    n: "4",
    icon: Heart,
    title: "Choose their personality",
    detail: "Choose Funny, Romantic, Elegant, Minimal, or Emotional.",
  },
  {
    n: "5",
    icon: DollarSign,
    title: "What is your budget?",
    detail: "Choose Rs 1000, Rs 2000, Rs 3000, or Rs 5000+.",
  },
];

export default function AIGuidePage() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-6 flex items-center gap-3">
        <button type="button" onClick={() => navigate(-1)} className="rounded-lg p-2 hover:bg-secondary">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-lg font-bold text-ink">WrapWise AI</h1>
      </div>

      <div className="mb-5 flex items-start gap-3 rounded-[14px] border border-primary/30 bg-primary/10 p-3.5">
        <Zap size={22} className="mt-0.5 text-gold" />
        <p className="text-[13px] leading-5 text-ink">
          WrapWise is mini.wraps’ free gifting assistant. It asks about the person, their age,
          where they live, the occasion, their style, their interests, and the budget, then
          suggests two gifts from the shop and two original ideas that are not sold here.
        </p>
      </div>

      <section className="mb-6">
        <h2 className="mb-2 text-[13px] font-bold tracking-wide text-primary uppercase">
          What it is for
        </h2>
        <div className="rounded-2xl border border-border bg-surface p-4 text-[13px] leading-6 text-ink">
          <p className="mb-2">
            Use WrapWise when you know who you are buying for, but you are not sure which gift to
            pick. Two suggestions come from the shop. Two are original ideas from the quiz, not from the catalog.
          </p>
          <p>
            It is free. You can customize the idea, add it to your cart, or choose another idea
            from the list. If you would rather pick every item yourself, use the Customize tab
            instead.
          </p>
        </div>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-[13px] font-bold tracking-wide text-primary uppercase">
          How to use it
        </h2>
        <div className="mb-3 rounded-2xl border border-border bg-surface p-4 text-[13px] leading-6 text-ink">
          <p>
            On Home, tap the WrapWise AI card. Answer each question by selecting one option. After
            the last answer, WrapWise shows a gift with what it includes and the price.
          </p>
        </div>
        <div className="space-y-2">
          {STEPS.map((step) => (
            <div
              key={step.n}
              className="flex gap-3 rounded-2xl border border-border bg-surface p-3.5"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-primary/10 text-primary">
                <step.icon size={16} />
              </span>
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-gold uppercase">
                  Step {step.n}
                </p>
                <p className="text-sm font-semibold text-ink">{step.title}</p>
                <p className="text-[13px] text-muted">{step.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-[13px] font-bold tracking-wide text-primary uppercase">
          After you get a suggestion
        </h2>
        <div className="rounded-2xl border border-border bg-surface p-4 text-[13px] leading-6 text-ink">
          <ul className="list-disc space-y-1.5 pl-4">
            <li>
              <span className="font-semibold">Customize</span> opens the idea in Customize so you
              can add or remove items.
            </li>
            <li>
              <span className="font-semibold">Add to Cart</span> orders that idea as a custom
              hamper.
            </li>
            <li>
              <span className="font-semibold">Other gifts that fit</span> lets you switch to
              another idea from the same quiz.
            </li>
            <li>
              <span className="font-semibold">Start Over</span> runs the quiz again with
              different answers.
            </li>
          </ul>
        </div>
      </section>

      <button
        type="button"
        onClick={() => navigate("/ai")}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-4 text-[15px] font-bold text-white"
      >
        <Zap size={16} className="text-gold" />
        Open WrapWise AI
      </button>
    </div>
  );
}
