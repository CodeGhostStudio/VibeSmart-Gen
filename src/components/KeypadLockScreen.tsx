import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Delete, Eye, EyeOff, Loader2, LockKeyhole } from "lucide-react";

interface KeypadLockScreenProps {
  onUnlocked: (token: string) => void;
}

const KEYPAD_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;
const DISPLAY_SLOTS = 8;

export function KeypadLockScreen({ onUnlocked }: KeypadLockScreenProps) {
  const [passcode, setPasscode] = useState("");
  const [showDigits, setShowDigits] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submitPasscode = useCallback(
    async (codeToVerify: string) => {
      const trimmed = codeToVerify.trim();
      if (!trimmed || isSubmitting) return;

      setIsSubmitting(true);
      setErrorMessage(null);

      try {
        const response = await fetch("/api/auth/unlock", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ passcode: trimmed }),
        });

        const payload = (await response.json()) as { token?: string; error?: string };

        if (!response.ok || !payload.token) {
          setPasscode("");
          throw new Error(payload.error || "Incorrect passcode. Please try again.");
        }

        onUnlocked(payload.token);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "Unable to verify passcode right now."
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [isSubmitting, onUnlocked]
  );

  const appendDigit = useCallback(
    (digit: string) => {
      if (isSubmitting) return;
      setErrorMessage(null);
      setPasscode((prev) => {
        if (prev.length >= 12) return prev;
        const next = prev + digit;
        if (next.length === DISPLAY_SLOTS) {
          window.setTimeout(() => {
            submitPasscode(next);
          }, 80);
        }
        return next;
      });
    },
    [isSubmitting, submitPasscode]
  );

  const handleBackspace = useCallback(() => {
    if (isSubmitting) return;
    setErrorMessage(null);
    setPasscode((prev) => prev.slice(0, -1));
  }, [isSubmitting]);

  const handleClear = useCallback(() => {
    if (isSubmitting) return;
    setErrorMessage(null);
    setPasscode("");
  }, [isSubmitting]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        appendDigit(event.key);
      } else if (event.key === "Backspace") {
        event.preventDefault();
        handleBackspace();
      } else if (event.key === "Escape") {
        event.preventDefault();
        handleClear();
      } else if (event.key === "Enter" && passcode.length > 0) {
        event.preventDefault();
        submitPasscode(passcode);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [appendDigit, handleBackspace, handleClear, passcode, submitPasscode]);

  const slotCount = Math.max(DISPLAY_SLOTS, passcode.length);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-6 sm:p-7">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-slate-100 text-slate-800 mb-3">
            <LockKeyhole className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="font-display text-xl font-semibold text-slate-900 tracking-tight">
            VibeSmart Formatter
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Enter your access passcode on the keypad to unlock the workspace.
          </p>
        </div>

        {/* Passcode indicator row */}
        <div className="mb-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-medium text-slate-500">Access Passcode</span>
            <button
              type="button"
              onClick={() => setShowDigits((prev) => !prev)}
              aria-label={showDigits ? "Hide passcode digits" : "Show passcode digits"}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-1 rounded transition-colors cursor-pointer"
            >
              {showDigits ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Hide</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Show</span>
                </>
              )}
            </button>
          </div>

          <div
            className="grid gap-1.5"
            style={{ gridTemplateColumns: `repeat(${slotCount}, minmax(0, 1fr))` }}
            aria-label={`Entered ${passcode.length} digits`}
          >
            {Array.from({ length: slotCount }).map((_, idx) => {
              const char = passcode[idx];
              const isFilled = Boolean(char);
              return (
                <div
                  key={idx}
                  className={`h-11 rounded-lg border flex items-center justify-center font-mono text-base font-medium tabular-nums transition-colors ${
                    errorMessage
                      ? "border-red-300 bg-red-50/40 text-red-700"
                      : isFilled
                      ? "border-blue-600 bg-blue-50/40 text-slate-900"
                      : "border-slate-200 bg-slate-50 text-slate-400"
                  }`}
                >
                  {isFilled ? (showDigits ? char : "•") : ""}
                </div>
              );
            })}
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Tactile 3x4 Keypad */}
        <div className="grid grid-cols-3 gap-2.5 mb-4" role="group" aria-label="Passcode keypad">
          {KEYPAD_KEYS.map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={isSubmitting}
              onClick={() => appendDigit(digit)}
              className="min-h-[56px] sm:min-h-[60px] rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-slate-100 active:bg-slate-200 active:scale-[0.98] disabled:opacity-50 font-display text-xl font-semibold text-slate-900 tabular-nums transition-all cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            disabled={isSubmitting || passcode.length === 0}
            onClick={handleClear}
            className="min-h-[56px] sm:min-h-[60px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:bg-slate-100 active:scale-[0.98] disabled:opacity-40 text-xs font-medium text-slate-600 transition-all cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            Clear
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => appendDigit("0")}
            className="min-h-[56px] sm:min-h-[60px] rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-slate-100 active:bg-slate-200 active:scale-[0.98] disabled:opacity-50 font-display text-xl font-semibold text-slate-900 tabular-nums transition-all cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            0
          </button>

          <button
            type="button"
            disabled={isSubmitting || passcode.length === 0}
            onClick={handleBackspace}
            aria-label="Delete last digit"
            className="min-h-[56px] sm:min-h-[60px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:bg-slate-100 active:scale-[0.98] disabled:opacity-40 flex items-center justify-center text-slate-700 transition-all cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Delete className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          disabled={isSubmitting || passcode.length === 0}
          onClick={() => submitPasscode(passcode)}
          className="w-full min-h-[48px] px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              Verifying...
            </>
          ) : (
            <span>Unlock Workspace</span>
          )}
        </button>

        <p className="mt-3 text-center text-[11px] text-slate-400">
          Tap digits on mobile or type with your keyboard
        </p>
      </div>
    </div>
  );
}
