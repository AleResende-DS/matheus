"use client";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
interface FeedbackModalProps {
    open: boolean;
    type: "FEEDBACK" | "SUGGESTION";
    onClose: () => void;
    onBack: () => void;
}
const CONFIG = {
    FEEDBACK: {
        title: "Dar feedback",
        description: "Conte o que você achou do YourBrand. Sua opinião nos ajuda a melhorar.",
        placeholder: "O que você gostou? O que poderia ser melhor?",
        successMessage: "Obrigado pelo feedback!",
    },
    SUGGESTION: {
        title: "Dar sugestão",
        description: "Tem uma ideia de melhoria? Adoramos ouvir sugestões.",
        placeholder: "Descreva sua sugestão...",
        successMessage: "Sugestão enviada! Obrigado.",
    },
};
export function FeedbackModal({ open, type, onClose, onBack }: FeedbackModalProps) {
    const [content, setContent] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const config = CONFIG[type];
    async function handleSubmit() {
        if (!content.trim())
            return;
        setIsSubmitting(true);
        try {
            await api.createFeedback(type, content.trim());
            toast.success(config.successMessage);
            setContent("");
            onClose();
        }
        catch {
            toast.error("Erro ao enviar. Tente novamente.");
        }
        finally {
            setIsSubmitting(false);
        }
    }
    return (<Dialog open={open} onOpenChange={(v) => { if (!v) {
        setContent("");
        onClose();
    } }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => { setContent(""); onBack(); }} aria-label="Voltar">
              <ArrowLeft className="h-4 w-4"/>
            </Button>
            <DialogTitle>{config.title}</DialogTitle>
          </div>
          <DialogDescription>{config.description}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Textarea placeholder={config.placeholder} value={content} onChange={(e) => setContent(e.target.value)} rows={5} maxLength={5000} className="resize-none"/>
          <div className="flex justify-end">
            <Button onClick={handleSubmit} disabled={!content.trim() || isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
              Enviar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>);
}
