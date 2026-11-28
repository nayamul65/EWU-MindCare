import { getSchedulingRules } from "@/lib/activity";
import { CounselorAvailabilityClient } from "@/components/counselor/availability-client";

export const dynamic = "force-dynamic";

export default async function CounselorAvailabilityPage() {
  const rules = await getSchedulingRules();
  return <CounselorAvailabilityClient defaultDurationMinutes={rules.defaultDurationMinutes} />;
}
