import React, { useState } from 'react';
import { Heart, Loader2, Lock } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface AdminLoginProps {
  onSuccess: () => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({ onSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setError('');
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) throw authError;
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#faf6f0] px-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl border-2 border-[#d4af37]/60">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="h-12 w-12 rounded-full bg-[#991b1b] flex items-center justify-center text-[#fde68a] border border-[#d4af37] mb-3">
            <Heart className="h-6 w-6 fill-[#fde68a]" />
          </div>
          <h1 className="text-2xl font-bold text-[#7f1d1d]">Quản Lý Khách Mời</h1>
          <p className="text-sm text-stone-500 mt-1">
            Đăng nhập tài khoản Admin để tạo link mời riêng, xem lượt truy cập và lời chúc.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="w-full rounded-xl border border-[#d4af37]/50 px-3.5 py-2.5 text-sm focus:border-[#991b1b] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Mật khẩu</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#d4af37]/50 px-3.5 py-2.5 text-sm focus:border-[#991b1b] focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#991b1b] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#7f1d1d] disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            <span>Đăng nhập</span>
          </button>
        </form>
      </div>
    </div>
  );
};
