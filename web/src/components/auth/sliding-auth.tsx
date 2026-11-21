"use client";

import { useActionState, useState } from "react";
import { Activity, AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff, Loader, Music } from "reicon-react";
import { signinAction, signupAction, type ActionState } from "@/server/actions/auth";
import { ScrobblLogo } from "@/components/ui/scrobbl-logo";

type AuthMode = "signin" | "signup";

interface SlidingAuthProps {
  initialMode?: AuthMode;
}

const MINI_BARS = [28, 45, 38, 70, 55, 88, 62, 95];
const initialState: ActionState = {};

export function SlidingAuth({ initialMode = "signin" }: SlidingAuthProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [signinState, signinFormAction, signinPending] = useActionState(signinAction, initialState);
  const [signupState, signupFormAction, signupPending] = useActionState(signupAction, initialState);
  const [showSigninPw, setShowSigninPw] = useState(false);
  const [showSignupPw, setShowSignupPw] = useState(false);

  const isSignin = mode === "signin";

  const switchMode = (nextMode: AuthMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", nextMode === "signin" ? "/signin" : "/signup");
    }
  };

  const inputStyle =
    "w-full bg-white ring-1 ring-slate-200/90 text-slate-900 placeholder-slate-400 text-sm rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#2A7A5D] transition";

  return (
    <div className="relative h-screen w-full overflow-hidden bg-[#F7F8FA] flex">
      <section
        className={`w-full lg:w-1/2 h-full flex items-center justify-center p-6 sm:p-12 transition-all duration-500 ${
          isSignin
            ? "opacity-100 translate-x-0 pointer-events-auto"
            : "hidden lg:flex lg:opacity-0 lg:-translate-x-6 lg:pointer-events-none"
        }`}
      >
        <div className="w-full max-w-[360px]">
          <div className="flex lg:hidden items-center gap-2.5 mb-8">
            <ScrobblLogo size={34} />
            <span className="text-lg font-bold text-slate-900">Scrobbl</span>
          </div>

          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Sign in</h1>
            <p className="text-xs text-slate-500 mt-1">Enter your Scrobbl credentials to open your dashboard.</p>
          </div>

          {isSignin && signinState.error ? (
            <div className="mb-4 bg-red-50 ring-1 ring-red-200/80 text-red-600 text-xs rounded-xl px-3.5 py-2.5 flex items-center gap-2">
              <AlertCircle weight="Filled" className="w-4 h-4 shrink-0" />
              <span>{signinState.error}</span>
            </div>
          ) : null}

          <form action={signinFormAction} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="signin-username">Username</label>
              <input id="signin-username" name="username" type="text" autoComplete="username" placeholder="aaryn" required className={inputStyle} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="signin-password">Password</label>
              <div className="relative">
                <input
                  id="signin-password"
                  name="password"
                  type={showSigninPw ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  required
                  className={`${inputStyle} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowSigninPw((p) => !p)}
                  aria-label={showSigninPw ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showSigninPw ? <EyeOff weight="Filled" className="w-4 h-4" /> : <Eye weight="Filled" className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={signinPending}
              className="w-full mt-2 bg-[#2A7A5D] hover:bg-[#23664E] disabled:opacity-60 text-white font-semibold text-sm py-3 rounded-full shadow-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {signinPending ? <Loader weight="Filled" className="w-4 h-4 animate-spin" /> : null}
              {signinPending ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="text-center text-xs text-slate-500 mt-6">
            Don&apos;t have an account?{" "}
            <button type="button" onClick={() => switchMode("signup")} className="text-[#2A7A5D] font-semibold hover:underline cursor-pointer">
              Create one
            </button>
          </p>
        </div>
      </section>

      <section
        className={`w-full lg:w-1/2 h-full flex items-center justify-center p-6 sm:p-12 transition-all duration-500 ${
          !isSignin
            ? "opacity-100 translate-x-0 pointer-events-auto"
            : "hidden lg:flex lg:opacity-0 lg:translate-x-6 lg:pointer-events-none"
        }`}
      >
        <div className="w-full max-w-[360px]">
          <div className="flex lg:hidden items-center gap-2.5 mb-8">
            <ScrobblLogo size={34} />
            <span className="text-lg font-bold text-slate-900">Scrobbl</span>
          </div>

          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Create your account</h1>
            <p className="text-xs text-slate-500 mt-1">Track your Spotify listening and manage personal API keys.</p>
          </div>

          {!isSignin && signupState.error ? (
            <div className="mb-4 bg-red-50 ring-1 ring-red-200/80 text-red-600 text-xs rounded-xl px-3.5 py-2.5 flex items-center gap-2">
              <AlertCircle weight="Filled" className="w-4 h-4 shrink-0" />
              <span>{signupState.error}</span>
            </div>
          ) : null}

          <form action={signupFormAction} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="signup-username">Username</label>
              <input id="signup-username" name="username" type="text" autoComplete="username" placeholder="aaryn" minLength={3} maxLength={32} required className={inputStyle} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="signup-password">Password</label>
              <div className="relative">
                <input
                  id="signup-password"
                  name="password"
                  type={showSignupPw ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="••••••••"
                  minLength={8}
                  required
                  className={`${inputStyle} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowSignupPw((p) => !p)}
                  aria-label={showSignupPw ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showSignupPw ? <EyeOff weight="Filled" className="w-4 h-4" /> : <Eye weight="Filled" className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="signup-confirm">Confirm password</label>
              <input
                id="signup-confirm"
                name="confirmPassword"
                type={showSignupPw ? "text" : "password"}
                autoComplete="new-password"
                placeholder="••••••••"
                minLength={8}
                required
                className={inputStyle}
              />
            </div>
            <button
              type="submit"
              disabled={signupPending}
              className="w-full mt-2 bg-[#2A7A5D] hover:bg-[#23664E] disabled:opacity-60 text-white font-semibold text-sm py-3 rounded-full shadow-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {signupPending ? <Loader weight="Filled" className="w-4 h-4 animate-spin" /> : null}
              {signupPending ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="text-center text-xs text-slate-500 mt-6">
            Already have an account?{" "}
            <button type="button" onClick={() => switchMode("signin")} className="text-[#2A7A5D] font-semibold hover:underline cursor-pointer">
              Sign in
            </button>
          </p>
        </div>
      </section>

      <aside
        className={`hidden lg:flex lg:w-1/2 absolute inset-y-0 left-0 z-20 bg-[#2A7A5D] text-white p-12 flex-col justify-between shadow-2xl transition-all duration-700 ease-[cubic-bezier(0.65,0,0.35,1)] ${
          isSignin ? "translate-x-full rounded-l-[36px]" : "translate-x-0 rounded-r-[36px]"
        }`}
      >
        <div className="flex items-center gap-3">
          <ScrobblLogo size={38} className="bg-white/15" />
          <span className="text-lg font-bold tracking-tight">Scrobbl</span>
        </div>

        <div className="max-w-md space-y-6">
          {isSignin ? (
            <>
              <div className="space-y-3">
                <h2 className="text-3xl font-bold leading-tight tracking-tight">Welcome back</h2>
                <p className="text-sm text-white/75 leading-relaxed">Pick up right where your playlist left off. Check your latest scrobbles, inspect trends, and test endpoints.</p>
              </div>
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white text-xs font-semibold px-5 py-2.5 rounded-full transition cursor-pointer"
              >
                New here? Create an account <ArrowRight weight="Filled" className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <>
              <div className="space-y-3">
                <h2 className="text-3xl font-bold leading-tight tracking-tight">Get started</h2>
                <p className="text-sm text-white/75 leading-relaxed">Connect Spotify once to auto-log your listening history and build with personal REST API keys.</p>
              </div>
              <button
                type="button"
                onClick={() => switchMode("signin")}
                className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white text-xs font-semibold px-5 py-2.5 rounded-full transition cursor-pointer"
              >
                <ArrowLeft weight="Filled" className="w-3.5 h-3.5" /> Already have an account? Sign in
              </button>
            </>
          )}

          <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-white/90">
                <Activity weight="Filled" className="w-4 h-4 text-[#93C4B1]" />
                <span>Listening Activity</span>
              </div>
              <span className="text-[11px] font-medium bg-white/15 px-2.5 py-0.5 rounded-full text-[#CBE3D8]">Auto-polling</span>
            </div>
            <div className="h-16 flex items-end gap-2 pt-2">
              {MINI_BARS.map((val, idx) => (
                <div key={idx} className="flex-1 rounded-t-md bg-[#93C4B1]/85" style={{ height: `${val}%` }} />
              ))}
            </div>
            <div className="space-y-2 pt-2 border-t border-white/10 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
                    <Music weight="Filled" className="w-3.5 h-3.5 text-[#CBE3D8]" />
                  </div>
                  <div>
                    <p className="font-semibold text-white leading-none">DIS 1 GOT IT</p>
                    <p className="text-[11px] text-white/65 mt-1">Playboi Carti</p>
                  </div>
                </div>
                <span className="text-[11px] text-white/60">Just now</span>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-white/55">Scrobbl · Personal Music Analytics &amp; Developer API</p>
      </aside>
    </div>
  );
}
