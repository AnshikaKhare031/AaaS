"use client";

import React, { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, Lock, Mail, UserRound } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import { getSafeRedirectPath } from "@/lib/auth/redirect";

function SignupContent() {
  const searchParams = useSearchParams();
  const { user } = useCustomerAuth();
  const [pendingEmail, setPendingEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const nextPath = getSafeRedirectPath(searchParams.get("next"), "/");
  // The callback writes cookies on the server, so the original tab may
  // never receive a browser auth event. Recheck when the customer returns.
  useEffect(() => {
    if (user && (!pendingEmail || user.email?.toLowerCase() === pendingEmail.toLowerCase())) {
      window.location.replace(nextPath);
      return;
    }
    if (!pendingEmail) return;
    let active = true;
    const check = async () => {
      if (document.hidden) return;
      const { data } = await supabase.auth.getSession();
      if (active && data.session?.user.email?.toLowerCase() === pendingEmail.toLowerCase()) {
        window.location.replace(nextPath);
      }
    };
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      active = false;
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [user, pendingEmail, nextPath]);

  const errorParam = searchParams.get("error");
  const errorDescParam = searchParams.get("error_description");

  useEffect(() => {
    const err = errorDescParam || errorParam;
    if (err) {
      if (err === "auth-code-error") {
        setMessage("Authentication link or session has expired. Please try signing up again.");
      } else {
        setMessage(err);
      }
    }
  }, [errorParam, errorDescParam]);

  const validate = () => {
    if (fullName.trim().length < 2) return "Please enter your full name.";
    if (!email.trim()) return "Email is required.";
    if (password.length < 8) return "Password should be at least 8 characters.";
    if (password !== confirmPassword) return "Passwords do not match.";
    return null;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isLoading || pendingEmail) return;
    setMessage(null);

    const validationMessage = validate();
    if (validationMessage) {
      setMessage(validationMessage);
      return;
    }

    setIsLoading(true);

    try {
      const emailRedirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo,
          data: {
            full_name: fullName.trim(),
          },
        },
      });

      if (error) {
        throw error;
      }

      if (data.session) {
        window.location.replace(nextPath);
        return;
      }

      setPassword("");
      setConfirmPassword("");
      setPendingEmail(email.trim());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unable to create account.";
      setMessage(
        errorMessage.toLowerCase().includes("already")
          ? "An account already exists with this email address."
          : errorMessage.toLowerCase().includes("rate limit")
          ? "Email rate limit exceeded. Supabase built-in email service is currently throttled. Please try again later or contact support."
          : errorMessage.toLowerCase().includes("password")
          ? "Please choose a stronger password."
          : errorMessage
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    setMessage(null);
    setIsLoading(true);

    try {
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      });

      if (error) {
        throw error;
      }

      if (data?.url) {
        try {
          const testRes = await fetch(data.url, {
            method: "GET",
            headers: {
              apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "",
            },
            redirect: "manual",
          });

          if (testRes.status === 400) {
            const errJson = await testRes.json().catch(() => null);
            if (errJson?.msg?.includes("Unsupported provider") || errJson?.msg?.includes("not enabled")) {
              setMessage("Google Sign-Up is not enabled yet in your Supabase project. Please enable Google provider in the Supabase Dashboard under Authentication -> Providers.");
              setIsLoading(false);
              return;
            }
          }
        } catch {
          // If pre-flight fetch fails, proceed with navigation
        }

        window.location.assign(data.url);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Google signup failed.";
      setMessage(errorMessage);
      setIsLoading(false);
    }
  };

  return (
    <section className="pt-28 pb-16 md:pt-36 md:pb-24 bg-[#F8EEE2] min-h-screen text-[#3B241C]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-12 grid lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-6 max-w-xl order-2 lg:order-1">
          <Link href="/" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#8B454B] hover:text-[#541B1B] transition-colors font-sans">
            <ArrowLeft size={12} />
            Back to Shop
          </Link>
          <div className="space-y-3">
            <span className="text-[10px] uppercase tracking-[0.25em] font-medium text-[#8B454B] font-sans">New Customer</span>
            <h1 className="font-serif text-4xl sm:text-5xl tracking-tight text-[#541B1B] font-light">Join AasCreation.</h1>
            <p className="text-sm sm:text-base text-[#3B241C] leading-relaxed max-w-lg font-sans font-light opacity-85">
              Save your delivery addresses, track orders and check out faster.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 text-xs text-[#8B454B] font-sans">
            <div className="rounded-xl border border-[#D9C4B0] bg-[#FFF9F2] p-4 shadow-xs">
              <p className="font-medium text-[#541B1B] mb-1 font-serif text-sm">My Profile</p>
              <p className="font-light leading-relaxed text-[#3B241C]/80">Save and update your delivery addresses.</p>
            </div>
            <div className="rounded-xl border border-[#D9C4B0] bg-[#FFF9F2] p-4 shadow-xs">
              <p className="font-medium text-[#541B1B] mb-1 font-serif text-sm">Order History</p>
              <p className="font-light leading-relaxed text-[#3B241C]/80">See what you ordered and when.</p>
            </div>
          </div>
        </div>

        <div className="bg-[#FFF9F2] border border-[#D9C4B0] rounded-2xl shadow-[0_2px_16px_rgba(84,27,27,0.03)] p-6 sm:p-8 md:p-10 order-1 lg:order-2">
          {pendingEmail ? (
            <div className="space-y-5 font-sans text-sm" role="status">
              <h2 className="font-serif text-3xl text-[#541B1B]">Check your email</h2>
              <p>Open the confirmation link sent to <strong className="break-all">{pendingEmail}</strong> in this browser on this device.</p>
              <p>Once confirmed, you’ll be signed in automatically and taken {nextPath === "/" ? "to the homepage" : "back to where you left off"}.</p>
              <p className="text-xs text-[#8B454B]">Check your spam folder too. If you already have an account, sign in instead.</p>
              <div className="flex justify-between gap-3 text-xs underline underline-offset-4">
                <button type="button" onClick={() => setPendingEmail("")}>Change email</button>
                <Link href={`/login?next=${encodeURIComponent(nextPath)}`}>Sign in</Link>
              </div>
            </div>
          ) : (
          <>
          <div className="space-y-2 mb-8">
            <h2 className="font-serif text-3xl text-[#541B1B] font-light">Create Account</h2>
            <p className="text-xs text-[#8B454B] font-sans">Join AasCreation.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5 font-sans">
              <label htmlFor="signup-name" className="text-[11px] uppercase tracking-[0.15em] font-medium text-[#8B454B]">
                Full Name
              </label>
              <div className="relative">
                <UserRound size={16} className="absolute left-4 top-3.5 text-[#8B454B]/50" />
                <input
                  id="signup-name" autoComplete="name" maxLength={120}
                  type="text"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Your full name"
                  className="w-full pl-11 pr-4 py-3 rounded-xl border border-[#D9C4B0] bg-[#FFF9F2] text-sm text-[#3B241C] placeholder-[#8B454B]/40 focus:outline-none focus:border-[#541B1B] focus:ring-1 focus:ring-[#541B1B] transition-all"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5 font-sans">
              <label htmlFor="signup-email" className="text-[11px] uppercase tracking-[0.15em] font-medium text-[#8B454B]">
                Email Address
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-3.5 text-[#8B454B]/50" />
                <input
                  id="signup-email" autoComplete="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-11 pr-4 py-3 rounded-xl border border-[#D9C4B0] bg-[#FFF9F2] text-sm text-[#3B241C] placeholder-[#8B454B]/40 focus:outline-none focus:border-[#541B1B] focus:ring-1 focus:ring-[#541B1B] transition-all"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5 font-sans">
              <label htmlFor="signup-password" className="text-[11px] uppercase tracking-[0.15em] font-medium text-[#8B454B]">
                Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-3.5 text-[#8B454B]/50" />
                <input
                  id="signup-password" autoComplete="new-password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full pl-11 pr-4 py-3 rounded-xl border border-[#D9C4B0] bg-[#FFF9F2] text-sm text-[#3B241C] placeholder-[#8B454B]/40 focus:outline-none focus:border-[#541B1B] focus:ring-1 focus:ring-[#541B1B] transition-all"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5 font-sans">
              <label htmlFor="signup-confirm" className="text-[11px] uppercase tracking-[0.15em] font-medium text-[#8B454B]">
                Confirm Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-3.5 text-[#8B454B]/50" />
                <input
                  id="signup-confirm" autoComplete="new-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Repeat your password"
                  className="w-full pl-11 pr-4 py-3 rounded-xl border border-[#D9C4B0] bg-[#FFF9F2] text-sm text-[#3B241C] placeholder-[#8B454B]/40 focus:outline-none focus:border-[#541B1B] focus:ring-1 focus:ring-[#541B1B] transition-all"
                  required
                />
              </div>
            </div>

            {message && (
              <div className="rounded-xl border border-[#D9C4B0] bg-[#EBCDB8]/20 px-4 py-3 text-xs text-[#541B1B] font-sans">
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-[#541B1B] hover:bg-[#722F37] text-[#FFF9F2] text-xs font-medium tracking-[0.2em] uppercase rounded-full shadow-sm hover:shadow-md transition-all cursor-pointer disabled:opacity-75 font-sans"
            >
              {isLoading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <span>Create Account</span>
              )}
            </button>

            <button
              type="button"
              onClick={handleGoogleSignup}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full border border-[#D9C4B0] text-xs font-medium tracking-[0.15em] uppercase text-[#541B1B] hover:bg-[#F8EEE2] transition-colors disabled:opacity-75 font-sans cursor-pointer"
            >
              Continue with Google
            </button>

            <div className="flex items-center justify-between gap-4 text-[11px] uppercase tracking-[0.15em] font-medium pt-2 font-sans">
              <span className="text-[#8B454B]">Already have an account?</span>
              <Link href={`/login?next=${encodeURIComponent(nextPath)}`} className="text-[#541B1B] hover:text-[#722F37] font-semibold transition-colors">
                Sign In
              </Link>
            </div>
          </form>
          </>
          )}
        </div>
      </div>
    </section>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen pt-28 pb-16 md:pt-36 md:pb-24 bg-[#F8EEE2]" />}>
      <SignupContent />
    </Suspense>
  );
}
