/** The trips and truck costs behind the figures on the home page. */
export const SAMPLE_TRUCK = { mpg: 6.5, fuelPrice: 3.75, otherPerMile: 0.95 };

export type SampleTrip = { from: string; to: string; rate: number; loadedMiles: number; emptyMiles: number; tolls: number };

export const SAMPLE_TRIPS: SampleTrip[] = [
  { from: "Dallas, TX", to: "Atlanta, GA", rate: 2150, loadedMiles: 780, emptyMiles: 60, tolls: 25 },
  { from: "Chicago, IL", to: "Denver, CO", rate: 1750, loadedMiles: 1005, emptyMiles: 180, tolls: 25 },
  { from: "Los Angeles, CA", to: "Phoenix, AZ", rate: 1100, loadedMiles: 375, emptyMiles: 40, tolls: 0 },
];
