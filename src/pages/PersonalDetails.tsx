import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Camera, ChevronRight, Lock, Mail } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { compressImage } from "../lib/compressImage";

export default function PersonalDetailsPage() {
  const { user, updateAvatar } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const handlePickAvatar = async (file?: File) => {
    if (!file) return;
    try {
      await updateAvatar(await compressImage(file, 480, 0.8));
      toast("Profile picture updated.");
    } catch {
      toast("Could not use that photo.", "error");
    }
  };

  const openPicker = () => fileRef.current?.click();

  return (
    <div className="mx-auto max-w-lg pt-1">
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => navigate("/profile")} className="p-1 text-ink" aria-label="Back">
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-lg font-bold text-ink">Personal details</h1>
      </div>

      <div className="flex flex-col items-center pt-8 pb-6">
        <button type="button" onClick={openPicker} className="relative" aria-label="Change profile picture">
          {user?.avatarUri ? (
            <img src={user.avatarUri} alt="" className="h-28 w-28 rounded-full object-cover" />
          ) : (
            <span className="flex h-28 w-28 items-center justify-center rounded-full bg-primary text-4xl font-bold text-white">
              {user?.name?.charAt(0).toUpperCase() ?? "?"}
            </span>
          )}
          <span className="absolute right-0 bottom-0 flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white">
            <Camera size={15} />
          </span>
        </button>
        <p className="mt-4 font-display text-xl font-bold text-ink">{user?.name}</p>
        <button type="button" onClick={openPicker} className="mt-1 text-sm font-semibold text-primary">
          Change profile picture
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            void handlePickAvatar(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      <div className="flex items-center gap-3.5 px-1 py-3.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
          <Mail size={18} />
        </span>
        <span className="min-w-0">
          <span className="block text-[13px] text-muted">Email</span>
          <span className="mt-0.5 block text-[15px] font-medium break-all text-ink">{user?.email}</span>
        </span>
      </div>

      {user?.hasPassword ? (
        <button
          type="button"
          onClick={() => navigate("/change-password")}
          className="flex w-full items-center gap-3.5 rounded-2xl px-1 py-3 text-left transition hover:bg-secondary/80"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
            <Lock size={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-medium text-ink">Change password</span>
            <span className="mt-0.5 block text-[13px] text-muted">Update the password for this account</span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-muted" />
        </button>
      ) : (
        <p className="px-1 py-3.5 text-sm leading-6 text-muted">
          Signed in with Google, so this account has no password on mini.wraps.
        </p>
      )}
    </div>
  );
}
