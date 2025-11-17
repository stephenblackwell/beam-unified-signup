import React, { useMemo, useReducer, useRef, useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Mail,
  Lock,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck,
  Loader2,
  CreditCard,
  ChevronRight,
  Users,
  User2,
  Search,
  X,
  Copy,
  AlertTriangle,
} from "lucide-react";

/**
 * THE BEAM — Unified Sign Up Prototype (Artist + Fan)
 * Visual Fidelity Pass: Inter, keyboard parity, 6-box codes, focus mgmt, aria-live, reduced motion.
 * Pure client-side; no network. Matches Beam dark style.
 *
 * Flow map
 * ┌ Choice ──▶ Artist.Email ▶ Artist.Password ▶ Artist.2FA ▶ Artist.Profile ▶ Artist.Trade ▶ PayPal(visual) ▶ Success ▶ Dashboard
 * │
 * └────────▶ Fan.Intro ▶ Fan.Verify ▶ Fan.FindArtist ▶ Stripe(visual) ▶ Fan.Share ▶ Dashboard
 */

// ---------------- fonts (Inter) ----------------
function useInterFont() {
  useEffect(() => {
    if (!document.querySelector("link[data-inter]")) {
      const a = document.createElement("link");
      a.rel = "preconnect";
      a.href = "https://fonts.googleapis.com";
      a.setAttribute("data-inter", "");
      const b = document.createElement("link");
      b.rel = "preconnect";
      b.href = "https://fonts.gstatic.com";
      b.crossOrigin = "anonymous";
      b.setAttribute("data-inter", "");
      const c = document.createElement("link");
      c.rel = "stylesheet";
      c.href =
        "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap";
      c.setAttribute("data-inter", "");
      document.head.append(a, b, c);
    }
    document.documentElement.style.setProperty(
      "--beam-font",
      "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial"
    );
  }, []);
}

// ---------------- state machine ----------------
const screens = {
  CHOICE: "CHOICE",
  // Artist
  A_EMAIL: "A_EMAIL",
  A_PASSWORD: "A_PASSWORD",
  A_TWOFA: "A_TWOFA",
  A_PROFILE: "A_PROFILE",
  A_TRADE: "A_TRADE",
  A_PAYPAL: "A_PAYPAL",
  A_SUCCESS: "A_SUCCESS",
  // Fan
  F_INTRO: "F_INTRO",
  F_VERIFY: "F_VERIFY",
  F_ARTIST: "F_ARTIST",
  F_STRIPE: "F_STRIPE",
  F_SHARE: "F_SHARE",
  // Shared end
  DASH: "DASH",
};

const cn = (...xs) => xs.filter(Boolean).join(" ");
const fx = (reduced) => ({
  initial: { opacity: 0, y: reduced ? 0 : 16 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: reduced ? 0 : 0.22 },
  },
  exit: {
    opacity: 0,
    y: reduced ? 0 : -12,
    transition: { duration: reduced ? 0 : 0.18 },
  },
});

function useWizard() {
  const [s, set] = useReducer(
    (p, a) => ({ ...p, ...a }),
    {
      screen: screens.CHOICE,
      role: "",
      email: "",
      password: "",
      codeArr: ["", "", "", "", "", ""],
      // artist profile
      first: "",
      last: "",
      artistName: "",
      // fan
      phone: "",
      fanCodeArr: ["", "", "", "", "", ""],
      loading: false,
      error: "",
      status: "",
      caps: false,
    }
  );
  const go = (screen) => set({ screen, error: "", status: "" });
  const passScore = (v) => {
    let k = 0;
    if (v.length >= 8) k++;
    if (/[A-Z]/.test(v)) k++;
    if (/[0-9]/.test(v)) k++;
    if (/[^A-Za-z0-9]/.test(v)) k++;
    return k;
  };
  const validateEmail = (v) => /.+@.+\..+/.test(v);
  return { s, set, go, passScore, validateEmail };
}

// ---------------- UI primitives ----------------
const Header = () => (
  <div className="w-full flex items-center justify-between px-6 py-4 border-b border-zinc-900/80">
    <div className="text-white font-semibold tracking-wide">THEBEAM</div>
    <div className="hidden md:flex items-center gap-6 text-sm text-zinc-400">
      <span>Charts</span>
      <span>About</span>
      <span>Contact</span>
      <span className="text-zinc-600">|</span>
      <span>For Businesses</span>
    </div>
    <div className="flex items-center gap-3 text-sm">
      <button className="text-white/80">Log in</button>
      <button className="bg-white text-black rounded-full px-3 py-1.5">
        Sign Up
      </button>
    </div>
  </div>
);

const Button = ({ children, onClick, variant = "light", disabled, loading }) => (
  <button
    onClick={onClick}
    disabled={disabled || loading}
    className={cn(
      "inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-2 text-sm font-medium min-h-[40px] transition-colors",
      variant === "light" &&
        "bg-white text-black hover:opacity-90 disabled:opacity-50",
      variant === "ghost" &&
        "border border-zinc-800 bg-transparent text-white hover:bg-zinc-900",
      variant === "dark" && "bg-zinc-900 text-white hover:bg-zinc-800"
    )}
  >
    {children}
    {loading && <Loader2 className="h-4 w-4 animate-spin" />}
  </button>
);

const Field = ({ label, hint, error, children, id }) => (
  <div className="space-y-1">
    <label htmlFor={id} className="text-sm font-medium text-white/90">
      {label}
    </label>
    {children}
    <div
      className="text-xs min-h-[16px] flex items-center gap-1"
      aria-live="polite"
    >
      {error ? (
        <>
          <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
          <span className="text-amber-300">{error}</span>
        </>
      ) : (
        <span className="text-zinc-500">{hint}</span>
      )}
    </div>
  </div>
);

const StrengthBar = ({ score }) => {
  const pct = (score / 4) * 100;
  const labels = ["Very weak", "Weak", "Okay", "Good", "Strong"];
  return (
    <div className="space-y-1">
      <div className="h-1.5 w-full rounded-full bg-zinc-800">
        <div
          className="h-1.5 rounded-full bg-white"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="text-[11px] text-zinc-500">
        Strength: {labels[score] || labels[0]}
      </div>
    </div>
  );
};

const Progress = ({ path, step }) => {
  const steps =
    path === "artist"
      ? ["Email", "Password", "2FA", "Profile", "Trade", "PayPal", "Done"]
      : ["Info", "Verify", "Find", "Stripe", "Share", "Done"];
  return (
    <div className="flex items-center gap-2 text-xs text-zinc-500 mb-4" aria-hidden>
      {steps.map((_, i) => (
        <div
          key={i}
          className={cn(
            "h-1.5 w-10 rounded-full",
            i <= step ? "bg-white" : "bg-zinc-800"
          )}
        />
      ))}
    </div>
  );
};

// 6-box code input
function CodeBoxes({ values, onChange, autoFocus = true }) {
  const box0Ref = useRef(null);
  const box1Ref = useRef(null);
  const box2Ref = useRef(null);
  const box3Ref = useRef(null);
  const box4Ref = useRef(null);
  const box5Ref = useRef(null);

  const refs = [box0Ref, box1Ref, box2Ref, box3Ref, box4Ref, box5Ref];

  useEffect(() => {
    if (autoFocus && refs[0].current) {
      refs[0].current.focus();
    }
  }, [autoFocus]);

  const setVal = (i, val) => {
    const v = val.replace(/\D/g, "").slice(-1);
    const next = [...values];
    next[i] = v;
    onChange(next);
    if (v && i < refs.length - 1) {
      refs[i + 1].current?.focus();
    }
  };

  const onKey = (i, e) => {
    if (e.key === "Backspace" && !values[i] && i > 0) {
      refs[i - 1].current?.focus();
    }
  };

  return (
    <div className="flex items-center justify-center gap-2">
      {values.map((v, i) => (
        <input
          key={i}
          ref={refs[i]}
          value={v}
          onChange={(e) => setVal(i, e.target.value)}
          onKeyDown={(e) => onKey(i, e)}
          inputMode="numeric"
          maxLength={1}
          className="w-12 h-12 rounded-2xl text-center text-lg bg-zinc-950 border border-zinc-800 text-white focus:outline-none focus:ring-2 focus:ring-white"
        />
      ))}
    </div>
  );
}

// ---------------- Choice ----------------
function Choice({ go, set, reduced }) {
  // keyboard Enter to advance focus on first card
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Enter") {
        set({ role: "artist" });
        go(screens.A_EMAIL);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, set]);

  return (
    <div className="space-y-8">
      <Header />
      <div className="text-center mt-8">
        <h1 className="text-3xl font-semibold">Let’s get started</h1>
        <p className="text-zinc-400 mt-2">Select your role for The Beam</p>
      </div>
      <div className="max-w-xl mx-auto w-full space-y-4">
        <button
          onClick={() => {
            set({ role: "artist" });
            go(screens.A_EMAIL);
          }}
          className="w-full text-left rounded-2xl bg-zinc-900/80 border border-zinc-800 px-4 py-4 hover:bg-zinc-900 transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-300">
              <User2 className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <div className="text-white font-semibold">I’m an artist</div>
              <div className="text-zinc-400 text-sm">
                Compete, earn, and grow your career.
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-zinc-500" />
          </div>
        </button>
        <button
          onClick={() => {
            set({ role: "fan" });
            go(screens.F_INTRO);
          }}
          className="w-full text-left rounded-2xl bg-zinc-900/80 border border-zinc-800 px-4 py-4 hover:bg-zinc-900 transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-300">
              <Users className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <div className="text-white font-semibold">I’m a FAN</div>
              <div className="text-zinc-400 text-sm">
                Support and watch your favorite artist make it in the music
                industry.
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-zinc-500" />
          </div>
        </button>
      </div>
      <div className="text-center text-[11px] text-zinc-500">
        Press Enter to pick Artist.
      </div>
    </div>
  );
}

// ---------------- Artist screens ----------------
function ArtistEmail({ s, set, go }) {
  const headingRef = useRef(null);
  const ref = useRef(null);

  useEffect(() => {
    headingRef.current?.focus();
    ref.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Enter") submit();
      if (e.key === "Escape") go(screens.CHOICE);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const valid = /.+@.+\..+/.test(s.email);

  const submit = () => {
    if (!valid) return set({ error: "Please enter a valid email." });
    set({ error: "", status: "Checking…" });
    setTimeout(() => {
      set({ status: "" });
      go(screens.A_PASSWORD);
    }, 400);
  };

  return (
    <div className="space-y-6">
      <Header />
      <Progress path="artist" step={0} />
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="text-xl font-semibold outline-none"
      >
        Enter your email
      </h2>
      <Field
        label="Email"
        id="a_email"
        hint="We’ll send a code if needed."
        error={!valid && s.email ? "Enter a valid email." : s.error}
      >
        <div className="relative">
          <Mail className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            ref={ref}
            id="a_email"
            type="email"
            value={s.email}
            onChange={(e) =>
              set({ email: e.target.value.trim(), error: "" })
            }
            placeholder="you@thebeam.com"
            className="w-full rounded-2xl border border-zinc-800 bg-zinc-900 text-white placeholder-zinc-600 pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-white"
          />
        </div>
      </Field>
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => go(screens.CHOICE)}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Button onClick={submit} disabled={!valid}>
          Continue <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
      <div className="sr-only" role="status" aria-live="polite">
        {s.status || s.error}
      </div>
    </div>
  );
}

function ArtistPassword({ s, set, go, passScore }) {
  const headingRef = useRef(null);
  const ref = useRef(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    headingRef.current?.focus();
    ref.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Enter") submit();
      if (e.key === "Escape") go(screens.A_EMAIL);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const onKeyPress = (e) => {
    const c = e.getModifierState && e.getModifierState("CapsLock");
    set({ caps: c });
  };

  const score = passScore(s.password);

  const submit = () => {
    if (score < 2) return set({ error: "Password is too weak." });
    set({ error: "", status: "Signing in…" });
    setTimeout(() => {
      set({ status: "" });
      go(screens.A_TWOFA);
    }, 500);
  };

  const rules = [
    { ok: s.password.length >= 8, label: "8+ characters" },
    { ok: /[A-Z]/.test(s.password), label: "uppercase letter" },
    { ok: /[0-9]/.test(s.password), label: "a number" },
    { ok: /[^A-Za-z0-9]/.test(s.password), label: "a symbol" },
  ];

  return (
    <div className="space-y-6">
      <Header />
      <Progress path="artist" step={1} />
      <div className="space-y-1">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-xl font-semibold outline-none"
        >
          Create your password
        </h2>
        <p className="text-sm text-zinc-400">
          for {s.email || "your account"}{" "}
          {s.caps && (
            <span className="text-amber-300 ml-2">Caps Lock is ON</span>
          )}
        </p>
      </div>
      <Field
        label="Password"
        id="a_pwd"
        hint={
          <span>
            <a
              className="underline"
              onClick={() => alert("Password tips stub")}
            >
              Password tips
            </a>
          </span>
        }
        error={s.error}
      >
        <div className="relative">
          <Lock className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            id="a_pwd"
            ref={ref}
            type={show ? "text" : "password"}
            value={s.password}
            onChange={(e) => set({ password: e.target.value, error: "" })}
            onKeyUp={onKeyPress}
            placeholder="••••••••"
            className="w-full rounded-2xl border border-zinc-800 bg-zinc-900 text-white pl-9 pr-10 py-2 focus:outline-none focus:ring-2 focus:ring-white"
          />
          <button
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-zinc-900"
            onClick={() => setShow(!show)}
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </Field>
      <StrengthBar score={score} />
      <ul className="grid grid-cols-2 gap-2 text-[11px] text-zinc-500">
        {rules.map((r) => (
          <li
            key={r.label}
            className={cn(
              "rounded-xl border px-2 py-1",
              r.ok ? "border-zinc-700 text-zinc-300" : "border-zinc-900"
            )}
          >
            {r.ok ? "✓" : "•"} {r.label}
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => go(screens.A_EMAIL)}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Button onClick={submit}>
          Continue <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
      <div className="sr-only" role="status" aria-live="polite">
        {s.status || s.error}
      </div>
    </div>
  );
}

function Artist2FA({ s, set, go }) {
  const headingRef = useRef(null);
  const [tick, setTick] = useState(30);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    const t = setInterval(() => setTick((x) => (x > 0 ? x - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Enter") verify();
      if (e.key === "Escape") go(screens.A_PASSWORD);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const verify = () => {
    const code = s.codeArr.join("");
    if (code.length !== 6)
      return set({ error: "Enter the 6-digit code." });
    set({ error: "", status: "Verifying…" });
    setTimeout(() => {
      set({ status: "" });
      go(screens.A_PROFILE);
    }, 500);
  };

  return (
    <div className="space-y-6">
      <Header />
      <Progress path="artist" step={2} />
      <div className="space-y-1">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-xl font-semibold outline-none"
        >
          Two-factor authentication
        </h2>
        <p className="text-sm text-zinc-400">
          Enter the 6-digit code we sent to {s.email || "your email"}.
        </p>
      </div>
      <Field
        label="Authentication code"
        id="a_code"
        hint={
          tick ? (
            `Resend in ${tick}s`
          ) : (
            <button
              className="underline"
              onClick={() => {
                set({ codeArr: ["", "", "", "", "", ""] });
                setTick(30);
              }}
            >
              Send again
            </button>
          )
        }
        error={s.error}
      >
        <CodeBoxes
          values={s.codeArr}
          onChange={(next) => set({ codeArr: next, error: "" })}
        />
      </Field>
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => go(screens.A_PASSWORD)}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Button onClick={verify}>
          Verify <ShieldCheck className="h-4 w-4" />
        </Button>
      </div>
      <div className="sr-only" role="status" aria-live="polite">
        {s.status || s.error}
      </div>
    </div>
  );
}

function ArtistProfile({ s, set, go }) {
  const ok = s.first && s.last && s.artistName;
  const headingRef = useRef(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Enter" && ok) go(screens.A_TRADE);
      if (e.key === "Escape") go(screens.A_TWOFA);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="space-y-6">
      <Header />
      <Progress path="artist" step={3} />
      <div className="text-center">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-semibold outline-none"
        >
          Let’s get you started.
        </h2>
        <p className="text-zinc-400 mt-2">
          This is not the name displayed on your artist page.
        </p>
      </div>
      <div className="max-w-2xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Field label="First name*" id="a_first">
            <input
              id="a_first"
              className="w-full rounded-2xl border border-zinc-800 bg-zinc-950 text-white px-3 py-2"
              placeholder="eg. John"
              value={s.first}
              onChange={(e) => set({ first: e.target.value })}
            />
          </Field>
        </div>
        <div>
          <Field label="Last name*" id="a_last">
            <input
              id="a_last"
              className="w-full rounded-2xl border border-zinc-800 bg-zinc-950 text-white px-3 py-2"
              placeholder="eg. Smith"
              value={s.last}
              onChange={(e) => set({ last: e.target.value })}
            />
          </Field>
        </div>
        <div className="md:col-span-2">
          <Field label="Artist Name*" id="a_artist">
            <input
              id="a_artist"
              className="w-full rounded-2xl border border-zinc-800 bg-zinc-950 text-white px-3 py-2"
              placeholder="The Weekend"
              value={s.artistName}
              onChange={(e) => set({ artistName: e.target.value })}
            />
          </Field>
        </div>
      </div>
      <div className="max-w-2xl mx-auto flex items-center justify-between">
        <Button variant="ghost" onClick={() => go(screens.A_TWOFA)}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Button onClick={() => go(screens.A_TRADE)} disabled={!ok}>
          Continue <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

const TRADES = ["Producer", "Singer", "DJ", "Rapper", "Songwriter", "Engineer"];

function ArtistTrade({ go }) {
  const headingRef = useRef(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") go(screens.A_PROFILE);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="space-y-6">
      <Header />
      <Progress path="artist" step={4} />
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="text-2xl font-semibold outline-none text-center"
      >
        Which best describes you?{" "}
        <span className="text-zinc-500 text-base">(select 1)</span>
      </h2>
      <div className="max-w-xl mx-auto space-y-3">
        {TRADES.map((t) => (
          <button
            key={t}
            onClick={() => go(screens.A_PAYPAL)}
            className="w-full rounded-2xl bg-zinc-900/80 border border-zinc-800 px-4 py-3 text-left hover:bg-zinc-900"
          >
            {t}
          </button>
        ))}
      </div>
      <div className="text-center text-zinc-500">Skip</div>
    </div>
  );
}

function ArtistPayPal({ go }) {
  const headingRef = useRef(null);
  const [phase, setPhase] = useState("loading");

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("checkout"), 800);
    const t2 = setTimeout(() => setPhase("redirect"), 2200);
    const t3 = setTimeout(() => go(screens.A_SUCCESS), 3200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [go]);

  return (
    <div className="space-y-6">
      <Header />
      <Progress path="artist" step={5} />
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="text-xl font-semibold outline-none"
      >
        Connecting to PayPal…
      </h2>
      <div className="max-w-xl mx-auto w-full">
        {phase === "loading" && (
          <div className="flex items-center gap-3 text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin" /> Connecting…
          </div>
        )}
        {phase === "checkout" && (
          <div className="rounded-2xl border border-zinc-800 bg-black/40 p-4">
            <div className="flex items-center gap-2 mb-3 text-white">
              <CreditCard className="h-4 w-4" />{" "}
              <span className="font-medium">PayPal Checkout</span>
            </div>
            <div className="text-sm text-zinc-400 mb-3">Entry fee</div>
            <div className="text-2xl font-semibold mb-4">$5.50</div>
            <Button variant="dark">Pay now</Button>
          </div>
        )}
        {phase === "redirect" && (
          <div className="flex items-center gap-3 text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin" /> Redirecting back to
            The Beam…
          </div>
        )}
        <div className="text-[11px] text-zinc-500 mt-3">
          Visual demo. No real payment.
        </div>
      </div>
    </div>
  );
}

function ArtistSuccess({ go }) {
  useEffect(() => {
    const t = setTimeout(() => go(screens.DASH), 1000);
    return () => clearTimeout(t);
  }, [go]);

  return (
    <div className="space-y-8 text-center">
      <CheckCircle2 className="mx-auto h-12 w-12" />
      <div className="text-xl font-semibold">PayPal Connected</div>
      <div className="text-zinc-400 text-sm">
        You’re ready to receive payouts.
      </div>
    </div>
  );
}

// ---------------- Fan screens ----------------
function FanIntro({ s, set, go }) {
  const headingRef = useRef(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const ok =
    s.first &&
    s.last &&
    /.+@.+\..+/.test(s.email) &&
    /\d{10,}/.test((s.phone || "").replace(/\D/g, ""));

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Enter" && ok) go(screens.F_VERIFY);
      if (e.key === "Escape") go(screens.CHOICE);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="space-y-6">
      <Header />
      <Progress path="fan" step={0} />
      <div className="text-center">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-semibold outline-none"
        >
          Fan Sign Up
        </h2>
        <p className="text-zinc-400 mt-2">
          Create an account to start fanning, supporting, and influence your
          favorite artists career.
        </p>
      </div>
      <div className="max-w-2xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Field label="First name*" id="f_first">
            <input
              id="f_first"
              className="w-full rounded-2xl border border-zinc-800 bg-zinc-950 text-white px-3 py-2"
              placeholder="eg. John"
              value={s.first}
              onChange={(e) => set({ first: e.target.value })}
            />
          </Field>
        </div>
        <div>
          <Field label="Last name*" id="f_last">
            <input
              id="f_last"
              className="w-full rounded-2xl border border-zinc-800 bg-zinc-950 text-white px-3 py-2"
              placeholder="eg. Smith"
              value={s.last}
              onChange={(e) => set({ last: e.target.value })}
            />
          </Field>
        </div>
        <div className="md:col-span-2">
          <Field label="Email*" id="f_email">
            <input
              id="f_email"
              type="email"
              className="w-full rounded-2xl border border-zinc-800 bg-zinc-950 text-white px-3 py-2"
              placeholder="eg. johnsmith@gmail.com"
              value={s.email}
              onChange={(e) => set({ email: e.target.value })}
            />
          </Field>
        </div>
        <div className="md:col-span-2">
          <Field
            label="Phone"
            id="f_phone"
            error={
              s.phone &&
              !/\d{10,}/.test(s.phone.replace(/\D/g, ""))
                ? "Invalid number"
                : ""
            }
          >
            <input
              id="f_phone"
              className="w-full rounded-2xl border border-zinc-800 bg-zinc-950 text-white px-3 py-2"
              placeholder="(XXX) XXX-XXXX"
              value={s.phone}
              onChange={(e) => set({ phone: e.target.value })}
            />
          </Field>
        </div>
      </div>
      <div className="max-w-2xl mx-auto flex items-center justify-between">
        <Button variant="ghost" onClick={() => go(screens.CHOICE)}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Button onClick={() => go(screens.F_VERIFY)} disabled={!ok}>
          Continue <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function FanVerify({ s, set, go }) {
  const headingRef = useRef(null);
  const [tick, setTick] = useState(30);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    const t = setInterval(() => setTick((x) => (x > 0 ? x - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Enter") cont();
      if (e.key === "Escape") go(screens.F_INTRO);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const cont = () => {
    const code = s.fanCodeArr.join("");
    if (code.length !== 6)
      return set({ error: "Enter the 6-digit code." });
    set({ error: "", status: "Verifying…" });
    setTimeout(() => {
      set({ status: "" });
      go(screens.F_ARTIST);
    }, 500);
  };

  return (
    <div className="space-y-6">
      <Header />
      <Progress path="fan" step={1} />
      <div className="space-y-1 text-center">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-semibold outline-none"
        >
          Verify your phone number
        </h2>
        <p className="text-zinc-400 mt-2">
          Sent to +1 {String((s.phone || "").replace(/\D/g, ""))}
        </p>
      </div>
      <Field
        label="Authentication code"
        id="f_code"
        hint={
          tick ? (
            `Resend in ${tick}s`
          ) : (
            <button
              className="underline"
              onClick={() => {
                set({ fanCodeArr: ["", "", "", "", "", ""] });
                setTick(30);
              }}
            >
              Send again
            </button>
          )
        }
        error={s.error}
      >
        <CodeBoxes
          values={s.fanCodeArr}
          onChange={(next) => set({ fanCodeArr: next, error: "" })}
        />
      </Field>
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => go(screens.F_INTRO)}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Button onClick={cont}>
          Continue <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
      <div className="sr-only" role="status" aria-live="polite">
        {s.status || s.error}
      </div>
    </div>
  );
}

const MOCK_ARTISTS = Array.from({ length: 5 }).map((_, i) => ({
  id: i,
  name: "Artist name",
  meta: "Trade • artist@email.com • ST, USA",
}));

function FanFindArtist({ go }) {
  const headingRef = useRef(null);
  const [q, setQ] = useState("");
  const list = MOCK_ARTISTS.filter((a) =>
    a.name.toLowerCase().includes(q.toLowerCase())
  );

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") go(screens.F_VERIFY);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="space-y-6">
      <Header />
      <Progress path="fan" step={2} />
      <div className="text-center">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-semibold outline-none"
        >
          Find your artist
        </h2>
        <p className="text-zinc-400 mt-2">
          Find your favorite artist in our database to start fanning for.
        </p>
      </div>
      <div className="max-w-3xl mx-auto w-full rounded-3xl border border-zinc-800 bg-black/60 p-6">
        <div className="relative mb-4">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            placeholder="Search artist"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full rounded-2xl border border-zinc-800 bg-zinc-900 text-white pl-9 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-white"
          />
          <button
            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400"
            onClick={() => {
              setQ("");
              go(screens.DASH);
            }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-3">
          <div className="text-sm text-zinc-400 mb-1">Top artists</div>
          {list.map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between rounded-2xl bg-zinc-900/70 border border-zinc-800 p-3"
            >
              <div>
                <div className="text-white font-medium">{a.name}</div>
                <div className="text-xs text-zinc-500">{a.meta}</div>
              </div>
              <Button onClick={() => go(screens.F_STRIPE)}>FAN</Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function FanStripe({ go }) {
  const headingRef = useRef(null);
  const [phase, setPhase] = useState("form");

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("processing"), 1200);
    const t2 = setTimeout(() => go(screens.F_SHARE), 2400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [go]);

  return (
    <div className="space-y-6">
      <Header />
      <Progress path="fan" step={3} />
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="text-xl font-semibold outline-none"
      >
        Stripe Checkout
      </h2>
      <div className="max-w-3xl mx-auto w-full grid md:grid-cols-2 gap-6 items-start">
        <div className="border border-zinc-800 rounded-2xl p-6 bg-black/60">
          <div className="text-2xl font-semibold mb-2">
            The Beam Superfan – Annual
          </div>
          <div className="text-4xl font-bold mb-4">$5.49</div>
          <p className="text-sm text-zinc-400">
            Support your favorite artists, unlock insights, and upvote the best.
            $4 goes straight to the artist.
          </p>
        </div>
        <div className="border border-zinc-800 rounded-2xl p-6 bg-black/60 min-h-[280px]">
          {phase === "form" ? (
            <div className="space-y-3 text-sm">
              <div className="text-zinc-400">
                [Stripe Checkout UI — visual only]
              </div>
              <input
                className="w-full rounded-2xl border border-zinc-800 bg-zinc-900 text-white px-3 py-2"
                placeholder="email@example.com"
              />
              <input
                className="w-full rounded-2xl border border-zinc-800 bg-zinc-900 text-white px-3 py-2"
                placeholder="Card 4242 4242 4242 4242"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  className="rounded-2xl border border-zinc-800 bg-zinc-900 text-white px-3 py-2"
                  placeholder="MM / YY"
                />
                <input
                  className="rounded-2xl border border-zinc-800 bg-zinc-900 text-white px-3 py-2"
                  placeholder="CVC"
                />
              </div>
              <Button>Pay</Button>
            </div>
          ) : (
            <div className="flex items-center gap-3 text-zinc-400">
              <Loader2 className="h-4 w-4 animate-spin" /> Processing payment…
            </div>
          )}
        </div>
      </div>
      <div className="text-center text-xs text-zinc-500">
        Visual handoff only — no real payment.
      </div>
    </div>
  );
}

function FanShare({ go }) {
  const [copied, setCopied] = useState(false);
  const link = "https://thebeam/artistname";
  const headingRef = useRef(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="space-y-6">
      <Header />
      <Progress path="fan" step={4} />
      <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-3xl border border-zinc-800 bg-black p-6 text-center">
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="text-2xl font-semibold outline-none mb-1"
          >
            You’re Beaming!
          </h2>
          <p className="text-zinc-400 text-sm mb-4">
            Welcome to The Beam where New Music Never Stops.
          </p>
          <div className="text-left text-sm text-zinc-300 mb-2">
            Share your artist link
          </div>
          <div className="flex items-center gap-2 mb-4">
            <input
              readOnly
              value={link}
              className="w-full rounded-2xl border border-zinc-800 bg-zinc-900 text-white px-3 py-2"
            />
            <button
              onClick={() => {
                navigator.clipboard?.writeText(link);
                setCopied(true);
                setTimeout(() => setCopied(false), 1200);
              }}
              className="p-2 rounded-xl bg-zinc-900 border border-zinc-800"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>
          {copied && (
            <div className="text-xs text-emerald-400 mb-2">Copied!</div>
          )}
          <div className="flex justify-center gap-3">
            <Button variant="ghost" onClick={() => go(screens.DASH)}>
              Close
            </Button>
            <Button onClick={() => go(screens.DASH)}>
              Continue to Dashboard
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------- Dashboard ----------------
function Dashboard() {
  return (
    <div className="space-y-8">
      <Header />
      <div className="max-w-5xl mx-auto w-full rounded-3xl border border-zinc-800 p-10 text-center bg-gradient-to-b from-zinc-900 to-black">
        <div className="text-5xl font-extrabold">$10,000</div>
        <p className="text-zinc-400 mt-2">Compete in The Beam 50 to win</p>
        <div className="mt-6">
          <Button>Submit Track</Button>
        </div>
      </div>
    </div>
  );
}

// ---------------- root ----------------
export default function BeamUnifiedSignup() {
  useInterFont();
  const { s, set, go, passScore } = useWizard();
  const reduced = useReducedMotion();
  const anim = fx(reduced);

  const stepIndex = useMemo(() => {
    const map = {
      [screens.CHOICE]: 0,
      [screens.A_EMAIL]: 0,
      [screens.A_PASSWORD]: 1,
      [screens.A_TWOFA]: 2,
      [screens.A_PROFILE]: 3,
      [screens.A_TRADE]: 4,
      [screens.A_PAYPAL]: 5,
      [screens.A_SUCCESS]: 6,
      [screens.F_INTRO]: 0,
      [screens.F_VERIFY]: 1,
      [screens.F_ARTIST]: 2,
      [screens.F_STRIPE]: 3,
      [screens.F_SHARE]: 4,
      [screens.DASH]: 7,
    };
    return map[s.screen] || 0;
  }, [s.screen]);

  return (
    <div
      className="min-h-screen bg-black text-white flex items-start justify-center p-6"
      style={{ fontFamily: "var(--beam-font)" }}
    >
      <div className="w-full max-w-[1100px] rounded-3xl border border-zinc-900 overflow-hidden bg-black/70 backdrop-blur">
        <div className="p-6 text-[11px] text-zinc-500">
          Visual prototype (no network) • Step {stepIndex + 1}
        </div>
        <div className="p-6">
          <AnimatePresence mode="wait">
            {s.screen === screens.CHOICE && (
              <motion.div key="choice" {...anim}>
                <Choice go={go} set={set} reduced={reduced} />
              </motion.div>
            )}
            {s.screen === screens.A_EMAIL && (
              <motion.div key="a_email" {...anim}>
                <ArtistEmail s={s} set={set} go={go} />
              </motion.div>
            )}
            {s.screen === screens.A_PASSWORD && (
              <motion.div key="a_pwd" {...anim}>
                <ArtistPassword
                  s={s}
                  set={set}
                  go={go}
                  passScore={passScore}
                />
              </motion.div>
            )}
            {s.screen === screens.A_TWOFA && (
              <motion.div key="a_2fa" {...anim}>
                <Artist2FA s={s} set={set} go={go} />
              </motion.div>
            )}
            {s.screen === screens.A_PROFILE && (
              <motion.div key="a_profile" {...anim}>
                <ArtistProfile s={s} set={set} go={go} />
              </motion.div>
            )}
            {s.screen === screens.A_TRADE && (
              <motion.div key="a_trade" {...anim}>
                <ArtistTrade go={go} />
              </motion.div>
            )}
            {s.screen === screens.A_PAYPAL && (
              <motion.div key="a_pp" {...anim}>
                <ArtistPayPal go={go} />
              </motion.div>
            )}
            {s.screen === screens.A_SUCCESS && (
              <motion.div key="a_ok" {...anim}>
                <ArtistSuccess go={go} />
              </motion.div>
            )}
            {s.screen === screens.F_INTRO && (
              <motion.div key="f_intro" {...anim}>
                <FanIntro s={s} set={set} go={go} />
              </motion.div>
            )}
            {s.screen === screens.F_VERIFY && (
              <motion.div key="f_verify" {...anim}>
                <FanVerify s={s} set={set} go={go} />
              </motion.div>
            )}
            {s.screen === screens.F_ARTIST && (
              <motion.div key="f_artist" {...anim}>
                <FanFindArtist go={go} />
              </motion.div>
            )}
            {s.screen === screens.F_STRIPE && (
              <motion.div key="f_stripe" {...anim}>
                <FanStripe go={go} />
              </motion.div>
            )}
            {s.screen === screens.F_SHARE && (
              <motion.div key="f_share" {...anim}>
                <FanShare go={go} />
              </motion.div>
            )}
            {s.screen === screens.DASH && (
              <motion.div key="dash" {...anim}>
                <Dashboard />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

