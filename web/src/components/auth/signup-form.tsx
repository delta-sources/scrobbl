"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { AlertCircle, Eye, EyeOff, Loader } from "reicon-react";
import { signupAction, type ActionState } from "@/server/actions/auth";

const initialState: ActionState = {};

export function SignupForm() {
  const [state, action, pending] = useActionState(signupAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div>
      <div className="mb-7">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Create your account</h1>
        <p className="text-sm text-slate-500 mt-1">Set up your Scrobbl account in seconds.</p>
      </div>

      {state.error ? (
        <div className="mb-5 bg-red-50 border border-red-200/80 text-red-600 text-xs rounded-xl px-3.5 py-3 flex items-center gap-2">
          <AlertCircle weight="Filled" className="w-4 h-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      ) : null}

      <form action={action} className="space-y-4">
        <div>
          <label htmlFor="username" className="block text-xs font-semibold text-slate-700 mb-1.5">Username</label>
          <input
            id="username"
            name="username"
            autoComplete="username"
            placeholder="aaryn"
            minLength={3}
            maxLength={32}
            required
            className="w-full bg-white border border-slate-200 text-slate-900 placeholder-slate-400 text-sm rounded-xl px-4 py-3 shadow-xs focus:outline-none focus:border-[#2A7A5D] focus:ring-3 focus:ring-[#2A7A5D]/15 transition"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Enter your password"
              minLength={8}
              required
              className="w-full bg-white border border-slate-200 text-slate-900 placeholder-slate-400 text-sm rounded-xl pl-4 pr-11 py-3 shadow-xs focus:outline-none focus:border-[#2A7A5D] focus:ring-3 focus:ring-[#2A7A5D]/15 transition"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-3.5 flex items-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
            >
              {showPassword ? <EyeOff weight="Filled" className="w-4 h-4" /> : <Eye weight="Filled" className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="confirmPassword" className="block text-xs font-semibold text-slate-700 mb-1.5">Confirm password</label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            minLength={8}
            required
            className="w-full bg-white border border-slate-200 text-slate-900 placeholder-slate-400 text-sm rounded-xl px-4 py-3 shadow-xs focus:outline-none focus:border-[#2A7A5D] focus:ring-3 focus:ring-[#2A7A5D]/15 transition"
          />
        </div>

        <button
          type="submit"
          disabled={pending}
          className="w-full mt-2 bg-[#2A7A5D] hover:bg-[#23664E] disabled:opacity-60 text-white font-semibold text-sm py-3.5 rounded-full shadow-sm flex items-center justify-center gap-2 transition cursor-pointer"
        >
          {pending ? <Loader weight="Filled" className="w-4 h-4 animate-spin" /> : null}
          {pending ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="text-center text-xs text-slate-500 mt-7">
        Already have an account?{" "}
        <Link href="/signin" className="text-[#2A7A5D] font-semibold hover:underline">Sign in</Link>
      </p>
    </div>
  );
}
