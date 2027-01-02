import type { Metadata } from "next";
import Link from "next/link";
import { CANADA_OPEN } from "@/app/lib/countries";
import Policy, { Items, Support } from "@/app/component/site/Policy";

export const metadata: Metadata = { title: "Privacy Policy", description: "What LoadOps AI collects, why, and who receives it." };

const Out = ({ href, children }: { href: string; children: string }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;

export default function PrivacyPolicy() {
  return (
    <Policy
      title={<>Privacy <em>Policy</em></>}
      intro="What we collect, why we need it, and who receives it."
      summary="We do not sell your personal information for money. To plan a trip, we send the trip details to the companies listed below, without your name or email. We also use the Meta Pixel, which tells Meta about visits and sign-ups on our site."
      sections={[
        { id: "who", title: "Who we are", body: <p>LoadOps AI runs loadopsai.co and the route planner, and this policy covers both. For anything about your data, email <Support />.</p> },
        { id: "collect", title: "What we collect", body: (
          <Items>{[
            <><b>Your account.</b> Your email, your password in a scrambled form that we cannot read, {CANADA_OPEN && "the country you choose, "}whether you are a driver, carrier or dispatcher, and when you joined.</>,
            <><b>Your trips.</b> Pickup, delivery, truck type, weight and what the load pays. We use these to make your plan. We save them to your account only when you press Save This Load. We also keep the time of each planned trip and your email, to count free trips and stop misuse. Our server records may hold the pickup and delivery places for a short time.</>,
            <><b>Your trucks.</b> The name, type, size, full weight, fuel use, fuel price and running costs you enter. We save them in your account.</>,
            <><b>Your plan.</b> Which plan you have, when it ends and the Gumroad sale number. We never see or keep your card number.</>,
            <><b>Your messages.</b> Your name, email and message when you write to us.</>,
            <><b>Technical details.</b> Your IP address, browser and the pages you open, which reach our hosting company and the services that load on our pages.</>,
          ]}</Items>
        ) },
        { id: "use", title: "Why we use it", body: (
          <Items>{[
            "To plan your trip and show your costs and profit.",
            "To run your account, your free trial and your plan.",
            "To answer you, and to email you about your account.",
            "To measure visits and sign-ups, and the ads that bring people here.",
            "To keep the site safe, fix faults and follow the law.",
          ]}</Items>
        ) },
        { id: "share", title: "Who receives it", body: (
          <>
            <Items>{[
              <><b>Google</b> provides our fonts. They load straight from Google, so Google receives your IP address. See the <Out href="https://policies.google.com/privacy">Google Privacy Policy</Out>.</>,
              <><b>OpenAI</b> receives the truck type and weight, and the pickup, delivery and weather when they matter for the load. It uses them to write short advice about your truck and load.</>,
              <><b>The National Weather Service</b>, part of the US government, receives the pickup and delivery points on the map to find the weather. It does not receive your name, email or load from us.</>,
              <><b>Environment and Climate Change Canada</b>, part of the Canadian government, receives the same points, without your name, email or load, when a place is outside the area the National Weather Service covers.</>,
              <><b>TomTom</b> receives your pickup, delivery, truck size and route to find the miles, stops and traffic. It does not receive your name or email from us.</>,
              <><b>OpenFreeMap</b> sends the maps on our home page and in the planner straight to your browser, so it sees your IP address and which part of the map you look at. It does not receive your name, email or load from us.</>,
              <><b>Supabase</b> stores accounts, saved trucks, saved loads and plans.</>,
              <><b>Netlify</b> hosts the website and keeps its server records.</>,
              <><b>Gumroad</b> takes payments. It tells us the email you paid with and which plan you bought. We give it your login email to fill in the payment page and to look for your payment.</>,
              <><b>Resend</b> delivers our account emails, such as sign-up and password links, and messages from our contact form.</>,
              <><b>Meta</b> receives page visits and sign-ups through the Meta Pixel, with your IP address and browser details. Meta can connect these to your Facebook or Instagram account and use them for ads.</>,
            ]}</Items>
            <p>We may also share information when the law requires it, to stop fraud or protect people, or if the business is sold. If it is sold, we will tell you.</p>
          </>
        ) },
        { id: "ai", title: "How we use AI", body: <p>AI writes the short advice about your truck and load on your trip plan. It does not work out your miles, stops, times, costs or profit, and it does not make decisions about you. Please do not type private details into the pickup or delivery boxes.</p> },
        { id: "cookies", title: "Cookies and the Meta Pixel", body: <p>Our <Link href="/cookie-policy">Cookie Policy</Link> lists what is saved in your browser and how to turn it off. Some US states count the use of the Meta Pixel as sharing personal information for ads. If you visit from Canada, the pixel stays off until you allow it. Anyone can turn it off on the Cookie Policy page, and limit how Meta uses it in the ad settings linked there.</p> },
        { id: "keep", title: "How long we keep it", body: (
          <Items>{[
            "We keep your account, trucks, saved loads and plan while your account is open. You can delete a saved load yourself at any time.",
            "When you ask us to delete your account, we delete your data within 30 days, except payment records we must keep by law.",
            "We keep support messages for as long as we need them to help you.",
          ]}</Items>
        ) },
        { id: "before", title: "If you used our earlier load board", body: <p>LoadOps AI used to offer a load board, profiles, documents, chat and calls. These are switched off. We may still hold what you added to them. We do not use it for the route planner. Email <Support /> to get a copy or have it deleted.</p> },
        { id: "rights", title: "Your choices", body: <p>You can ask for a copy of your data, ask us to correct it, or ask us to delete it. Email <Support /> from the address on your account. We will answer within 30 days, and we may need to check that it is you. Asking will not change your price or service. The law where you live may give you more rights.</p> },
        { id: "safe", title: "Keeping it safe", body: <p>Data travels between your browser and our site in encrypted form. No website is completely safe, so use a password you do not use anywhere else. Tell us right away if you think someone has used your account.</p> },
        { id: "where", title: "Where it is kept", body: <p>LoadOps AI is made for trucking in the United States{CANADA_OPEN && " and Canada"}. The companies above may handle data in the United States and other countries{CANADA_OPEN && ", so it may be kept outside the country you live in and fall under the laws there"}.</p> },
        { id: "children", title: "Children", body: <p>You must be 18 or older to use LoadOps AI. We do not knowingly collect information from anyone younger. If you think we have, tell us and we will delete it.</p> },
        { id: "changes", title: "Changes", body: <p>If we change this policy, we will update the date at the top. We will email you about an important change at least 14 days before it starts.</p> },
      ]}
    />
  );
}
