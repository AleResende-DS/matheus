"use client";
import { Fragment } from "react";
import { Ban, Calendar, Clock, Eye, FileText, Loader2, Play, Star, MessageCircleMore } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
export interface ConsultationListItem {
    id: string;
    title?: string | null;
    createdAt: string;
    startedAt?: string | null;
    completedAt?: string | null;
    documentsCount?: number;
    isFavorite?: boolean;
    securityIgnored?: boolean;
}
function formatTime(date: Date): string {
    return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}
function formatDurationMs(ms: number): string {
    const safe = Math.max(0, Math.floor(ms / 1000));
    const minutes = Math.floor(safe / 60);
    const seconds = safe % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
export function ConsultationCard({ consultation, isActionLoading, isFavoriteLoading, isIgnoreLoading, showIgnoreButton, onOpen, onAction, onToggleFavorite, onIgnore, }: {
    consultation: ConsultationListItem;
    isActionLoading?: boolean;
    isFavoriteLoading?: boolean;
    isIgnoreLoading?: boolean;
    showIgnoreButton?: boolean;
    onOpen: (consultation: ConsultationListItem) => void;
    onAction: (consultation: ConsultationListItem) => void;
    onToggleFavorite: (consultation: ConsultationListItem) => void;
    onIgnore?: (consultation: ConsultationListItem) => void;
}) {
    const patientName = consultation.title || "Consulta";
    const scheduledAt = consultation.createdAt ? new Date(consultation.createdAt) : null;
    const startedAt = consultation.startedAt ? new Date(consultation.startedAt) : null;
    const completedAt = consultation.completedAt ? new Date(consultation.completedAt) : null;
    const documentsCount = Number(consultation.documentsCount || 0);
    const isFavorite = Boolean(consultation.isFavorite);
    const isCompleted = Boolean(completedAt);
    const durationMs = startedAt && !isCompleted
        ? Date.now() - startedAt.getTime()
        : startedAt && completedAt
            ? completedAt.getTime() - startedAt.getTime()
            : null;
    const duration = durationMs && durationMs > 0 ? formatDurationMs(durationMs) : null;
    const isViewOnly = isCompleted;
    const primaryLabel = isViewOnly ? "Ver consulta" : startedAt ? "Continuar" : "Iniciar";
    const infoItems: Array<{
        key: string;
        label: string;
        node: React.ReactNode;
    }> = [
        ...(scheduledAt
            ? [
                {
                    key: "scheduledAt",
                    label: "Horário agendado",
                    node: (<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4"/>
                <span>{formatTime(scheduledAt)}</span>
              </div>),
                },
            ]
            : []),
        ...(startedAt
            ? [
                {
                    key: "startedAt",
                    label: "Horário de início",
                    node: (<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Clock className="h-4 w-4"/>
                <span>{formatTime(startedAt)}</span>
              </div>),
                },
            ]
            : []),
        ...(duration
            ? [
                {
                    key: "duration",
                    label: "Duração da consulta",
                    node: (<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <MessageCircleMore className="h-4 w-4"/>
                <span className="tabular-nums">{duration}</span>
              </div>),
                },
            ]
            : []),
        ...(documentsCount > 0
            ? [
                {
                    key: "documents",
                    label: "Quantidade de documentos gerados",
                    node: (<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <FileText className="h-4 w-4"/>
                <span>{documentsCount}</span>
              </div>),
                },
            ]
            : []),
    ];
    return (<TooltipProvider>
      <Card className="cursor-pointer rounded-xl border bg-card shadow-sm transition-colors hover:bg-muted/30" onClick={() => onOpen(consultation)}>
        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-base font-semibold">{patientName}</div>
              <div className="mt-2 flex flex-wrap items-center">
                {infoItems.map((item, idx) => (<Fragment key={item.key}>
                    {idx > 0 ? <div className="mx-2 h-4 w-px bg-border"/> : null}
                    <Tooltip>
                      <TooltipTrigger asChild>{item.node}</TooltipTrigger>
                      <TooltipContent>{item.label}</TooltipContent>
                    </Tooltip>
                  </Fragment>))}
              </div>
            </div>

          <div className="flex shrink-0 items-center gap-1">
            {showIgnoreButton && onIgnore && (<Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" disabled={isIgnoreLoading} aria-label="Ignorar no cálculo de segurança" onClick={(e) => {
                e.stopPropagation();
                onIgnore(consultation);
            }}>
                    {isIgnoreLoading ? (<Loader2 className="h-4 w-4 animate-spin"/>) : (<Ban className="h-4 w-4"/>)}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Ignorar no cálculo de segurança jurídica</TooltipContent>
              </Tooltip>)}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" disabled={isFavoriteLoading} aria-label={isFavorite ? "Desfavoritar" : "Favoritar"} onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(consultation);
        }}>
                  {isFavoriteLoading ? (<Loader2 className="h-4 w-4 animate-spin"/>) : (<Star className={isFavorite ? "h-4 w-4 fill-warning text-warning" : "h-4 w-4"}/>)}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{isFavorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" disabled={isActionLoading} aria-label={primaryLabel} onClick={(e) => {
            e.stopPropagation();
            onAction(consultation);
        }}>
                  {isActionLoading ? (<Loader2 className="h-4 w-4 animate-spin"/>) : isViewOnly ? (<Eye className="h-4 w-4"/>) : (<Play className="h-4 w-4"/>)}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{primaryLabel}</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>
    </Card>
  </TooltipProvider>);
}
