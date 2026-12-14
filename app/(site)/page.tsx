import type { Metadata } from "next";
import { Hero } from "@/components/home/hero";
import { TrustStats } from "@/components/home/trust";
import { HowItWorks } from "@/components/home/how";
import { CustomerPlatform } from "@/components/home/customer";
import { RestaurantSaaS } from "@/components/home/restaurant";
import { GrowthProgram } from "@/components/home/growth";
import { Verified } from "@/components/home/verified";
import { CloudKitchen, DeliveryBlurb } from "@/components/home/delivery";
import { Riders } from "@/components/home/riders";
import { Corporate } from "@/components/home/corporate";
import { AiAssistant } from "@/components/home/ai";
import { Loyalty } from "@/components/home/loyalty";
import { QrOrdering, Testimonials, Cities, FinalCta, FaqAccordion } from "@/components/home/closing";

export const metadata: Metadata = {
  title: "Foodailo — More Than Food Delivery. Order Food. Grow Restaurants.",
  description:
    "Foodailo connects customers, restaurants, cloud kitchens and delivery partners through one intelligent food ecosystem built for Nepal.",
};

export default function HomePage() {
  return (
    <>
      <Hero />
      <TrustStats />
      <HowItWorks />
      <CustomerPlatform />
      <RestaurantSaaS />
      <GrowthProgram />
      <Verified />
      <CloudKitchen />
      <DeliveryBlurb />
      <Riders />
      <Corporate />
      <AiAssistant />
      <Loyalty />
      <QrOrdering />
      <Testimonials />
      <Cities />
      <div className="section-pad" id="faq">
        <div className="container-x">
          <div className="mx-auto mb-10 max-w-3xl text-center">
            <p className="eyebrow mb-3">Questions</p>
            <h2 className="h-display text-3xl sm:text-4xl">Frequently Asked Questions</h2>
          </div>
          <FaqAccordion />
        </div>
      </div>
      <FinalCta />
    </>
  );
}