import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MessageCircle, Clock } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger, } from "@/components/ui/accordion";
export const metadata: Metadata = {
    title: "Central de Ajuda - YourBrand",
    description: "Suporte, perguntas frequentes e canais de atendimento do YourBrand.",
};
const WHATSAPP_NUMBER = "5500000000000";
const SUPPORT_EMAIL = "contato@your-domain.com";
const FAQ_SECTIONS = [
    {
        title: "Sobre o serviço",
        items: [
            {
                question: "O que é o YourBrand?",
                answer: "O YourBrand é uma ferramenta de inteligência artificial para apoio à documentação clínica. Ele transforma áudios de consultas em registros clínicos estruturados, permitindo que o profissional de saúde foque no atendimento ao paciente.",
            },
            {
                question: "O YourBrand é um prontuário eletrônico?",
                answer: "Não. O YourBrand é uma ferramenta de apoio à documentação e não se configura como Prontuário Eletrônico do Paciente (PEP) nem como Sistema de Registro Eletrônico de Saúde (S-RES). Os registros assistenciais oficiais devem ser mantidos no sistema próprio do profissional, conforme legislação vigente e normas do CFM.",
            },
            {
                question: "O YourBrand substitui o médico?",
                answer: "Não. A decisão clínica é sempre do profissional de saúde. Todo conteúdo gerado pela IA deve ser revisado e validado pelo profissional antes de qualquer uso clínico, conforme a Resolução CFM nº 2.454/2026.",
            },
        ],
    },
    {
        title: "Sobre gravação e IA",
        items: [
            {
                question: "Como funciona a gravação da consulta?",
                answer: "O profissional inicia a gravação na Plataforma, conversa normalmente com o paciente, encerra a gravação e a IA transcreve o áudio e gera automaticamente o documento clínico estruturado.",
            },
            {
                question: "O áudio fica armazenado?",
                answer: "Não. O áudio é excluído imediatamente após a transcrição ser concluída. Nenhuma gravação de voz permanece armazenada na Plataforma.",
            },
            {
                question: "A IA pode errar?",
                answer: "Sim. A IA é uma ferramenta de apoio e pode gerar imprecisões ou informações incorretas. Por isso, é obrigatório que todo conteúdo gerado seja revisado pelo profissional de saúde antes de qualquer uso clínico.",
            },
            {
                question: "Meus dados de paciente são usados para treinar a IA?",
                answer: "Não. O YourBrand não utiliza dados clínicos de pacientes para treinamento ou aprimoramento de modelos de inteligência artificial.",
            },
        ],
    },
    {
        title: "Sobre conta e pagamento",
        items: [
            {
                question: "Como cancelo minha assinatura?",
                answer: "Você pode cancelar nas configurações da sua conta ou enviando um email para contato@your-domain.com. A solicitação deve ser feita até 1 dia antes da data da próxima cobrança.",
            },
            {
                question: "Posso exportar meus dados?",
                answer: "Sim. Ao solicitar o encerramento da conta, você terá 30 dias para exportar seus dados antes da exclusão.",
            },
            {
                question: "Como recupero minha senha?",
                answer: 'Na tela de login, clique em "Esqueci minha senha" e siga as instruções enviadas por email.',
            },
            {
                question: "Quais formas de pagamento são aceitas?",
                answer: "Aceitamos cartão de crédito. O pagamento é processado de forma segura por um provedor terceiro especializado — o YourBrand não armazena dados financeiros.",
            },
        ],
    },
    {
        title: "Sobre privacidade e segurança",
        items: [
            {
                question: "Meus dados estão seguros?",
                answer: "Sim. Utilizamos criptografia em trânsito (TLS) e em repouso para dados sensíveis, controles de acesso baseados em função e trilhas de auditoria para acessos sensíveis.",
            },
            {
                question: "Quais permissões o app iOS usa e por quê?",
                answer: "Microfone: para transcrever consultas médicas. Câmera: para fotografar exames e documentos. Biblioteca de fotos: para selecionar imagens de exames da galeria. Cada permissão é solicitada apenas quando necessária.",
            },
            {
                question: "Como exerço meus direitos previstos na LGPD?",
                answer: "Envie um email para contato@your-domain.com descrevendo sua solicitação. Responderemos em até 15 dias úteis, conforme previsto na LGPD.",
            },
            {
                question: "Onde meus dados são armazenados?",
                answer: "Em servidores localizados no Brasil e em outros países que proporcionam grau de proteção adequado ao previsto na LGPD.",
            },
        ],
    },
];
export default function SupportPage() {
    return (<main className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-6 py-12 space-y-10">
        
        <header className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">
            Central de Ajuda
          </h1>
          <p className="text-muted-foreground">
            Como podemos te ajudar?
          </p>
        </header>

        
        <div className="grid gap-4 sm:grid-cols-2">
          <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className="flex items-start gap-4 rounded-lg border p-4 transition-colors hover:bg-muted/50">
            <MessageCircle className="h-6 w-6 text-green-600 shrink-0 mt-0.5"/>
            <div>
              <p className="font-medium">WhatsApp</p>
              <p className="text-sm text-muted-foreground">
                (00) 00000-0000
              </p>
              <p className="text-sm text-muted-foreground">
                Falar com o suporte
              </p>
            </div>
          </a>

          <a href={`mailto:${SUPPORT_EMAIL}`} className="flex items-start gap-4 rounded-lg border p-4 transition-colors hover:bg-muted/50">
            <Mail className="h-6 w-6 text-primary shrink-0 mt-0.5"/>
            <div>
              <p className="font-medium">Email</p>
              <p className="text-sm text-muted-foreground">{SUPPORT_EMAIL}</p>
              <p className="text-sm text-muted-foreground">Envie um email</p>
            </div>
          </a>
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4 shrink-0"/>
          <span>Atendimento: Seg-Sex, 9h às 18h (horário de Brasília)</span>
        </div>

        
        <div className="space-y-6">
          <h2 className="text-xl font-semibold">Perguntas frequentes</h2>

          {FAQ_SECTIONS.map((section) => (<div key={section.title} className="space-y-2">
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                {section.title}
              </h3>
              <Accordion type="multiple" className="w-full">
                {section.items.map((item, index) => (<AccordionItem key={index} value={`${section.title}-${index}`}>
                    <AccordionTrigger className="text-left text-sm">
                      {item.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-sm text-muted-foreground leading-6">
                      {item.answer}
                    </AccordionContent>
                  </AccordionItem>))}
              </Accordion>
            </div>))}
        </div>

        
        <footer className="pt-6 border-t space-y-4">
          <div className="flex items-center justify-between text-sm">
            <Link className="text-primary hover:underline" href="/privacy">
              Política de Privacidade
            </Link>
            <Link className="text-primary hover:underline" href="/terms">
              Termos de Uso
            </Link>
          </div>
          <p className="text-xs text-muted-foreground text-center">
            YourBrand — Assistente Médico com IA
          </p>
        </footer>
      </div>
    </main>);
}
