import type { Metadata } from "next";
import Link from "next/link";
import PixelSwitch from "@/app/component/PixelSwitch";
import Policy, { Items } from "@/app/component/site/Policy";

export const metadata: Metadata = { title: "Cookie Policy", description: "What LoadOps AI and its partners save in your browser." };

export default function CookiePolicy() {
  return (
    <Policy
      title={<>Cookie <em>Policy</em></>}
      intro="What is saved in your browser when you use our site, and how to turn it off."
      summary="We save your login in your browser. Meta, the company behind Facebook, uses cookies on our site to measure visits and sign-ups."
      sections={[
        { id: "what", title: "What cookies are", body: <p>Cookies are small files that a website saves in your browser. Browser storage does the same job without a cookie. This page covers both.</p> },
        { id: "ours", title: "What we save", body: (
          <Items>{[
            <><b>Your login.</b> It keeps you signed in. Without it you cannot use the planner.</>,
            <><b>Your Meta Pixel choice.</b> We save your answer if you allow the pixel or turn it off.</>,
            <><b>The country you are visiting from.</b> We use it to know if we must ask before the pixel runs. Your browser removes it when you close the tab.</>,
          ]}</Items>
        ) },
        { id: "others", title: "What other companies save", body: (
          <Items>{[
            <><b>Meta.</b> The Meta Pixel runs on every page, unless you turn it off. If you visit from Canada, it stays off until you allow it. It tells Meta which pages are opened and when an account is created. Meta can use cookies to connect this to your Facebook or Instagram account, and to choose and measure ads.</>,
            <><b>Gumroad.</b> If you buy a plan you go to Gumroad&apos;s website, which has its own cookies.</>,
          ]}</Items>
        ) },
        { id: "off", title: "How to turn them off", body: (
          <>
            <PixelSwitch />
            <Items>{[
              "Block or delete cookies and site data in your browser settings. If you delete site data, you will need to log in again.",
              "Use a browser or add-on that blocks trackers. This stops the Meta Pixel, and the planner still works.",
              <>Choose what Meta does with activity from other websites in your <a href="https://www.facebook.com/adpreferences" target="_blank" rel="noopener noreferrer">Facebook ad settings</a>, or limit ads from many companies at <a href="https://www.aboutads.info/choices" target="_blank" rel="noopener noreferrer">aboutads.info/choices</a>.</>,
            ]}</Items>
          </>
        ) },
        { id: "more", title: "More about your data", body: <p>Our <Link href="/privacy-policy">Privacy Policy</Link> explains what else we collect and who receives it. If we change how we use cookies, we will update this page.</p> },
      ]}
    />
  );
}
