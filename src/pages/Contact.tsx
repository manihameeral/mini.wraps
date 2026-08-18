import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Clock, LoaderCircle, Mail } from "lucide-react";
import { useToast } from "../context/ToastContext";

function InstagramIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
  );
}

export default function ContactPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!subject || !message) {
      toast("Please fill in all fields.", "error");
      return;
    }
    setSending(true);
    await new Promise((r) => setTimeout(r, 1000));
    setSending(false);
    toast("Thank you for reaching out. We'll get back to you shortly.");
    setSubject("");
    setMessage("");
  };

  const info = [
    { icon: Mail, label: "Email", value: "manihameeral@gmail.com" },
    {
      icon: InstagramIcon,
      label: "Instagram",
      value: "mini.wraps",
      href: "https://www.instagram.com/mini.wraps/",
    },
    { icon: Clock, label: "Available hours", value: "10 AM to 10 PM" },
  ];

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-6 flex items-center gap-3">
        <button type="button" onClick={() => navigate(-1)} className="rounded-lg p-2 hover:bg-secondary">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-lg font-bold text-ink">Contact Us</h1>
      </div>

      <div className="mb-7 space-y-3.5 rounded-2xl border border-border bg-surface p-4">
        {info.map((item) => (
          <div key={item.label} className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-primary/10 text-primary">
              <item.icon size={15} />
            </span>
            <div>
              <p className="text-[11px] text-muted">{item.label}</p>
              {"href" in item && item.href ? (
                <a
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-medium text-primary hover:underline"
                >
                  {item.value}
                </a>
              ) : (
                <p className="text-sm font-medium">{item.value}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      <h2 className="mb-4 text-lg font-bold text-ink">Send a Message</h2>
      <label className="mb-2 block text-[13px] font-medium">Subject</label>
      <input
        className="mb-4 w-full rounded-xl border-[1.5px] border-border bg-surface px-4 py-3 text-[15px] outline-none focus:border-primary"
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        placeholder="How can we help you?"
      />
      <label className="mb-2 block text-[13px] font-medium">Message</label>
      <textarea
        className="mb-4 min-h-[120px] w-full rounded-xl border-[1.5px] border-border bg-surface px-4 py-3 text-[15px] outline-none focus:border-primary"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Write your message here..."
      />
      <button
        type="button"
        onClick={handleSend}
        disabled={sending}
        className="flex w-full items-center justify-center rounded-xl bg-primary py-4 text-base font-bold text-white disabled:opacity-70"
      >
        {sending ? <LoaderCircle className="animate-spin" /> : "Send Message"}
      </button>
    </div>
  );
}
