import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Lock, 
  User, 
  Mail, 
  Phone, 
  ShieldCheck, 
  Wallet, 
  LogOut, 
  MessageSquare, 
  Send, 
  TrendingUp, 
  CreditCard,
  ArrowRightLeft,
  ChevronRight,
  Sparkles,
  RefreshCw,
  Globe,
  Coins,
  Bell,
  Search,
  ArrowLeft
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { GoogleGenAI } from "@google/genai";
import Markdown from 'react-markdown';
import { cn } from './lib/utils';

// --- Types ---

interface UserData {
  username: string;
  role: string;
}

interface Transaction {
  id: number;
  sender_uid: string;
  receiver_uid: string;
  amount: number;
  type: string;
  description: string;
  timestamp: string;
  sender_name: string;
  receiver_name: string;
}

type Currency = {
  code: string;
  symbol: string;
  label: string;
};

const CURRENCIES: Currency[] = [
  { code: 'INR', symbol: '₹', label: 'Rupees' },
  { code: 'USD', symbol: '$', label: 'US Dollar' },
  { code: 'EUR', symbol: '€', label: 'Euro' },
  { code: 'GBP', symbol: '£', label: 'Pound' },
];

// --- Components ---

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'model'; content: string }[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsLoading(true);

    try {
      const result = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: 'user', parts: [{ text: userMsg }] }],
        config: {
          systemInstruction: "You are the Kodbank Assistant. You help users with banking queries, account information, and financial advice. Be professional, secure, and helpful. Mention that you are powered by Gemini AI when asked.",
        }
      });

      setMessages(prev => [...prev, { role: 'model', content: result.text || "I'm sorry, I couldn't process that." }]);
    } catch (error) {
      console.error("Chatbot error:", error);
      setMessages(prev => [...prev, { role: 'model', content: "Sorry, I'm having trouble connecting right now." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="mb-4 w-80 h-96 bg-white/90 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 flex flex-col overflow-hidden"
          >
            <div className="p-4 bg-indigo-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-200" />
                <span className="font-semibold text-sm">Kodbank AI</span>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-white/70 hover:text-white">
                <ChevronRight className="w-4 h-4 rotate-90" />
              </button>
            </div>
            
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 && (
                <p className="text-center text-xs text-zinc-400 mt-10">How can I help you with your Kodbank account today?</p>
              )}
              {messages.map((msg, i) => (
                <div key={i} className={cn("flex", msg.role === 'user' ? "justify-end" : "justify-start")}>
                  <div className={cn(
                    "max-w-[80%] p-3 rounded-2xl text-xs",
                    msg.role === 'user' ? "bg-indigo-600 text-white" : "bg-white shadow-sm border border-zinc-100 text-zinc-800"
                  )}>
                    <Markdown>{msg.content}</Markdown>
                  </div>
                </div>
              ))}
              {isLoading && <div className="text-xs text-indigo-400 animate-pulse">Assistant is thinking...</div>}
            </div>

            <div className="p-4 border-t border-zinc-100 flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Ask anything..."
                className="flex-1 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
              />
              <button 
                onClick={handleSend}
                className="p-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-indigo-600 text-white rounded-full shadow-xl flex items-center justify-center hover:scale-110 transition-transform ring-4 ring-indigo-500/10"
      >
        <MessageSquare className="w-6 h-6" />
      </button>
    </div>
  );
};

export default function App() {
  const [view, setView] = useState<'login' | 'register' | 'dashboard' | 'cards'>('login');
  const [user, setUser] = useState<UserData | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currency, setCurrency] = useState<Currency>(CURRENCIES[0]);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Form states
  const [formData, setFormData] = useState({
    uid: '',
    username: '',
    password: '',
    email: '',
    phone: '',
    role: 'customer'
  });

  const [transferData, setTransferData] = useState({
    receiver: '',
    amount: '',
    description: ''
  });

  const [depositAmount, setDepositAmount] = useState('');

  useEffect(() => {
    if (view === 'dashboard' || view === 'cards') {
      fetchDashboardData();
    }
  }, [view]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [balRes, transRes] = await Promise.all([
        fetch('/api/balance'),
        fetch('/api/transactions')
      ]);
      
      const balData = await balRes.json();
      const transData = await transRes.json();

      if (balRes.ok) setBalance(balData.balance);
      if (transRes.ok) setTransactions(transData.transactions);
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: formData.uid || Math.random().toString(36).substr(2, 9),
          uname: formData.username,
          password: formData.password,
          email: formData.email,
          phone: formData.phone,
          role: formData.role
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setView('login');
      alert('Registration successful! Please login.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: formData.username,
          password: formData.password
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setUser(data.user);
      setView('dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiver_username: transferData.receiver,
          amount: transferData.amount,
          description: transferData.description
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      setIsTransferModalOpen(false);
      setTransferData({ receiver: '', amount: '', description: '' });
      fetchDashboardData();
      
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: depositAmount })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      setIsDepositModalOpen(false);
      setDepositAmount('');
      fetchDashboardData();
      
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#10b981', '#34d399']
      });
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const checkBalance = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/balance');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setBalance(data.balance);
      
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#6366f1', '#4f46e5', '#ffffff']
      });
    } catch (err: any) {
      setError(err.message);
      if (err.message === 'Unauthorized' || err.message === 'Invalid or expired token') {
        setView('login');
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/logout', { method: 'POST' });
    setUser(null);
    setBalance(null);
    setTransactions([]);
    setView('login');
  };

  const formatCurrency = (val: number) => {
    let converted = val;
    if (currency.code === 'USD') converted = val / 83;
    if (currency.code === 'EUR') converted = val / 90;
    if (currency.code === 'GBP') converted = val / 105;

    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency.code,
      minimumFractionDigits: 0,
    }).format(converted);
  };

  const filteredTransactions = transactions.filter(t => 
    t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.sender_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.receiver_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans selection:bg-indigo-600 selection:text-white">
      {/* Navigation */}
      <nav className="fixed top-0 w-full bg-white/70 backdrop-blur-xl border-b border-slate-200 z-40">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <span className="font-extrabold text-2xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600">Kodbank</span>
          </div>
          
          <div className="flex items-center gap-6">
            {user && (
              <>
                <div className="hidden md:flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200">
                  <Globe className="w-3.5 h-3.5 text-slate-500" />
                  <select 
                    value={currency.code}
                    onChange={(e) => setCurrency(CURRENCIES.find(c => c.code === e.target.value) || CURRENCIES[0])}
                    className="bg-transparent text-xs font-semibold focus:outline-none cursor-pointer"
                  >
                    {CURRENCIES.map(c => (
                      <option key={c.code} value={c.code}>{c.code} ({c.symbol})</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-bold text-slate-900">{user.username}</p>
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">{user.role}</p>
                  </div>
                  <button 
                    onClick={handleLogout}
                    className="p-2.5 hover:bg-slate-100 rounded-2xl transition-all text-slate-500 hover:text-indigo-600 border border-transparent hover:border-slate-200"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </nav>

      <main className="pt-32 pb-20 px-6">
        <div className="max-w-md mx-auto">
          <AnimatePresence mode="wait">
            {view === 'login' && (
              <motion.div
                key="login"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -30 }}
                className="bg-white p-10 rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-100"
              >
                <div className="mb-10">
                  <h2 className="text-3xl font-black tracking-tight mb-2">Welcome back</h2>
                  <p className="text-slate-500 text-sm">Enter your credentials to access your Kodbank account.</p>
                </div>
                
                <form onSubmit={handleLogin} className="space-y-6">
                  <div className="space-y-2">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Username</label>
                    <div className="relative group">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
                      <input 
                        type="text" 
                        required
                        value={formData.username}
                        onChange={e => setFormData({...formData, username: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 transition-all"
                        placeholder="johndoe"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Password</label>
                    <div className="relative group">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
                      <input 
                        type="password" 
                        required
                        value={formData.password}
                        onChange={e => setFormData({...formData, password: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 transition-all"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>
                  {error && <p className="text-red-500 text-xs font-medium bg-red-50 p-3 rounded-xl border border-red-100">{error}</p>}
                  <button 
                    disabled={loading}
                    className="w-full bg-indigo-600 text-white py-5 rounded-[1.5rem] font-bold shadow-xl shadow-indigo-500/20 hover:bg-indigo-700 hover:shadow-indigo-500/30 transition-all active:scale-[0.98] disabled:opacity-50"
                  >
                    {loading ? 'Signing in...' : 'Sign In'}
                  </button>
                </form>
                <p className="mt-8 text-center text-sm text-slate-500 font-medium">
                  Don't have an account?{' '}
                  <button onClick={() => setView('register')} className="text-indigo-600 font-bold hover:underline">Register</button>
                </p>
              </motion.div>
            )}

            {view === 'register' && (
              <motion.div
                key="register"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -30 }}
                className="bg-white p-10 rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-100"
              >
                <div className="mb-10">
                  <h2 className="text-3xl font-black tracking-tight mb-2 text-indigo-600">Join Kodbank</h2>
                  <p className="text-slate-500 text-sm">Start your journey to better financial management.</p>
                </div>
                
                <form onSubmit={handleRegister} className="space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Username</label>
                      <input 
                        type="text" 
                        required
                        value={formData.username}
                        onChange={e => setFormData({...formData, username: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-5 focus:outline-none focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Password</label>
                      <input 
                        type="password" 
                        required
                        value={formData.password}
                        onChange={e => setFormData({...formData, password: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-5 focus:outline-none focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 transition-all"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Email</label>
                    <div className="relative group">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
                      <input 
                        type="email" 
                        required
                        value={formData.email}
                        onChange={e => setFormData({...formData, email: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 transition-all"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Phone</label>
                    <div className="relative group">
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
                      <input 
                        type="tel" 
                        required
                        value={formData.phone}
                        onChange={e => setFormData({...formData, phone: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 transition-all"
                      />
                    </div>
                  </div>
                  {error && <p className="text-red-500 text-xs font-medium bg-red-50 p-3 rounded-xl border border-red-100">{error}</p>}
                  <button 
                    disabled={loading}
                    className="w-full bg-indigo-600 text-white py-5 rounded-[1.5rem] font-bold shadow-xl shadow-indigo-500/20 hover:bg-indigo-700 hover:shadow-indigo-500/30 transition-all active:scale-[0.98] disabled:opacity-50"
                  >
                    {loading ? 'Creating account...' : 'Create Account'}
                  </button>
                </form>
                <p className="mt-8 text-center text-sm text-slate-500 font-medium">
                  Already have an account?{' '}
                  <button onClick={() => setView('login')} className="text-indigo-600 font-bold hover:underline">Login</button>
                </p>
              </motion.div>
            )}

            {view === 'dashboard' && user && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-8"
              >
                {/* Balance Card */}
                <div className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 text-white p-10 rounded-[3rem] shadow-2xl shadow-indigo-500/30 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 blur-[100px] -mr-48 -mt-48 rounded-full transition-all duration-700 group-hover:scale-110" />
                  <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-400/10 blur-[80px] -ml-32 -mb-32 rounded-full" />
                  
                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-12">
                      <div className="p-4 bg-white/10 rounded-[1.5rem] backdrop-blur-xl border border-white/20 shadow-lg">
                        <Wallet className="w-7 h-7 text-indigo-100" />
                      </div>
                      <div className="flex -space-x-3">
                        {[1,2,3,4].map(i => (
                          <div key={i} className="w-10 h-10 rounded-full border-2 border-indigo-600 bg-slate-800 flex items-center justify-center overflow-hidden shadow-lg">
                            <img src={`https://picsum.photos/seed/${i + 10}/40/40`} alt="avatar" referrerPolicy="no-referrer" />
                          </div>
                        ))}
                        <div className="w-10 h-10 rounded-full border-2 border-indigo-600 bg-indigo-500 flex items-center justify-center text-[10px] font-bold shadow-lg">
                          +12
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-1 mb-10">
                      <p className="text-indigo-200 text-xs font-black uppercase tracking-[0.2em] ml-1">Total Balance</p>
                      <div className="flex items-baseline gap-3">
                        <h3 className="text-5xl font-black tracking-tighter">
                          {balance !== null ? formatCurrency(balance) : '••••••'}
                        </h3>
                        <div className="bg-emerald-400/20 text-emerald-300 px-2 py-1 rounded-lg text-[10px] font-black border border-emerald-400/20">
                          +2.5%
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <button 
                        onClick={checkBalance}
                        disabled={loading}
                        className="flex-1 bg-white text-indigo-600 py-5 rounded-[1.5rem] font-black flex items-center justify-center gap-3 hover:bg-indigo-50 transition-all active:scale-[0.98] disabled:opacity-50 shadow-xl shadow-black/10"
                      >
                        {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <ShieldCheck className="w-5 h-5" />}
                        Refresh
                      </button>
                      <button 
                        onClick={() => setIsDepositModalOpen(true)}
                        className="flex-1 bg-indigo-500/20 backdrop-blur-md text-white py-5 rounded-[1.5rem] font-black flex items-center justify-center gap-3 hover:bg-indigo-500/30 transition-all active:scale-[0.98] border border-white/20"
                      >
                        <Coins className="w-5 h-5" />
                        Deposit
                      </button>
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="grid grid-cols-2 gap-6">
                  <div 
                    onClick={() => setIsTransferModalOpen(true)}
                    className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/30 hover:shadow-indigo-500/10 hover:border-indigo-500/30 transition-all cursor-pointer group"
                  >
                    <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500 group-hover:rotate-12">
                      <ArrowRightLeft className="w-6 h-6" />
                    </div>
                    <p className="font-black text-sm tracking-tight mb-1">Transfer</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Send money instantly</p>
                  </div>
                  <div 
                    onClick={() => setView('cards')}
                    className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/30 hover:shadow-indigo-500/10 hover:border-indigo-500/30 transition-all cursor-pointer group"
                  >
                    <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500 group-hover:-rotate-12">
                      <CreditCard className="w-6 h-6" />
                    </div>
                    <p className="font-black text-sm tracking-tight mb-1">Cards</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Manage your cards</p>
                  </div>
                </div>

                {/* Recent Activity */}
                <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/30">
                  <div className="flex items-center justify-between mb-8">
                    <h4 className="font-black text-lg tracking-tight">Recent Activity</h4>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                      <input 
                        type="text"
                        placeholder="Search..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-full py-2 pl-9 pr-4 text-[10px] font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all w-32 focus:w-48"
                      />
                    </div>
                  </div>
                  <div className="space-y-6">
                    {filteredTransactions.length === 0 ? (
                      <p className="text-center text-slate-400 text-sm py-10">No transactions found.</p>
                    ) : (
                      filteredTransactions.map((t) => {
                        const isOutgoing = t.sender_name === user.username && t.type !== 'deposit';
                        const isDeposit = t.type === 'deposit';
                        return (
                          <div key={t.id} className="flex items-center justify-between group cursor-pointer">
                            <div className="flex items-center gap-4">
                              <div className={cn(
                                "w-12 h-12 rounded-2xl flex items-center justify-center transition-all group-hover:scale-110",
                                isDeposit ? "bg-emerald-50" : isOutgoing ? "bg-slate-100" : "bg-indigo-50"
                              )}>
                                {isDeposit ? <Coins className="w-6 h-6 text-emerald-500" /> : isOutgoing ? <TrendingUp className="w-6 h-6 text-slate-400" /> : <Wallet className="w-6 h-6 text-indigo-500" />}
                              </div>
                              <div>
                                <p className="text-sm font-black tracking-tight">
                                  {isDeposit ? 'Self Deposit' : isOutgoing ? `To ${t.receiver_name}` : `From ${t.sender_name}`}
                                </p>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                                  {new Date(t.timestamp).toLocaleDateString()} • {t.description}
                                </p>
                              </div>
                            </div>
                            <p className={cn(
                              "text-sm font-black tracking-tight",
                              isOutgoing ? "text-slate-900" : "text-emerald-500"
                            )}>
                              {isOutgoing ? '-' : '+'}{formatCurrency(t.amount)}
                            </p>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {view === 'cards' && user && (
              <motion.div
                key="cards"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                className="space-y-8"
              >
                <div className="flex items-center gap-4 mb-4">
                  <button 
                    onClick={() => setView('dashboard')}
                    className="p-3 hover:bg-slate-100 rounded-2xl transition-all text-slate-500"
                  >
                    <ArrowLeft className="w-6 h-6" />
                  </button>
                  <h2 className="text-3xl font-black tracking-tight">Your Cards</h2>
                </div>

                {/* Virtual Card */}
                <div className="bg-slate-900 text-white p-10 rounded-[2.5rem] shadow-2xl relative overflow-hidden aspect-[1.6/1] flex flex-col justify-between">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/20 blur-[80px] -mr-32 -mt-32 rounded-full" />
                  <div className="absolute bottom-0 left-0 w-48 h-48 bg-violet-500/10 blur-[60px] -ml-24 -mb-24 rounded-full" />
                  
                  <div className="relative z-10 flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center backdrop-blur-md border border-white/20">
                        <ShieldCheck className="w-5 h-5 text-indigo-400" />
                      </div>
                      <span className="font-bold tracking-tight">Kodbank Platinum</span>
                    </div>
                    <div className="w-12 h-8 bg-white/10 rounded-md border border-white/20" />
                  </div>

                  <div className="relative z-10 space-y-6">
                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Card Number</p>
                      <p className="text-2xl font-mono tracking-[0.2em]">4532 •••• •••• 8812</p>
                    </div>
                    <div className="flex justify-between items-end">
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Card Holder</p>
                        <p className="text-sm font-bold uppercase tracking-widest">{user.username}</p>
                      </div>
                      <div className="space-y-1 text-right">
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Expires</p>
                        <p className="text-sm font-bold">12/28</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/30">
                  <h4 className="font-black text-lg tracking-tight mb-6">Card Settings</h4>
                  <div className="space-y-4">
                    {[
                      { icon: <Lock className="w-5 h-5" />, label: 'Freeze Card', desc: 'Temporarily disable your card' },
                      { icon: <Globe className="w-5 h-5" />, label: 'Online Payments', desc: 'Enable or disable web transactions' },
                      { icon: <TrendingUp className="w-5 h-5" />, label: 'Spending Limit', desc: 'Set daily transaction limits' }
                    ].map((item, i) => (
                      <div key={i} className="flex items-center justify-between p-4 hover:bg-slate-50 rounded-2xl transition-all cursor-pointer border border-transparent hover:border-slate-100">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-500">
                            {item.icon}
                          </div>
                          <div>
                            <p className="text-sm font-bold">{item.label}</p>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{item.desc}</p>
                          </div>
                        </div>
                        <div className="w-10 h-6 bg-slate-200 rounded-full relative">
                          <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full shadow-sm" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Transfer Modal */}
      <AnimatePresence>
        {isTransferModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsTransferModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-md p-10 rounded-[2.5rem] shadow-2xl relative z-10"
            >
              <h3 className="text-2xl font-black mb-6">Send Money</h3>
              <form onSubmit={handleTransfer} className="space-y-6">
                <div className="space-y-2">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Receiver Username</label>
                  <input 
                    type="text" 
                    required
                    value={transferData.receiver}
                    onChange={e => setTransferData({...transferData, receiver: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-5 focus:outline-none focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 transition-all"
                    placeholder="Enter username"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Amount ({currency.symbol})</label>
                  <input 
                    type="number" 
                    required
                    value={transferData.amount}
                    onChange={e => setTransferData({...transferData, amount: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-5 focus:outline-none focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 transition-all"
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Description</label>
                  <input 
                    type="text"
                    value={transferData.description}
                    onChange={e => setTransferData({...transferData, description: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-5 focus:outline-none focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 transition-all"
                    placeholder="What's this for?"
                  />
                </div>
                <div className="flex gap-4 pt-4">
                  <button 
                    type="button"
                    onClick={() => setIsTransferModalOpen(false)}
                    className="flex-1 bg-slate-100 text-slate-600 py-4 rounded-2xl font-bold hover:bg-slate-200 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 transition-all disabled:opacity-50"
                  >
                    {loading ? 'Sending...' : 'Confirm'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Deposit Modal */}
      <AnimatePresence>
        {isDepositModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDepositModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-md p-10 rounded-[2.5rem] shadow-2xl relative z-10"
            >
              <h3 className="text-2xl font-black mb-6">Deposit Funds</h3>
              <p className="text-slate-500 text-sm mb-6">Add money to your account instantly. This is a simulation.</p>
              <form onSubmit={handleDeposit} className="space-y-6">
                <div className="space-y-2">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Amount ({currency.symbol})</label>
                  <input 
                    type="number" 
                    required
                    value={depositAmount}
                    onChange={e => setDepositAmount(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-5 focus:outline-none focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 transition-all"
                    placeholder="0.00"
                  />
                </div>
                <div className="flex gap-4 pt-4">
                  <button 
                    type="button"
                    onClick={() => setIsDepositModalOpen(false)}
                    className="flex-1 bg-slate-100 text-slate-600 py-4 rounded-2xl font-bold hover:bg-slate-200 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-emerald-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-emerald-500/20 hover:bg-emerald-700 transition-all disabled:opacity-50"
                  >
                    {loading ? 'Depositing...' : 'Confirm Deposit'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <Chatbot />
    </div>
  );
}
