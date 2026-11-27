import React from 'react';
import { Wallet, ShieldCheck, GitFork, Hourglass } from 'lucide-react';
import { formatINR } from '../data/mockTransactions';

export default function SummaryCardsGrid({ transactions }) {
  const totalCount = transactions?.length || 0;

  let totalVolume = 0;
  let completedAmount = 0;
  let completedCount = 0;
  let partialAmount = 0;
  let partialCount = 0;
  let pendingAmount = 0;
  let pendingCount = 0;

  transactions?.forEach(tx => {
    const amt = parseFloat(tx.amount) || 0;
    const paid = parseFloat(tx.amountPaid) || 0;
    const st = tx.status?.toLowerCase() || "";

    totalVolume += amt;

    if (st === "completed" || st === "success") {
      completedAmount += amt;
      completedCount++;
    } else if (st.includes("partial")) {
      partialAmount += paid; // Amount already collected on partial invoices
      if (paid > 0) partialCount++;
      pendingAmount += (amt - paid); // Remaining amount goes to pending
      if (amt - paid > 0) pendingCount++;
    } else if (st === "pending") {
      pendingAmount += amt;
      pendingCount++;
    }
  });

  const completedPct = totalVolume > 0 ? Math.round((completedAmount / totalVolume) * 100) : 0;
  const partialPct = totalVolume > 0 ? Math.round((partialAmount / totalVolume) * 100) : 0;
  const pendingPct = totalVolume > 0 ? Math.round((pendingAmount / totalVolume) * 100) : 0;

  const cards = [
    {
      title: "Total Volume",
      amount: totalVolume,
      countText: `${totalCount} total ${totalCount === 1 ? 'transaction' : 'transactions'}`,
      badgeText: "100% Share",
      badgeColor: "bg-[#FB1E01]/10 text-[#FB1E01] border-[#FB1E01]/20",
      statusText: "Active sync",
      icon: Wallet,
      iconBg: "bg-[#FB1E01]/10 text-[#FB1E01]"
    },
    {
      title: "Completed Payments",
      amount: completedAmount,
      countText: `${completedCount} completed ${completedCount === 1 ? 'record' : 'records'}`,
      badgeText: `${completedPct}% of volume`,
      badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
      statusText: "Settled",
      icon: ShieldCheck,
      iconBg: "bg-emerald-50 text-emerald-600"
    },
    {
      title: "Partial Payments",
      amount: partialAmount,
      countText: `${partialCount} partial ${partialCount === 1 ? 'record' : 'records'}`,
      badgeText: `${partialPct}% of volume`,
      badgeColor: "bg-purple-50 text-purple-700 border-purple-200",
      statusText: "Split escrow",
      icon: GitFork,
      iconBg: "bg-purple-50 text-purple-600"
    },
    {
      title: "Pending Approvals",
      amount: pendingAmount,
      countText: `${pendingCount} pending ${pendingCount === 1 ? 'record' : 'records'}`,
      badgeText: `${pendingPct}% of volume`,
      badgeColor: "bg-amber-50 text-amber-700 border-amber-200",
      statusText: "In review",
      icon: Hourglass,
      iconBg: "bg-amber-50 text-amber-600"
    }
  ];

  return (
    <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-5">
      {cards.map((card, index) => {
        const IconComponent = card.icon;
        return (
          <div
            key={index}
            className="w-full bg-white border border-slate-200/90 rounded-2xl p-2.5 sm:p-3 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between h-full"
          >
            {/* Top Row: Simple Title + Icon */}
            <div>
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[10px] sm:text-xs font-bold text-slate-700 tracking-tight leading-tight">
                  {card.title}
                </span>
                <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}>
                  <IconComponent className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[1.75]" />
                </div>
              </div>

              {/* Middle Row: Amount + Count Subtitle */}
              <div className="mt-1.5 sm:mt-2">
                <div className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-none">
                  {formatINR(card.amount, false)}
                </div>
                <div className="text-[9px] sm:text-[10px] font-semibold text-slate-500 mt-0.5 truncate">
                  {card.countText}
                </div>
              </div>
            </div>

            {/* Bottom Row: Aligned Badge & Status */}
            <div className="mt-2 sm:mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-medium gap-1">
              <span className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-bold border ${card.badgeColor}`}>
                {card.badgeText}
              </span>
              <span className="text-slate-400 text-[9px] font-semibold hidden sm:block">
                {card.statusText}
              </span>
            </div>
          </div>
        );
      })}
    </section>
  );
}
