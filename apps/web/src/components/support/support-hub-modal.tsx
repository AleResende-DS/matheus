"use client";
import { useState } from "react";
import { Mail, MessageCircle, Lightbulb, ThumbsUp } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FeedbackModal } from "./feedback-modal";
const WHATSAPP_NUMBER = "5500000000000";
const SUPPORT_EMAIL = "contato@your-domain.com";
type View = "hub" | "feedback" | "suggestion";
interface SupportHubModalProps {
    open: boolean;
    onClose: () => void;
}
export function SupportHubModal({ open, onClose }: SupportHubModalProps) {
    const [view, setView] = useState<View>("hub");
    function handleClose() {
        setView("hub");
        onClose();
    }
    function handleBack() {
        setView("hub");
    }
    if (view === "feedback" || view === "suggestion") {
        return (<FeedbackModal key={view} open={open} type={view === "feedback" ? "FEEDBACK" : "SUGGESTION"} onClose={handleClose} onBack={handleBack}/>);
    }
    return (<Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Ajuda e suporte</DialogTitle>
          <DialogDescription>
            Como podemos te ajudar?
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <Button variant="outline" className="justify-start gap-3 h-auto py-3 px-4" asChild>
            <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="h-5 w-5 text-green-600 shrink-0"/>
              <div className="text-left">
                <p className="font-medium">Falar com o suporte</p>
                <p className="text-xs text-muted-foreground">Atendimento via WhatsApp</p>
              </div>
            </a>
          </Button>

          <Button variant="outline" className="justify-start gap-3 h-auto py-3 px-4" onClick={() => setView("feedback")}>
            <ThumbsUp className="h-5 w-5 text-blue-500 shrink-0"/>
            <div className="text-left">
              <p className="font-medium">Dar feedback</p>
              <p className="text-xs text-muted-foreground">Compartilhe sua experiência</p>
            </div>
          </Button>

          <Button variant="outline" className="justify-start gap-3 h-auto py-3 px-4" onClick={() => setView("suggestion")}>
            <Lightbulb className="h-5 w-5 text-yellow-500 shrink-0"/>
            <div className="text-left">
              <p className="font-medium">Dar sugestão</p>
              <p className="text-xs text-muted-foreground">Tem uma ideia? Conta pra gente</p>
            </div>
          </Button>

          <Button variant="outline" className="justify-start gap-3 h-auto py-3 px-4" asChild>
            <a href={`mailto:${SUPPORT_EMAIL}`}>
              <Mail className="h-5 w-5 text-muted-foreground shrink-0"/>
              <div className="text-left">
                <p className="font-medium">{SUPPORT_EMAIL}</p>
                <p className="text-xs text-muted-foreground">Envie um email</p>
              </div>
            </a>
          </Button>
        </div>
      </DialogContent>
    </Dialog>);
}
