"use client";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
interface AdminTabsProps {
    value: string;
    onChange: (value: string) => void;
}
export function AdminTabs({ value, onChange }: AdminTabsProps) {
    return (<Tabs value={value} onValueChange={onChange}>
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="ai-usage">AI Usage</TabsTrigger>
        <TabsTrigger value="leads">Leads</TabsTrigger>
        <TabsTrigger value="settings">Settings</TabsTrigger>
      </TabsList>
    </Tabs>);
}
