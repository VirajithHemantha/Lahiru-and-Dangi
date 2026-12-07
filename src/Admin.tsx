import { useEffect, useState } from "react";
import { Check, Copy, Link2, MessageCircle } from "lucide-react";
import {
  PREFIXES,
  WEDDING,
  buildDisplayName,
  buildGreeting,
  buildInviteLink,
  buildInviteMessage,
  cleanName,
} from "./wedding";

export default function Admin() {
  const [prefix, setPrefix] = useState<string>("Mr.");
  const [guestName, setGuestName] = useState("");
  const [generated, setGenerated] = useState<{ link: string; message: string; displayName: string } | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const displayName = buildDisplayName(prefix, guestName);

  // A generated link that no longer matches the form would be misleading: drop it when inputs change.
  useEffect(() => {
    setGenerated((current) =>
      current && current.displayName !== displayName ? null : current
    );
  }, [displayName]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2000);
    return () => clearTimeout(t);
  }, [toast]);

  const handleGenerate = () => {
    if (!cleanName(guestName)) {
      setError("Please enter a guest name.");
      return;
    }
    setError("");
    const link = buildInviteLink(window.location.origin, prefix, guestName);
    setGenerated({ link, displayName, message: buildInviteMessage(displayName, link) });
  };

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for browsers/contexts without the async clipboard API.
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setToast(label);
  };

  return (
    <div className="min-h-[100dvh] bg-theme-50 flex flex-col p-4 md:p-8 font-montserrat w-full">
      <div className="bg-white p-6 md:p-8 rounded-2xl shadow-xl border border-theme-200 w-full max-w-2xl m-auto">
        <p className="text-center text-[10px] uppercase tracking-[0.4em] text-gold-500 font-bold mb-2">
          {WEDDING.groomName} & {WEDDING.brideName}
        </p>
        <h1 className="text-2xl md:text-3xl font-cinzel text-theme-900 mb-8 text-center font-bold">
          Invitation Link Generator
        </h1>

        <form
          className="space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            handleGenerate();
          }}
        >
          <div className="flex flex-col gap-2">
            <label htmlFor="prefix" className="text-xs font-bold text-stone-600 uppercase tracking-widest">
              Select Prefix
            </label>
            <select
              id="prefix"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              className="w-full p-3 border border-theme-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-500 bg-white"
            >
              {PREFIXES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="guestName" className="text-xs font-bold text-stone-600 uppercase tracking-widest">
              Guest Name
            </label>
            <input
              id="guestName"
              type="text"
              value={guestName}
              onChange={(e) => {
                setGuestName(e.target.value);
                if (error) setError("");
              }}
              placeholder="e.g. Sanjaya"
              autoComplete="off"
              className="w-full p-3 border border-theme-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-theme-500"
            />
            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>

          {/* Live greeting preview */}
          <div className="rounded-lg border border-dashed border-theme-300 bg-theme-50/60 p-4">
            <p className="text-[10px] font-bold text-stone-500 uppercase tracking-widest mb-1">Greeting Preview</p>
            <p className="text-lg text-theme-900 font-semibold">
              {displayName ? buildGreeting(displayName) : <span className="text-stone-400 font-normal">Enter a guest name…</span>}
            </p>
          </div>

          <button
            type="submit"
            className="w-full bg-theme-800 text-white p-4 rounded-full font-bold uppercase tracking-widest hover:bg-theme-900 transition-colors shadow-md inline-flex items-center justify-center gap-2"
          >
            <Link2 className="w-4 h-4" />
            Generate Link
          </button>
        </form>

        <div className="mt-8 pt-8 border-t border-theme-200 space-y-6">
          <div className="flex flex-col gap-2">
            <p className="text-xs font-bold text-stone-600 uppercase tracking-widest">Generated Link</p>
            <div className="p-3 bg-stone-100 rounded-lg break-all text-sm font-mono text-stone-700 min-h-[2.75rem]">
              {generated ? (
                <a href={generated.link} target="_blank" rel="noopener noreferrer" className="text-theme-700 underline">
                  {generated.link}
                </a>
              ) : (
                <span className="text-stone-400">Click “Generate Link” to create the guest’s link.</span>
              )}
            </div>
          </div>

          {generated && (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-bold text-stone-600 uppercase tracking-widest">Message Preview</p>
              <div className="p-4 bg-stone-100 rounded-lg text-sm text-stone-700 whitespace-pre-wrap border border-stone-200 max-h-80 overflow-y-auto">
                {generated.message}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={!generated}
              onClick={() => generated && copy(generated.link, "Link copied!")}
              className="bg-stone-200 text-stone-800 p-3 rounded-full font-bold text-xs uppercase tracking-wider hover:bg-stone-300 transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Copy className="w-4 h-4" />
              Copy Link Only
            </button>
            <button
              type="button"
              disabled={!generated}
              onClick={() => generated && copy(generated.message, "Message copied!")}
              className="bg-theme-600 text-white p-3 rounded-full font-bold text-xs uppercase tracking-wider hover:bg-theme-700 transition-colors inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <MessageCircle className="w-4 h-4" />
              Copy Full Message
            </button>
          </div>
        </div>
      </div>

      {/* Toast */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ${
          toast ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
        }`}
      >
        <div className="flex items-center gap-2 bg-theme-900 text-white text-sm font-semibold px-5 py-3 rounded-full shadow-lg">
          <Check className="w-4 h-4 text-gold-300" />
          {toast}
        </div>
      </div>
    </div>
  );
}
