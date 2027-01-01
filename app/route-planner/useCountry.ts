import { createContext, useContext } from "react";
import { US } from "@/app/lib/countries";

/** The country of the account, for every part of the planner. */
export const CountryContext = createContext(US);
export const useCountry = () => useContext(CountryContext);
