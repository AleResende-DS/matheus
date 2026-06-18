"use client";
import { useState } from "react";
import { AdminTabs } from "./components/admin-tabs";
import { DateRangePicker, getDefaultDateRange } from "./components/date-range-picker";
import { OverviewTab } from "./components/overview-tab";
import { AiUsageTab } from "./components/ai-usage-tab";
import { LeadsTab } from "./components/leads-tab";
import { SettingsTab } from "./components/settings-tab";
export default function AdminPage() {
    const [tab, setTab] = useState("overview");
    const [dateRange, setDateRange] = useState(getDefaultDateRange);
    return (<div className="flex flex-col h-full">
      <div className="flex items-center justify-between border-b px-6 py-4">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-semibold">Admin</h1>
          <span className="text-xs text-muted-foreground font-mono">{process.env.NEXT_PUBLIC_APP_VERSION}</span>
          <AdminTabs value={tab} onChange={setTab}/>
        </div>
        {tab !== "leads" && tab !== "settings" && (<DateRangePicker value={dateRange} onChange={setDateRange}/>)}
      </div>
      <div className="flex-1 overflow-y-auto p-6">
        {tab === "overview" && <OverviewTab startDate={dateRange.startDate} endDate={dateRange.endDate}/>}
        {tab === "ai-usage" && <AiUsageTab startDate={dateRange.startDate} endDate={dateRange.endDate}/>}
        {tab === "leads" && <LeadsTab />}
        {tab === "settings" && <SettingsTab />}
      </div>
    </div>);
}
