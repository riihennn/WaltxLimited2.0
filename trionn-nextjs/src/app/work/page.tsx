import type { Metadata } from "next";
import WorkClient from "@/components/work/WorkClient";

export const metadata: Metadata = {
  title: "Platforms & Products | WaltX Limited — UAE Leisure",
  description:
    "Explore WaltX Limited's six UAE leisure platforms: Yacht Guide UAE, Dubai Brunches, Rave Dubai, Habibi Guide, Abu Dhabi Nightlife, and Dubai VIP Booking.",
};

export default function WorkPage() {
  return <WorkClient />;
}
