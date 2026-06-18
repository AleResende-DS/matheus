import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = {
    title: "Termos de Uso - YourBrand",
    description: "Termos de Uso do YourBrand para profissionais de saúde.",
};
const TOC = [
    { id: "identificacao", label: "1. Identificação e aceitação" },
    { id: "definicoes", label: "2. Definições" },
    { id: "servico", label: "3. O que o YourBrand é — e o que não é" },
    { id: "elegibilidade", label: "4. Elegibilidade" },
    { id: "cadastro", label: "5. Cadastro, conta e credenciais" },
    { id: "planos", label: "6. Planos e assinatura" },
    { id: "pagamento", label: "7. Pagamento" },
    { id: "cancelamento", label: "8. Cancelamento" },
    { id: "cancelamento-anual", label: "9. Cancelamento de plano anual" },
    { id: "uso", label: "10. Uso permitido e proibido" },
    { id: "funcionalidades", label: "11. Funcionalidades da Plataforma" },
    { id: "ia", label: "12. Inteligência artificial" },
    { id: "responsabilidade-clinica", label: "13. Responsabilidade clínica e CFM" },
    { id: "dados-pacientes", label: "14. Proteção de dados dos pacientes" },
    { id: "conteudo", label: "15. Conteúdo do usuário e propriedade" },
    { id: "disponibilidade", label: "16. Disponibilidade e manutenção" },
    { id: "suspensao", label: "17. Suspensão e cancelamento pelo YourBrand" },
    { id: "encerramento", label: "18. Encerramento pelo usuário" },
    { id: "propriedade-intelectual", label: "19. Propriedade intelectual" },
    { id: "limitacao", label: "20. Limitação de responsabilidade" },
    { id: "indenizacao", label: "21. Indenização" },
    { id: "disposicoes", label: "22. Disposições gerais" },
];
export default function TermsPage() {
    return (<main className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-6 py-12 space-y-8">
        <header className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">
            Termos de Uso
          </h1>
          <p className="text-sm text-muted-foreground">
            Última atualização: 10/04/2026
          </p>
        </header>

        
        <nav className="rounded-lg border bg-muted/40 p-4">
          <p className="text-sm font-medium mb-2">Índice</p>
          <ol className="columns-1 sm:columns-2 gap-x-6 text-sm space-y-1">
            {TOC.map((item) => (<li key={item.id}>
                <a href={`#${item.id}`} className="text-primary hover:underline">
                  {item.label}
                </a>
              </li>))}
          </ol>
        </nav>

        <section className="space-y-6 text-sm leading-6 text-foreground">
          
          <h2 id="identificacao" className="text-base font-semibold pt-4">
            1. Identificação e aceitação
          </h2>
          <p>
            Nós do YourBrand, operado por [RAZÃO SOCIAL], inscrito no
            CNPJ sob o nº 00.000.000/0001-00, com sede em [ENDEREÇO]
            (&quot;YourBrand&quot;, &quot;Nós&quot;), somos uma empresa
            de tecnologia voltada ao desenvolvimento de soluções para
            profissionais de saúde.
          </p>
          <p>
            Estes Termos de Uso (&quot;Termos&quot;) foram elaborados em
            conformidade com a Lei nº 12.965/2014 — Marco Civil da Internet, a
            Lei nº 13.709/2018 — LGPD e a Resolução CFM nº 2.454/2026. Ao
            acessar ou utilizar a Plataforma, Você declara ter lido,
            compreendido e concordado integralmente com estes Termos e com a
            nossa{" "}
            <Link href="/privacy" className="text-primary hover:underline">
              Política de Privacidade
            </Link>
            .
          </p>

          
          <h2 id="definicoes" className="text-base font-semibold pt-4">
            2. Definições
          </h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <span className="font-medium">Plataforma</span>: o software
              YourBrand, acessível via web e aplicativo móvel.
            </li>
            <li>
              <span className="font-medium">Usuário/Você</span>: profissional
              de saúde ou pessoa autorizada que utiliza a Plataforma.
            </li>
            <li>
              <span className="font-medium">Cliente</span>: profissional de
              saúde que contrata e utiliza a Plataforma.
            </li>
            <li>
              <span className="font-medium">Paciente</span>: pessoa natural
              cujos dados são inseridos na Plataforma pelo Cliente.
            </li>
            <li>
              <span className="font-medium">Conta</span>: cadastro pessoal e
              intransferível do Usuário na Plataforma.
            </li>
            <li>
              <span className="font-medium">Conteúdo</span>: dados, textos,
              imagens, áudios e documentos inseridos ou gerados na Plataforma.
            </li>
            <li>
              <span className="font-medium">IA</span>: inteligência artificial
              generativa utilizada pela Plataforma para transcrição e geração de
              documentos.
            </li>
          </ul>

          
          <h2 id="servico" className="text-base font-semibold pt-4">
            3. O que o YourBrand é — e o que não é
          </h2>
          <p>
            O YourBrand é uma ferramenta de apoio à documentação clínica por IA
            generativa, que transforma áudios de consultas em registros clínicos
            estruturados, permitindo que o profissional foque no atendimento ao
            paciente.
          </p>
          <p className="font-medium mt-2">O YourBrand NÃO é:</p>
          <ul className="list-disc pl-5 space-y-2 mt-1">
            <li>
              Prontuário Eletrônico do Paciente (PEP) nem Sistema de Registro
              Eletrônico de Saúde (S-RES), nos termos da legislação aplicável.
            </li>
            <li>
              Software as a Medical Device (SaMD) — não é destinado ao
              diagnóstico, prescrição ou definição de condutas clínicas.
            </li>
            <li>
              Serviço de telessaúde nos termos da Lei nº 14.510/2022.
            </li>
          </ul>
          <p className="mt-2">
            <strong>Nós não praticamos medicina.</strong> Todos os registros
            assistenciais oficiais devem ser inseridos e assinados nos sistemas
            próprios do profissional, conforme exigido pela legislação vigente,
            normas da ANVISA e do CFM. O YourBrand não possui parceria ou
            relacionamento com fornecedores de prontuário eletrônico e atua
            exclusivamente com base nos dados inseridos pelo Usuário.
          </p>

          
          <h2 id="elegibilidade" className="text-base font-semibold pt-4">
            4. Elegibilidade
          </h2>
          <p>
            A utilização da Plataforma é permitida exclusivamente a pessoas com
            capacidade civil plena, ou seja, maiores de 18 anos. Ao utilizar a
            Plataforma, Você declara estar regularmente inscrito no conselho de
            classe referente à sua atividade profissional (CRM ou equivalente)
            ou atuar na assistência direta ao paciente.
          </p>

          
          <h2 id="cadastro" className="text-base font-semibold pt-4">
            5. Cadastro, conta e credenciais
          </h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              Para utilizar a Plataforma, Você deve realizar um cadastro
              informando: nome, email, telefone e dados profissionais.
            </li>
            <li>
              A Conta é pessoal e intransferível. Você é responsável pela
              veracidade, autenticidade e atualização dos dados informados.
            </li>
            <li>
              Você deve manter a confidencialidade de seu login e senha, sendo o
              único responsável por todas as atividades realizadas por meio de
              sua Conta.
            </li>
          </ul>

          
          <h2 id="planos" className="text-base font-semibold pt-4">
            6. Planos e assinatura
          </h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <span className="font-medium">YourBrand Free</span>: versão
              gratuita com limite de consultas por mês e funcionalidades
              básicas.
            </li>
            <li>
              <span className="font-medium">YourBrand Pro</span>:
              funcionalidades completas mediante pagamento.
              <ul className="list-disc pl-5 mt-1 space-y-1">
                <li>
                  Plano Mensal: renovação automática a cada 30 dias.
                </li>
                <li>
                  Plano Anual: renovação automática a cada 12 meses.
                </li>
              </ul>
            </li>
            <li>
              Após o cadastro, Você poderá utilizar a Plataforma gratuitamente
              pelo prazo de 30 dias corridos, com cadastro de cartão de crédito
              obrigatório. Ao final, será necessário optar por um dos planos
              para continuar utilizando.
            </li>
            <li>
              Valores conforme nosso website, sujeitos a alteração com aviso
              prévio de 30 dias.
            </li>
          </ul>

          
          <h2 id="pagamento" className="text-base font-semibold pt-4">
            7. Pagamento
          </h2>
          <p>
            Os pagamentos são processados por provedor terceiro especializado. O
            YourBrand não armazena dados financeiros. Confirmação de pagamento é
            enviada por email. É responsabilidade do Usuário manter seus dados
            cadastrais e email atualizados.
          </p>

          
          <h2 id="cancelamento" className="text-base font-semibold pt-4">
            8. Cancelamento
          </h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              O cancelamento deve ser solicitado até 1 dia antes da data de
              cobrança da nova fatura, via email ou configurações da conta.
            </li>
            <li>
              Após o cancelamento, o Usuário terá 30 dias para exportar seus
              dados, após os quais serão progressivamente excluídos.
            </li>
            <li>
              Não há reembolso de valores já pagos durante a vigência destes
              Termos.
            </li>
            <li>
              Obrigações pendentes, incluindo mensalidades vencidas, devem ser
              quitadas normalmente.
            </li>
          </ul>

          
          <h2 id="cancelamento-anual" className="text-base font-semibold pt-4">
            9. Cancelamento de plano anual
          </h2>
          <p>
            Caso Você tenha optado pelo Plano Anual e solicite o cancelamento
            antes do término do período de vigência, será aplicada multa de 40%
            do valor total do plano, proporcional aos meses restantes. Tal
            ajuste tem como objetivo preservar o equilíbrio contratual das
            condições diferenciadas concedidas.
          </p>

          
          <h2 id="uso" className="text-base font-semibold pt-4">
            10. Uso permitido e proibido
          </h2>
          <p>
            A Plataforma destina-se exclusivamente a uso profissional por
            profissionais de saúde. É expressamente vedado:
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li>Utilizar a Plataforma para fins ilícitos ou que violem direitos de terceiros.</li>
            <li>Realizar engenharia reversa, descompilação ou acesso ao código-fonte.</li>
            <li>Inserir códigos maliciosos, vírus ou qualquer elemento que comprometa a segurança.</li>
            <li>Compartilhar credenciais de acesso com terceiros.</li>
            <li>Reproduzir, copiar, distribuir ou explorar comercialmente a Plataforma sem autorização.</li>
            <li>Utilizar automações não autorizadas.</li>
          </ul>

          
          <h2 id="funcionalidades" className="text-base font-semibold pt-4">
            11. Funcionalidades da Plataforma
          </h2>
          <p>A Plataforma oferece, entre outras funcionalidades:</p>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li>Registro automático de consultas: áudio → transcrição por IA → documento clínico estruturado.</li>
            <li>Upload de documentos (PDF, imagens de exames).</li>
            <li>Geração de documentos complementares: prescrição, atestado, pedido de exames, resumo para paciente, encaminhamentos, entre outros.</li>
          </ul>
          <p className="mt-2">
            <strong>
              O áudio é processado e excluído imediatamente após a transcrição,
              não sendo possível recuperá-lo posteriormente.
            </strong>{" "}
            O Usuário deve copiar ou exportar o conteúdo gerado para seu
            prontuário eletrônico oficial.
          </p>

          
          <h2 id="ia" className="text-base font-semibold pt-4">
            12. Inteligência artificial: funcionamento, limitações e dever de
            revisão
          </h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>A Plataforma utiliza IA generativa para transcrição de áudio e geração de documentos clínicos.</li>
            <li>
              <strong>A IA pode apresentar falhas, imprecisões ou informações incorretas.</strong>
            </li>
            <li>
              <strong>
                É obrigatório que todo conteúdo gerado seja revisado e validado
                pelo profissional de saúde antes de qualquer uso clínico.
              </strong>
            </li>
            <li>A Plataforma não se destina a diagnóstico, prescrição de medicamentos, definição de tratamentos ou qualquer conduta médica autônoma.</li>
            <li>O YourBrand não utiliza dados clínicos de pacientes para treinamento de modelos de IA.</li>
            <li>Em conformidade com a Resolução CFM nº 2.454/2026: supervisão humana, transparência, segurança do paciente e centralidade do cuidado humano.</li>
          </ul>

          
          <h2 id="responsabilidade-clinica" className="text-base font-semibold pt-4">
            13. Responsabilidade clínica e regulamentação CFM
          </h2>
          <p>
            A responsabilidade clínica é{" "}
            <strong>exclusiva e integral do profissional de saúde</strong>. O
            YourBrand é uma ferramenta de apoio — não substitui o raciocínio
            clínico, o julgamento profissional ou a autonomia médica.
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li>
              O profissional deve observar o Código de Ética Médica (Resolução
              CFM nº 2.217/2018), a Resolução CFM nº 2.454/2026, a Lei nº
              12.842/2013 (Lei do Ato Médico) e demais normas aplicáveis.
            </li>
            <li>
              O profissional deve registrar o uso de IA no prontuário oficial
              quando aplicável, conforme Resolução CFM nº 2.454/2026.
            </li>
            <li>
              O YourBrand adota práticas de governança compatíveis com os
              critérios de classificação de risco, auditabilidade,
              explicabilidade e responsabilização previstos na Resolução CFM nº
              2.454/2026.
            </li>
          </ul>

          
          <h2 id="dados-pacientes" className="text-base font-semibold pt-4">
            14. Proteção de dados dos pacientes: Controlador e Operador
          </h2>
          <p>
            O profissional/clínica atua como{" "}
            <strong>Controlador de Dados</strong> dos dados pessoais dos
            pacientes inseridos na Plataforma. O YourBrand atua como{" "}
            <strong>Operador de Dados</strong>, tratando os dados exclusivamente
            conforme instruções do profissional e para fins de operação do
            serviço.
          </p>
          <p className="mt-2">
            Obter consentimento do paciente para coleta e tratamento dos dados é
            responsabilidade do profissional. Para mais informações, consulte
            nossa{" "}
            <Link href="/privacy" className="text-primary hover:underline">
              Política de Privacidade
            </Link>
            .
          </p>

          
          <h2 id="conteudo" className="text-base font-semibold pt-4">
            15. Conteúdo do usuário e propriedade
          </h2>
          <p>
            O profissional retém a titularidade sobre os dados e documentos que
            insere na Plataforma. O YourBrand recebe uma licença limitada para
            armazenar, processar e exibir o conteúdo exclusivamente para
            operação do serviço, e não reivindica propriedade sobre conteúdo do
            Usuário. Sugestões, comentários ou contribuições enviados pelo
            Usuário poderão ser utilizados livremente pelo YourBrand.
          </p>

          
          <h2 id="disponibilidade" className="text-base font-semibold pt-4">
            16. Disponibilidade e manutenção
          </h2>
          <p>
            Envidamos nossos melhores esforços para manter a Plataforma
            disponível, mas não garantimos operação ininterrupta. O
            funcionamento pode ser afetado por manutenções, atualizações ou
            fatores externos. Não nos responsabilizamos por problemas
            relacionados à conexão do Usuário, vírus ou malware em seu
            dispositivo, ou uso inadequado da Plataforma.
          </p>

          
          <h2 id="suspensao" className="text-base font-semibold pt-4">
            17. Suspensão e cancelamento pelo YourBrand
          </h2>
          <p>
            O YourBrand pode, a qualquer momento e a seu critério, suspender ou
            cancelar a Conta do Usuário que violar estes Termos, a legislação
            vigente ou direitos de terceiros, com notificação prévia quando
            possível. Em casos graves (fraude, comprometimento de segurança), a
            suspensão poderá ser imediata.
          </p>

          
          <h2 id="encerramento" className="text-base font-semibold pt-4">
            18. Encerramento pelo usuário e exportação de dados
          </h2>
          <p>
            O Usuário pode solicitar a exclusão de sua Conta a qualquer
            momento, diretamente pelas configurações da Plataforma (no
            aplicativo iOS e no portal web). A solicitação é atendida como
            exercício do direito previsto no Art. 18, VI, da LGPD.
          </p>
          <p className="mt-2">
            Toda solicitação observa um <strong>prazo de carência de 14 dias</strong>{" "}
            durante o qual o Usuário pode reverter a exclusão pelo portal
            web (banner &quot;Cancelar exclusão&quot; no topo da tela). Decorrido
            o prazo:
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li>
              Dados pessoais, credenciais, sessões ativas, notificações,
              templates customizados e mensagens de chat com a IA são
              <strong> removidos ou anonimizados irreversivelmente</strong>.
            </li>
            <li>
              Dados pessoais dos pacientes cadastrados pelo Usuário são
              anonimizados, preservando apenas o vínculo técnico com os
              prontuários para fins legais.
            </li>
            <li>
              A assinatura tem a renovação automática interrompida durante
              a carência e é cancelada em definitivo ao final do prazo.
            </li>
          </ul>
          <p className="mt-2">
            <strong>Retenção de prontuários:</strong> o <strong>vínculo
            do médico</strong> com os registros de consulta (transcrições,
            documentos clínicos gerados) é anonimizado, mas o
            <strong> conteúdo clínico permanece armazenado em sua forma
            original</strong> pelo prazo de <strong>20 anos</strong>, em
            observância à Resolução CFM nº 2.314/2022, que exige a guarda
            do prontuário médico íntegro. Embora o YourBrand não seja
            Prontuário Eletrônico do Paciente (PEP), a retenção dessa
            forma assegura disponibilidade para eventual atendimento a
            requisições judiciais e auditorias do conselho profissional.
          </p>
          <p className="mt-2">
            Detalhes técnicos completos do processo de exclusão e
            anonimização estão disponíveis na seção 12 da{" "}
            <a href="/privacy" className="text-primary hover:underline">
              Política de Privacidade
            </a>
            .
          </p>

          
          <h2 id="propriedade-intelectual" className="text-base font-semibold pt-4">
            19. Propriedade intelectual
          </h2>
          <p>
            O YourBrand detém todos os direitos sobre a Plataforma, incluindo
            marca, código-fonte, design e conteúdos originais. É proibido
            reproduzir, copiar, distribuir ou explorar comercialmente qualquer
            elemento da Plataforma sem autorização prévia e por escrito. Marcas,
            nomes e domínios são de titularidade exclusiva do YourBrand.
          </p>

          
          <h2 id="limitacao" className="text-base font-semibold pt-4">
            20. Limitação de responsabilidade
          </h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>O YourBrand não se responsabiliza pelos resultados obtidos a partir do uso da Plataforma.</li>
            <li>Não garantimos a exatidão, efetividade ou adequação do conteúdo gerado por IA.</li>
            <li>Nossa responsabilidade é limitada ao valor efetivamente pago pelo Usuário nos últimos 12 meses.</li>
            <li>Excluem-se danos indiretos, lucros cessantes e prejuízos morais.</li>
            <li>Ressalvam-se as hipóteses de responsabilidade previstas no Código de Defesa do Consumidor e na LGPD.</li>
            <li>O Usuário é responsável por manter seus dispositivos protegidos e atualizados.</li>
          </ul>

          
          <h2 id="indenizacao" className="text-base font-semibold pt-4">
            21. Indenização
          </h2>
          <p>
            O Usuário concorda em indenizar e manter o YourBrand livre de
            quaisquer danos, prejuízos, perdas ou custos decorrentes de uso
            indevido da Plataforma, violação destes Termos, violação de direitos
            de terceiros ou atos e omissões de sua responsabilidade.
          </p>

          
          <h2 id="disposicoes" className="text-base font-semibold pt-4">
            22. Disposições gerais
          </h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>Estes Termos são regidos pelas leis da República Federativa do Brasil, sendo competente o foro da comarca de [COMARCA].</li>
            <li>A omissão ou tolerância do YourBrand em exigir o cumprimento de qualquer disposição não constitui renúncia.</li>
            <li>Comunicações serão realizadas via email cadastrado. Será oportunizado opt-out para comunicações não essenciais.</li>
            <li>O YourBrand reserva-se o direito de alterar estes Termos a qualquer momento. Alterações relevantes serão comunicadas por email.</li>
          </ul>
          <p className="mt-4">
            <span className="font-medium">Contato</span>:{" "}
            <a href="mailto:contato@your-domain.com" className="text-primary hover:underline">
              contato@your-domain.com
            </a>
          </p>
        </section>

        <footer className="pt-6 border-t flex items-center justify-between text-sm">
          <Link className="text-primary hover:underline" href="/privacy">
            Política de Privacidade
          </Link>
          <Link className="text-primary hover:underline" href="/support">
            Central de Ajuda
          </Link>
        </footer>
      </div>
    </main>);
}
