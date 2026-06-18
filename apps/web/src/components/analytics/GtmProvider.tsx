"use client";
import { ReactNode } from "react";
import { PageViewTracker } from "@/components/analytics/PageViewTracker";
import { SubscribeTracker } from "@/components/analytics/SubscribeTracker";
export function GtmProvider({ children }: {
    children: ReactNode;
}) {
    return (<>
      <PageViewTracker />
      <SubscribeTracker />
      {children}
    </>);
}
