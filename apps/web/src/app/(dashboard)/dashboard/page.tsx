import { DashboardClient } from "./dashboard-client";
export const dynamic = "force-dynamic";
export default function DashboardPage() {
    const timeSavedPercent = Number(process.env.ANALYTICS_TIME_SAVED_PERCENT ?? 25) / 100;
    return <DashboardClient timeSavedPercent={timeSavedPercent}/>;
}
