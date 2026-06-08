export function simulateInvestment(
  initialAmountStr: string,
  monthlyDepositStr: string,
  interestRateStr: string,
  periodStr: string,
  rateType: "MONTHLY" | "YEARLY",
  periodType: "MONTHS" | "YEARS"
) {
  
  const p = parseFloat(initialAmountStr.replace(/\./g, "").replace(",", ".")) || 0;
  const pmt = parseFloat(monthlyDepositStr.replace(/\./g, "").replace(",", ".")) || 0;
  const r = parseFloat(interestRateStr.replace(",", ".")) / 100 || 0;
  const t = parseInt(periodStr, 10) || 0;

  if (t === 0) return null; 

  
  const i = rateType === "YEARLY" ? Math.pow(1 + r, 1 / 12) - 1 : r;
  const n = periodType === "YEARS" ? t * 12 : t;

  let totalAmount = 0;
  if (i === 0) {
    totalAmount = p + (pmt * n);
  } else {
    totalAmount = p * Math.pow(1 + i, n) + pmt * ((Math.pow(1 + i, n) - 1) / i);
  }

  const totalInvested = p + (pmt * n);
  const totalInterest = totalAmount - totalInvested;

  return {
    total: totalAmount,
    invested: totalInvested,
    interest: totalInterest > 0 ? totalInterest : 0
  };
}