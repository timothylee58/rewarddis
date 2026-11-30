import type { Metadata } from "next";
import { Discovery } from "@/components/discovery";

export const metadata: Metadata = {
  title: "Find your reward — RewardDis",
  description:
    "Choose an occasion, an SGD or MYR item budget and your preferences to find a reward in the demo collection.",
};

export default function DiscoverPage() {
  return <Discovery />;
}
