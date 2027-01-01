import type { Metadata } from "next";
import Link from "next/link";
import Policy, { Items, Support } from "@/app/component/site/Policy";
import { CANADA_OPEN } from "@/app/lib/countries";
import { PAID_TRIPS_DAYS, PAID_TRIPS_PER_DAY, PLANS, REFUND_DAYS, SOLO_TRUCK_CHANGE_DAYS, SOLO_TRUCK_CHANGES, TRIAL_DAYS, TRIAL_TRIPS } from "@/app/lib/plans";

export const metadata: Metadata = { title: "Terms of Service", description: "The rules for using the LoadOps AI route planner." };

export default function TermsOfService() {
  return (
    <Policy
      title={<>Terms of <em>Service</em></>}
      intro="The agreement between you and us when you use the route planner."
      summary="The planner gives estimates to help you choose and plan a load. It is not a truck GPS. You decide which loads to take and how to drive safely and legally. These terms also limit what we owe you and say how disputes are settled, so please read them."
      sections={[
        { id: "agreement", title: "This agreement", body: <p>These terms are between you and LoadOps AI (&quot;we&quot;). You can reach us at <Support />. By creating an account or using the planner, you agree to them. If you do not agree, please do not use it. If you use it for a company, you confirm that you may agree for that company.</p> },
        { id: "who", title: "Who can use it", body: <p>You must be 18 or older and able to make a binding agreement. The planner is made for trucking in the United States{CANADA_OPEN && " and Canada"}. Give us a correct email address, keep your password private, and tell us if someone else uses your account.</p> },
        { id: "planner", title: "What the planner does", body: (
          <>
            <p>You enter a load and your truck costs. The planner shows the route, miles, weather, traffic at pickup, stops, fuel cost, estimated profit and short advice written by AI.</p>
            <p>LoadOps AI is not a load board, freight broker, carrier, dispatcher, or tax or legal adviser. We take no part in any load you accept.</p>
          </>
        ) },
        { id: "check", title: "What you must check yourself", body: (
          <Items>{[
            <><b>The road.</b> Routes use the truck size you enter, or a common size where you enter none, or a car if you drive a van. We do not check the size you enter or the weight on each axle, and road limits can be missing or out of date. Drive with a truck GPS, and follow road signs and permits.</>,
            <><b>Your hours.</b> Break notes are simple reminders. They do not replace your logbook or the hours of service rules.</>,
            <><b>The money.</b> {CANADA_OPEN && "Amounts are in the currency of the country you choose, and we never change one currency to another. Plans are paid in US dollars. "}Fuel cost and profit come from the numbers you enter and the miles we find. You type in tolls yourself. Your real result can be different.</>,
            <><b>Stops, weather and traffic.</b> These come from other companies and can be wrong or out of date. Check that a stop is open and that your truck can park there.</>,
            <><b>AI advice.</b> AI can make mistakes. Use your own judgment.</>,
          ]}</Items>
        ) },
        { id: "plans", title: "Trial, plans and payment", body: (
          <>
            <Items>{[
              <><b>Free trial.</b> New accounts can plan {TRIAL_TRIPS} trips free in the first {TRIAL_DAYS} days. We do not ask for a card, and the trial does not turn into a paid plan by itself. It includes everything in the Fleet plan except advice written by AI. We also limit how many free trips all new accounts can plan in one day, so on a busy day you may need to come back the next day.</>,
              <><b>Plans.</b> Solo is for one truck. You can change that truck {SOLO_TRUCK_CHANGES} times in {SOLO_TRUCK_CHANGE_DAYS} days. Fleet and dispatcher is for up to 5 trucks and adds truck and load comparing, trip history, a weekly report and driver messages. Solo can plan {PLANS[0].tripsPerMonth} trips and Fleet {PLANS[1].tripsPerMonth} trips in any {PAID_TRIPS_DAYS} days, and at most {PAID_TRIPS_PER_DAY} in one day. To keep the service running, we also limit how many trips the whole site can plan in one day. Prices are on the <Link href="/pricing">pricing page</Link>.</>,
              <><b>Payment.</b> Gumroad sells the plans and takes the payment under its own <a href="https://gumroad.com/terms" target="_blank" rel="noopener noreferrer">terms</a>. Pay with the same email you use to log in, so your plan switches on.</>,
              <><b>Renewal.</b> Plans renew by themselves each month or each year until you cancel. If a payment fails, we may stop paid access.</>,
              <><b>Cancelling.</b> Cancel at any time from your Gumroad receipt, or email us. You keep the planner until the end of the time you paid for.</>,
              <><b>Refunds.</b> You can get a full refund within {REFUND_DAYS} days of your first payment. Our <Link href="/refund-policy">Refund Policy</Link> is part of these terms.</>,
              <><b>Price changes.</b> We will email you at least 30 days before your price goes up.</>,
            ]}</Items>
          </>
        ) },
        { id: "rules", title: "Fair use", body: (
          <>
            <p>Please do not:</p>
            <Items>{[
              "Share, sell or rent your account, or use it for more trucks than your plan covers.",
              "Open new accounts to get more free trials.",
              "Copy data from the planner with bots or other automatic tools.",
              "Try to break in, get around limits, or slow the service down.",
              "Use the planner to break the law.",
            ]}</Items>
          </>
        ) },
        { id: "others", title: "Maps and other services", body: <p>Routes, stops and traffic come from TomTom: © TomTom. All rights reserved. © OpenStreetMap contributors. The maps come from OpenFreeMap: © OpenMapTiles, data from OpenStreetMap. You may use them only inside LoadOps AI for your own trips, and not copy or resell them. Weather comes from the National Weather Service and, for places in Canada, from Environment and Climate Change Canada. Data Source: Environment and Climate Change Canada, used under its <a href="https://eccc-msc.github.io/open-data/licence/readme_en" target="_blank" rel="noopener noreferrer">licence</a>. They do not endorse LoadOps AI. Trip advice comes from OpenAI. If one of them stops working, part of your plan may be missing.</p> },
        { id: "tomtom", title: "Rules for TomTom data", body: (
          <>
            <p>TomTom lets us show you its routes, stops and traffic only if you agree to these rules, which follow <a href="https://www.tomtom.com/thirdpartyproductterms/" target="_blank" rel="noopener noreferrer">TomTom&apos;s product terms</a>. By using the planner you agree that:</p>
            <Items>{[
              "You use TomTom data only for your own business or personal trips. You will not sell it, pass it on to others as a product, or let others use it as a service.",
              "You will not copy it, except to use your own trip plan, or remove or hide its copyright notices.",
              "You will not use it to build a map database, or to give out competitive information about TomTom products.",
              "You will not use it for flight or drone navigation, or for systems where a mistake could put health or safety at risk.",
              "It is confidential information of TomTom. If you are a US government user, it comes with limited and restricted rights. A public body must protect it from public disclosure.",
              "TomTom may check that these rules are followed, and may enforce them against you directly.",
            ]}</Items>
            <p>TOMTOM DATA IS PROVIDED &quot;AS IS&quot; WITH ALL FAULTS AND WITHOUT ANY WARRANTY, INCLUDING ACCURACY. AS FAR AS THE LAW ALLOWS, TOMTOM AND ITS SUPPLIERS ARE NOT LIABLE TO YOU FOR ANY DAMAGES, DIRECT OR INDIRECT, FROM ITS USE.</p>
          </>
        ) },
        { id: "ownership", title: "Who owns what", body: <p>We own the LoadOps AI name, design and software. You may use the planner for your own trucking work while you have a trial or a plan. The trip details you enter stay yours, and you let us use them to make your plan. If you send us an idea, we may use it without paying you.</p> },
        { id: "ending", title: "Ending your account", body: <p>You can ask us to close your account by emailing <Support />. If you have a paid plan, cancel it on Gumroad too. We may pause or close an account that breaks these terms, is used for fraud, or puts others at risk. The parts of these terms about ownership, our responsibility and disputes continue after your account ends.</p> },
        { id: "warranty", title: "No guarantee", body: <p>THE PLANNER IS PROVIDED &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot;. AS FAR AS THE LAW ALLOWS, WE GIVE NO WARRANTIES, EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NON-INFRINGEMENT. We do not promise that it will always work, have no errors, or make any load profitable.</p> },
        { id: "liability", title: "Limit on what we owe", body: (
          <>
            <p>AS FAR AS THE LAW ALLOWS, WE ARE NOT RESPONSIBLE FOR INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL OR PUNITIVE DAMAGES. This includes lost income or profit, fines, late deliveries, cargo or truck damage, and lost data.</p>
            <p>The most we will owe you for all claims together is the greater of $100 or what you paid for LoadOps AI in the 3 months before the claim. Some places do not allow these limits, so they may not all apply to you.</p>
          </>
        ) },
        { id: "indemnity", title: "Claims caused by your use", body: <p>If someone makes a claim against us because you broke these terms, broke the law, or because of a load you hauled or arranged, you agree to cover our reasonable costs from that claim, including lawyers&apos; fees.</p> },
        { id: "disputes", title: "Law and disputes", body: (
          <>
            <Items>{[
              <><b>Talk first.</b> Email <Support />, and we will both try to solve the problem within 30 days.</>,
              <><b>The law.</b> The law of the place where LoadOps AI is run applies to these terms.</>,
              <><b>Your rights.</b> These terms do not take away rights that the law where you live gives you as a customer. If that law lets you use its protection or go to a court near you, you still can.</>,
            ]}</Items>
          </>
        ) },
        { id: "changes", title: "Changes", body: <p>We may update these terms. We will change the date at the top, and email you about an important change at least 14 days before it starts. If you do not agree, stop using the planner and cancel your plan before that day.</p> },
      ]}
    />
  );
}
