export interface TripCosts {
  rate: number;
  loadedMiles: number;
  emptyMiles: number;
  mpg: number;
  fuelPrice: number;
  tolls: number;
  otherPerMile: number;
}

export interface TripProfit {
  totalMiles: number;
  fuel: number;
  tolls: number;
  other: number;
  totalCost: number;
  profit: number;
  profitPerMile: number;
}

/** Returns null until there are miles and a miles-per-gallon figure to work with. */
export function calcProfit(t: TripCosts): TripProfit | null {
  const totalMiles = t.loadedMiles + t.emptyMiles;
  if (!(totalMiles > 0) || !(t.mpg > 0)) return null;
  const fuel = Math.round((totalMiles / t.mpg) * t.fuelPrice);
  const tolls = Math.round(t.tolls);
  const other = Math.round(totalMiles * t.otherPerMile);
  const totalCost = fuel + tolls + other;
  const profit = Math.round(t.rate) - totalCost;
  return { totalMiles, fuel, tolls, other, totalCost, profit, profitPerMile: profit / totalMiles };
}

export const toNumber = (value: string) => Math.max(0, parseFloat(value) || 0);

export const usd = (n: number) => `${n < 0 ? "-" : ""}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;

export const usdPerMile = (n: number) => `${n < 0 ? "-" : ""}$${Math.abs(n).toFixed(2)}`;
