"use client";

import Link from "next/link";
import { useState } from "react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {

        if (email === "" || password === "") throw new Error("Email and password are required");


      alert(`Login successful as ${email}`);
      window.location.href = "/";
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 px-4">
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl shadow-2xl p-8 w-full max-w-md backdrop-blur-md">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-md bg-gradient-to-br from-[#f492f0] to-[#5E429C] mx-auto flex items-center justify-center text-white font-bold text-lg">SM</div>
          <h1 className="text-2xl font-extrabold mt-3 text-white">Welcome Back</h1>
          <p className="text-slate-400 text-sm mt-1">Log in to your SeoulMate account</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          {error && <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-sm p-2 rounded-lg">{error}</div>}

          <div>
            <label className="text-slate-300 text-sm">Email</label>
            <input
              type="email"
              className="w-full mt-1 px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-200"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="text-slate-300 text-sm">Password</label>
            <input
              type="password"
              className="w-full mt-1 px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-200"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-4 py-2 rounded-lg font-semibold bg-gradient-to-r from-[#f492f0] to-[#5E429C] text-white hover:opacity-90"
          >
            {loading ? "Memproses..." : "Login"}
          </button>
        </form>

        <p className="text-center text-sm text-slate-400 mt-6">
          Don't have an account?{" "}
          <Link href="/register" className="text-[#f492f0] hover:underline">
            Sign up now
          </Link>
        </p>
      </div>
    </div>
  );
}
