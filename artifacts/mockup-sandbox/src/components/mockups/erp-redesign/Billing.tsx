import React, { useState } from 'react';
import { 
  Search, Plus, Minus, CreditCard, Banknote, 
  Smartphone, UserPlus, Clock, User, Settings, 
  Trash2, SplitSquareHorizontal, CheckCircle2,
  FileText
} from 'lucide-react';

const CATEGORIES = ["All", "Sparklers", "Chakras", "Flower Pots", "Rockets", "Bombs", "Fountains"];

const PRODUCTS = [
  { id: '1', name: 'Lakshmi Vilakku 10s', category: 'Sparklers', price: 320, stock: 145 },
  { id: '2', name: 'Flower Pot 5s', category: 'Flower Pots', price: 200, stock: 89 },
  { id: '3', name: 'Bijli Chain 50s', category: 'Bombs', price: 450, stock: 210 },
  { id: '4', name: 'Ground Spinner', category: 'Chakras', price: 180, stock: 56 },
  { id: '5', name: 'Baby Rocket 10s', category: 'Rockets', price: 150, stock: 32 },
  { id: '6', name: 'Red Fort 200s', category: 'Bombs', price: 1200, stock: 12 },
  { id: '7', name: 'Magic Waterfall', category: 'Fountains', price: 550, stock: 45 },
  { id: '8', name: 'Color Smoke', category: 'Fountains', price: 280, stock: 110 },
  { id: '9', name: 'Assorted Mega Box', category: 'All', price: 4500, stock: 5 },
  { id: '10', name: 'Standard Sparkler', category: 'Sparklers', price: 120, stock: 500 },
];

export default function BillingTerminal() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [billItems, setBillItems] = useState([
    { id: '3', name: 'Bijli Chain 50s', price: 450, qty: 2 },
    { id: '7', name: 'Magic Waterfall', price: 550, qty: 1 },
  ]);
  const [paymentMode, setPaymentMode] = useState('UPI');

  const filteredProducts = PRODUCTS.filter(p => 
    (activeCategory === "All" || p.category === activeCategory) &&
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const subtotal = billItems.reduce((acc, item) => acc + (item.price * item.qty), 0);
  const gst = subtotal * 0.18;
  const discount = subtotal > 1000 ? subtotal * 0.05 : 0;
  const grandTotal = subtotal + gst - discount;

  const addToBill = (product: any) => {
    setBillItems(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...prev, { id: product.id, name: product.name, price: product.price, qty: 1 }];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setBillItems(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(0, item.qty + delta);
        return { ...item, qty: newQty };
      }
      return item;
    }).filter(item => item.qty > 0));
  };

  return (
    <div className="flex flex-col h-screen bg-[#09090b] text-zinc-300 font-sans overflow-hidden selection:bg-amber-500/30">
      {/* Top Status Bar */}
      <header className="h-14 flex items-center justify-between px-6 border-b border-zinc-800/80 bg-[#09090b]">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-amber-500 font-bold tracking-wider">
            <div className="w-7 h-7 rounded bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <span className="text-zinc-950 text-sm font-black">A</span>
            </div>
            AMUTHAN POS
          </div>
          <div className="h-4 w-px bg-zinc-800 mx-2"></div>
          <div className="flex items-center gap-2 text-sm text-zinc-400">
            <User className="w-4 h-4" />
            <span>Karthik M.</span>
          </div>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 text-sm text-zinc-400 bg-zinc-900/50 px-3 py-1 rounded-full border border-zinc-800/50">
            <FileText className="w-4 h-4 text-amber-500" />
            <span className="font-mono text-zinc-300">BILL-24-0891</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-zinc-400">
            <Clock className="w-4 h-4" />
            <span className="font-mono">14:32:05</span>
          </div>
          <button className="text-zinc-500 hover:text-white transition-colors">
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-12 gap-0 overflow-hidden">
        {/* LEFT: Products (5 cols) */}
        <section className="col-span-5 flex flex-col bg-[#09090b] relative z-10 shadow-[4px_0_24px_rgba(0,0,0,0.4)]">
          <div className="p-4 border-b border-zinc-800/80 bg-zinc-900/20 space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
              <input 
                type="text" 
                placeholder="Search products... (F2)" 
                className="w-full bg-[#121214] border border-zinc-800 rounded-lg py-3 pl-10 pr-4 text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all font-mono text-sm shadow-inner"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <div className="flex overflow-x-auto pb-1 scrollbar-hide gap-2">
              {CATEGORIES.map(cat => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium transition-colors border ${
                    activeCategory === cat 
                      ? 'bg-zinc-100 text-zinc-900 border-zinc-100' 
                      : 'bg-transparent text-zinc-400 border-zinc-800 hover:text-zinc-200 hover:border-zinc-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
            <div className="grid grid-cols-2 gap-3">
              {filteredProducts.map(product => (
                <div 
                  key={product.id}
                  onClick={() => addToBill(product)}
                  className="bg-[#121214] border border-zinc-800/80 rounded-xl p-4 cursor-pointer hover:border-amber-500/50 hover:bg-[#18181b] transition-all flex flex-col justify-between min-h-[110px] group active:scale-[0.98]"
                >
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded bg-zinc-800 text-zinc-400">
                      {product.category}
                    </span>
                    <span className="text-[11px] text-zinc-500 font-mono">
                      {product.stock} left
                    </span>
                  </div>
                  <div>
                    <h3 className="text-zinc-100 font-medium text-sm mb-1.5 leading-snug">{product.name}</h3>
                    <div className="flex items-center justify-between">
                      <span className="text-amber-400 font-mono font-medium">₹{product.price}</span>
                      <div className="w-6 h-6 rounded-full bg-zinc-800 flex items-center justify-center group-hover:bg-amber-500 group-hover:text-zinc-950 text-zinc-400 transition-colors">
                        <Plus className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CENTER: Bill Items (4 cols) */}
        <section className="col-span-4 border-r border-zinc-800/80 flex flex-col bg-[#0c0c0e]">
          <div className="p-4 border-b border-zinc-800/80 bg-zinc-900/10 flex justify-between items-center h-[73px]">
            <h2 className="text-zinc-100 font-medium tracking-wide">Current Bill</h2>
            <span className="text-xs bg-[#18181b] text-amber-500 border border-amber-500/20 px-2.5 py-1 rounded-full font-mono font-medium shadow-[0_0_10px_rgba(245,165,36,0.1)]">
              {billItems.length} items
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {billItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-zinc-600 space-y-4">
                <FileText className="w-12 h-12 opacity-20" />
                <p className="text-sm">Scan or select products to add</p>
              </div>
            ) : (
              billItems.map(item => (
                <div key={item.id} className="bg-[#121214] border border-zinc-800/80 rounded-xl p-3.5 flex flex-col relative group">
                  <div className="flex justify-between items-start mb-4">
                    <h4 className="text-zinc-100 text-sm font-medium pr-6 leading-snug">{item.name}</h4>
                    <span className="text-zinc-100 font-mono text-sm font-medium">₹{item.price * item.qty}</span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-zinc-500 font-mono">₹{item.price} / unit</span>
                    
                    <div className="flex items-center gap-1 bg-[#09090b] rounded-lg p-1 border border-zinc-800/80">
                      <button 
                        onClick={() => updateQty(item.id, -1)}
                        className="w-7 h-7 rounded-md bg-[#18181b] flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-700 active:scale-95 transition-all"
                      >
                        {item.qty === 1 ? <Trash2 className="w-3.5 h-3.5 text-rose-400" /> : <Minus className="w-3.5 h-3.5" />}
                      </button>
                      <span className="w-8 text-center text-sm font-mono text-zinc-100 font-medium">{item.qty}</span>
                      <button 
                        onClick={() => updateQty(item.id, 1)}
                        className="w-7 h-7 rounded-md bg-[#18181b] flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-700 active:scale-95 transition-all"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* RIGHT: Customer & Payment (3 cols) */}
        <section className="col-span-3 flex flex-col bg-[#0f0f12]">
          <div className="p-4 border-b border-zinc-800/80 bg-zinc-900/10 h-[73px]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div className="flex-1 flex flex-col justify-center">
                <input 
                  type="text" 
                  placeholder="Walk-in Customer"
                  className="w-full bg-transparent text-zinc-100 text-sm font-medium focus:outline-none placeholder-zinc-500"
                  defaultValue="Murugan Stores"
                />
                <div className="flex items-center gap-2">
                  <span className="text-zinc-500 text-xs font-mono">+91 98765 43210</span>
                  <span className="text-[9px] bg-amber-500/10 text-amber-500 px-1.5 py-0.5 rounded uppercase tracking-wider font-semibold border border-amber-500/20">B2B</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 p-5 flex flex-col">
            <div className="space-y-3.5 mb-auto">
              <div className="flex justify-between text-sm">
                <span className="text-zinc-400">Subtotal</span>
                <span className="text-zinc-200 font-mono">₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-zinc-400">GST (18%)</span>
                <span className="text-zinc-200 font-mono">₹{gst.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-zinc-400">Discount (5%)</span>
                <span className="text-emerald-400 font-mono">-₹{discount.toFixed(2)}</span>
              </div>
              <div className="h-px bg-zinc-800/80 my-5"></div>
              <div className="flex flex-col items-end gap-1">
                <span className="text-zinc-400 text-sm font-medium uppercase tracking-wider">Grand Total</span>
                <span className="text-amber-500 text-5xl font-light tracking-tighter font-mono mt-1" style={{ textShadow: '0 0 30px rgba(245,165,36,0.2)' }}>
                  ₹{grandTotal.toFixed(0)}
                </span>
              </div>
            </div>

            <div className="mt-8 space-y-5">
              <div>
                <span className="text-[11px] text-zinc-500 uppercase tracking-widest mb-3 block font-semibold">Payment Mode</span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button 
                    onClick={() => setPaymentMode('UPI')}
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${paymentMode === 'UPI' ? 'bg-amber-500/10 border-amber-500 text-amber-500 shadow-[0_0_15px_rgba(245,165,36,0.1)]' : 'bg-[#18181b] border-zinc-800/80 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-300'}`}
                  >
                    <Smartphone className="w-5 h-5" />
                    <span className="text-sm font-medium">UPI</span>
                  </button>
                  <button 
                    onClick={() => setPaymentMode('Cash')}
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${paymentMode === 'Cash' ? 'bg-amber-500/10 border-amber-500 text-amber-500 shadow-[0_0_15px_rgba(245,165,36,0.1)]' : 'bg-[#18181b] border-zinc-800/80 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-300'}`}
                  >
                    <Banknote className="w-5 h-5" />
                    <span className="text-sm font-medium">Cash</span>
                  </button>
                  <button 
                    onClick={() => setPaymentMode('Card')}
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${paymentMode === 'Card' ? 'bg-amber-500/10 border-amber-500 text-amber-500 shadow-[0_0_15px_rgba(245,165,36,0.1)]' : 'bg-[#18181b] border-zinc-800/80 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-300'}`}
                  >
                    <CreditCard className="w-5 h-5" />
                    <span className="text-sm font-medium">Card</span>
                  </button>
                  <button 
                    onClick={() => setPaymentMode('Split')}
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${paymentMode === 'Split' ? 'bg-amber-500/10 border-amber-500 text-amber-500 shadow-[0_0_15px_rgba(245,165,36,0.1)]' : 'bg-[#18181b] border-zinc-800/80 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-300'}`}
                  >
                    <SplitSquareHorizontal className="w-5 h-5" />
                    <span className="text-sm font-medium">Split</span>
                  </button>
                </div>
              </div>

              <button className="w-full bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-zinc-950 font-bold text-lg py-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-[0_0_20px_rgba(245,165,36,0.3)] hover:shadow-[0_0_30px_rgba(245,165,36,0.4)] active:scale-[0.98]">
                <CheckCircle2 className="w-6 h-6" />
                GENERATE BILL
                <span className="text-xs bg-zinc-950/20 px-2 py-0.5 rounded ml-2 font-mono">F12</span>
              </button>
            </div>
          </div>
        </section>
      </main>
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #27272a;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #3f3f46;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}
