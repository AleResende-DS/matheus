import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = {
    title: "Política de Privacidade - YourBrand",
    description: "Política de Privacidade do YourBrand, em conformidade com a LGPD.",
};
const TOC = [
    { id: "identificacao", label: "1. Identificação e definições" },
    { id: "escopo", label: "2. Escopo e aceitação" },
    { id: "papeis", label: "3. Papéis: Controlador e Operador" },
    { id: "dados", label: "4. Quais dados tratamos" },
    { id: "finalidades", label: "5. Finalidades e bases legais" },
    { id: "ia", label: "6. Inteligência artificial" },
    { id: "compartilhamento", label: "7. Compartilhamento com terceiros" },
    { id: "transferencia", label: "8. Transferência internacional de dados" },
    { id: "retencao", label: "9. Armazenamento e retenção" },
    { id: "seguranca", label: "10. Segurança da informação" },
    { id: "direitos", label: "11. Direitos do titular" },
    { id: "exclusao", label: "12. Exclusão da conta" },
    { id: "sigilo", label: "13. Sigilo médico" },
    { id: "menores", label: "14. Crianças e adolescentes" },
    { id: "cookies", label: "15. Cookies e tecnologias similares" },
    { id: "incidentes", label: "16. Resposta a incidentes" },
    { id: "alteracoes", label: "17. Alterações nesta política" },
    { id: "contato", label: "18. Contato e Encarregado (DPO)" },
];
export default function PrivacyPage() {
    return (<main className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-6 py-12 space-y-8">
        <header className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">
            Política de Privacidade
          </h1>
          <p className="text-sm text-muted-foreground">
            Última atualização: 15/04/2026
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
          <p>
            Esta Política de Privacidade descreve como o YourBrand trata dados
            pessoais, em conformidade com a Lei Geral de Proteção de Dados
            Pessoais — Lei nº 13.709/2018 (&quot;LGPD&quot;) e demais
            regulamentos aplicáveis.
          </p>

          
          <h2 id="identificacao" className="text-base font-semibold pt-4">
            1. Identificação e definições
          </h2>
          <p>
            O YourBrand (&quot;Plataforma&quot;) é operado por [RAZÃO SOCIAL],
            inscrito no CNPJ sob o nº 00.000.000/0001-00, com sede em
            [ENDEREÇO] (&quot;YourBrand&quot;, &quot;Nós&quot;).
          </p>
          <p>
            A Plataforma é uma ferramenta que, por meio de inteligência
            artificial generativa, otimiza o trabalho do profissional de saúde
            transformando áudios de consultas em registros clínicos
            estruturados, permitindo que o profissional foque no atendimento ao
            paciente.
          </p>
          <p>
            Os termos utilizados nesta Política têm os seguintes significados:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <span className="font-medium">Dados Pessoais</span>: informações
              que identificam ou podem identificar uma pessoa natural.
            </li>
            <li>
              <span className="font-medium">Dados Pessoais Sensíveis</span>:
              dados referentes à saúde, dados genéticos ou biométricos, entre
              outros previstos no Art. 5º, II da LGPD.
            </li>
            <li>
              <span className="font-medium">Titular de Dados</span>: pessoa
              natural a quem se referem os dados pessoais tratados.
            </li>
            <li>
              <span className="font-medium">Controlador de Dados</span>: pessoa
              natural ou jurídica a quem competem as decisões sobre o tratamento
              de dados pessoais.
            </li>
            <li>
              <span className="font-medium">Operador de Dados</span>: pessoa
              natural ou jurídica que realiza o tratamento de dados em nome do
              Controlador.
            </li>
            <li>
              <span className="font-medium">Cliente</span>: profissional de
              saúde que utiliza a Plataforma.
            </li>
            <li>
              <span className="font-medium">Paciente</span>: pessoa natural
              cujos dados de saúde são inseridos na Plataforma pelo Cliente.
            </li>
            <li>
              <span className="font-medium">Tratamento de Dados</span>: toda
              operação realizada com dados pessoais, como coleta, produção,
              recepção, classificação, utilização, acesso, reprodução,
              transmissão, armazenamento, eliminação, entre outras.
            </li>
            <li>
              <span className="font-medium">ANPD</span>: Autoridade Nacional de
              Proteção de Dados, órgão responsável por fiscalizar o cumprimento
              da LGPD.
            </li>
          </ul>

          
          <h2 id="escopo" className="text-base font-semibold pt-4">
            2. Escopo e aceitação
          </h2>
          <p>
            Esta Política aplica-se a todos os Clientes (profissionais de
            saúde), Pacientes (indiretamente, por meio dos dados inseridos pelos
            Clientes) e visitantes do nosso website. Ao criar uma conta e
            utilizar a Plataforma, você declara ter lido e compreendido esta
            Política.
          </p>

          
          <h2 id="papeis" className="text-base font-semibold pt-4">
            3. Papéis: Controlador e Operador
          </h2>
          <p>
            A relação entre YourBrand e o profissional de saúde envolve papéis
            distintos conforme o tipo de dado:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <span className="font-medium">
                Dados do profissional (conta, CRM, pagamento)
              </span>
              : o YourBrand atua como <strong>Controlador de Dados</strong>.
            </li>
            <li>
              <span className="font-medium">
                Dados de pacientes inseridos pelo profissional
              </span>
              : o profissional/clínica atua como{" "}
              <strong>Controlador de Dados</strong> e o YourBrand atua como{" "}
              <strong>Operador de Dados</strong>, tratando os dados
              exclusivamente conforme instruções do profissional e para fins de
              operação do serviço.
            </li>
          </ul>
          <p>
            O YourBrand, na sua atuação como Controlador de Dados, não trata
            Dados Pessoais Sensíveis. Quando se trata da relação entre o Cliente
            e seu paciente, o tratamento de dados sensíveis de saúde é de
            responsabilidade do Cliente (Controlador), cabendo a ele obter o
            consentimento do paciente quando necessário, garantir a veracidade
            dos dados e manter o sigilo médico.
          </p>

          
          <h2 id="dados" className="text-base font-semibold pt-4">
            4. Quais dados tratamos
          </h2>

          <h3 className="font-medium mt-3">
            4.1 Dados de conta do profissional
          </h3>
          <p>
            Nome, email, telefone, dados profissionais (CRM/conselho de classe,
            especialidade).
          </p>

          <h3 className="font-medium mt-3">4.2 Dados de pacientes</h3>
          <p>
            Dados cadastrais e informações de saúde inseridos pelo profissional
            na Plataforma. Podem incluir Dados Pessoais Sensíveis (dados de
            saúde), tratados pelo YourBrand exclusivamente como Operador.
          </p>

          <h3 className="font-medium mt-3">4.3 Dados de consulta</h3>
          <p>
            Áudio gravado pelo profissional, transcrição gerada por IA e
            documentos clínicos gerados.{" "}
            <strong>
              O áudio é excluído da Plataforma assim que a transcrição é
              concluída. Nenhum áudio ou voz fica armazenado na Plataforma.
            </strong>
          </p>

          <h3 className="font-medium mt-3">4.4 Dados de pagamento</h3>
          <p>
            Assinaturas são processadas por provedor terceiro especializado em
            ambiente seguro. O YourBrand não armazena dados de cartão de crédito.
          </p>

          <h3 className="font-medium mt-3">
            4.5 Dados técnicos e de navegação
          </h3>
          <p>
            Endereço IP, user agent, logs de acesso, cookies e eventos de
            analytics para segurança, conformidade e melhoria do produto.
          </p>

          <h3 className="font-medium mt-3">
            4.6 Dados de dispositivos móveis (iOS/Android)
          </h3>
          <p>
            A Plataforma pode solicitar as seguintes permissões, apenas quando
            necessárias para a funcionalidade correspondente:
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li>
              <span className="font-medium">Microfone</span>: para transcrever
              consultas médicas.
            </li>
            <li>
              <span className="font-medium">Câmera</span>: para fotografar
              exames e documentos.
            </li>
            <li>
              <span className="font-medium">Biblioteca de fotos</span>: para
              selecionar imagens de exames da galeria.
            </li>
          </ul>

          
          <h2 id="finalidades" className="text-base font-semibold pt-4">
            5. Finalidades e bases legais
          </h2>
          <div className="overflow-x-auto mt-2">
            <table className="w-full text-sm border">
              <thead>
                <tr className="bg-muted/50">
                  <th className="border px-3 py-2 text-left font-medium">
                    Categoria
                  </th>
                  <th className="border px-3 py-2 text-left font-medium">
                    Finalidade
                  </th>
                  <th className="border px-3 py-2 text-left font-medium">
                    Base legal (LGPD)
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border px-3 py-2">Dados de conta</td>
                  <td className="border px-3 py-2">
                    Operar o serviço, autenticação, cobrança
                  </td>
                  <td className="border px-3 py-2">
                    Art. 7, V — execução de contrato
                  </td>
                </tr>
                <tr>
                  <td className="border px-3 py-2">Dados de pacientes</td>
                  <td className="border px-3 py-2">
                    Gerar documentos clínicos (como Operador)
                  </td>
                  <td className="border px-3 py-2">
                    Art. 7, V (contrato c/ profissional) + Art. 11, II,
                    &quot;f&quot; (tutela da saúde, pelo profissional)
                  </td>
                </tr>
                <tr>
                  <td className="border px-3 py-2">Dados de consulta</td>
                  <td className="border px-3 py-2">
                    Transcrição e geração de documentos
                  </td>
                  <td className="border px-3 py-2">
                    Art. 7, V — execução de contrato (processamento efêmero)
                  </td>
                </tr>
                <tr>
                  <td className="border px-3 py-2">Dados técnicos</td>
                  <td className="border px-3 py-2">
                    Segurança, prevenção a fraude, auditoria
                  </td>
                  <td className="border px-3 py-2">
                    Art. 7, IX — legítimo interesse
                  </td>
                </tr>
                <tr>
                  <td className="border px-3 py-2">Analytics/cookies</td>
                  <td className="border px-3 py-2">
                    Melhoria contínua do produto
                  </td>
                  <td className="border px-3 py-2">
                    Art. 7, IX — legítimo interesse
                  </td>
                </tr>
                <tr>
                  <td className="border px-3 py-2">Comunicações</td>
                  <td className="border px-3 py-2">
                    Suporte, notificações operacionais
                  </td>
                  <td className="border px-3 py-2">
                    Art. 7, V — execução de contrato
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          
          <h2 id="ia" className="text-base font-semibold pt-4">
            6. Inteligência artificial
          </h2>
          <p>
            A Plataforma utiliza modelos de inteligência artificial generativa
            para transcrição de áudio e geração de documentos clínicos. O
            processamento pode ser realizado por provedores terceiros, em
            servidores localizados no Brasil ou no exterior.
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li>
              O áudio é excluído imediatamente após a transcrição — nenhuma
              gravação permanece armazenada.
            </li>
            <li>
              O conteúdo gerado pela IA tem caráter de apoio e deve ser revisado
              pelo profissional habilitado antes de qualquer uso clínico.
            </li>
            <li>
              O YourBrand não utiliza dados clínicos de pacientes para
              treinamento de modelos de IA.
            </li>
            <li>
              Conforme a Resolução CFM nº 2.454/2026, a decisão clínica final é
              sempre do médico.
            </li>
          </ul>

          
          <h2 id="compartilhamento" className="text-base font-semibold pt-4">
            7. Compartilhamento com terceiros
          </h2>
          <p>
            Quando necessário, podemos compartilhar dados com:
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li>
              <span className="font-medium">
                Provedores de infraestrutura e tecnologia
              </span>
              : hospedagem e processamento de dados.
            </li>
            <li>
              <span className="font-medium">Provedores de IA</span>:
              processamento de áudio e texto para transcrição e geração de
              documentos.
            </li>
            <li>
              <span className="font-medium">
                Processamento de pagamentos
              </span>
              : assinaturas são processadas em ambiente seguro pelo provedor. O
              YourBrand não armazena dados financeiros.
            </li>
            <li>
              <span className="font-medium">Ferramentas de analytics</span>:
              dados anonimizados e agregados para melhoria do produto.
            </li>
            <li>
              <span className="font-medium">Autoridades públicas</span>: quando
              exigido por lei ou ordem judicial.
            </li>
          </ul>
          <p className="mt-2 font-medium">
            Não comercializamos dados pessoais.
          </p>

          
          <h2 id="transferencia" className="text-base font-semibold pt-4">
            8. Transferência internacional de dados
          </h2>
          <p>
            Os dados podem ser hospedados em servidores e sistemas localizados
            no Brasil e em outros países que proporcionam grau de proteção
            adequado ao previsto na LGPD. Os provedores contratados atuam como
            Operadores de Dados sob instruções do YourBrand, e mantemos acordos
            de processamento de dados com nossos provedores.
          </p>

          
          <h2 id="retencao" className="text-base font-semibold pt-4">
            9. Armazenamento e retenção
          </h2>
          <div className="overflow-x-auto mt-2">
            <table className="w-full text-sm border">
              <thead>
                <tr className="bg-muted/50">
                  <th className="border px-3 py-2 text-left font-medium">
                    Categoria
                  </th>
                  <th className="border px-3 py-2 text-left font-medium">
                    Período de retenção
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border px-3 py-2">
                    Dados de conta do profissional
                  </td>
                  <td className="border px-3 py-2">
                    Enquanto a conta estiver ativa. Ao solicitar exclusão,
                    dados pessoais (nome, email, telefone, endereço,
                    CRM/RQE, foto de perfil, credenciais) são anonimizados
                    após prazo de carência de 14 dias (ver §12).
                  </td>
                </tr>
                <tr>
                  <td className="border px-3 py-2">
                    Dados de pacientes (texto/documentos)
                  </td>
                  <td className="border px-3 py-2">
                    Enquanto conta ativa. Ao solicitar exclusão da conta,
                    o <strong>vínculo do médico</strong> com o prontuário
                    é anonimizado (registro do profissional removido), e
                    os prontuários permanecem armazenados{" "}
                    <strong>em sua forma original</strong> pelo prazo de{" "}
                    <strong>20 anos</strong>, em observância à Resolução
                    CFM nº 2.314/2022 (guarda decenal prorrogável do
                    prontuário médico) que exige a preservação do
                    conteúdo clínico íntegro. O acesso a esse conteúdo
                    após a exclusão é restrito a requisições judiciais
                    e auditorias do conselho profissional. O YourBrand não
                    é PEP, mas conserva os registros para permitir esse
                    atendimento legal.
                  </td>
                </tr>
                <tr>
                  <td className="border px-3 py-2">Áudio de consulta</td>
                  <td className="border px-3 py-2">
                    Excluído imediatamente após transcrição
                  </td>
                </tr>
                <tr>
                  <td className="border px-3 py-2">Imagens de exames</td>
                  <td className="border px-3 py-2">
                    Enquanto a consulta estiver ativa na plataforma
                  </td>
                </tr>
                <tr>
                  <td className="border px-3 py-2">Logs de acesso</td>
                  <td className="border px-3 py-2">
                    6 meses (Marco Civil da Internet, Art. 15)
                  </td>
                </tr>
                <tr>
                  <td className="border px-3 py-2">Dados de pagamento</td>
                  <td className="border px-3 py-2">
                    Conforme política do provedor de pagamento
                  </td>
                </tr>
                <tr>
                  <td className="border px-3 py-2">Analytics</td>
                  <td className="border px-3 py-2">Anonimizados e agregados</td>
                </tr>
              </tbody>
            </table>
          </div>

          
          <h2 id="seguranca" className="text-base font-semibold pt-4">
            10. Segurança da informação
          </h2>
          <p>
            Adotamos medidas técnicas e organizacionais para proteger os dados
            pessoais, incluindo:
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li>Criptografia de dados em trânsito (TLS) e em repouso para dados sensíveis.</li>
            <li>Controles de acesso baseados em função.</li>
            <li>Trilhas de auditoria para acessos sensíveis.</li>
            <li>Backup com criptografia.</li>
            <li>Procedimentos de resposta a incidentes de segurança.</li>
          </ul>

          
          <h2 id="direitos" className="text-base font-semibold pt-4">
            11. Direitos do titular (Art. 18 da LGPD)
          </h2>
          <p>
            O Titular de Dados possui o direito de solicitar, a qualquer tempo:
          </p>
          <ol className="list-decimal pl-5 space-y-2 mt-2">
            <li>Confirmação da existência de tratamento de dados.</li>
            <li>Acesso aos dados pessoais.</li>
            <li>
              Correção de dados incompletos, inexatos ou desatualizados.
            </li>
            <li>
              Anonimização, bloqueio ou eliminação de dados desnecessários,
              excessivos ou tratados em desconformidade com a LGPD.
            </li>
            <li>Portabilidade dos dados a outro fornecedor de serviço.</li>
            <li>Eliminação dos dados pessoais tratados com consentimento.</li>
            <li>
              Informação sobre as entidades públicas e privadas com as quais o
              YourBrand compartilhou dados.
            </li>
            <li>
              Informação sobre a possibilidade de não fornecer consentimento e
              sobre as consequências da negativa.
            </li>
            <li>Revogação do consentimento.</li>
          </ol>
          <p className="mt-2">
            Para exercer seus direitos, entre em contato pelo email{" "}
            <a href="mailto:contato@your-domain.com" className="text-primary hover:underline">
              contato@your-domain.com
            </a>
            . Responderemos em até 15 dias úteis, conforme Art. 18, §5º da
            LGPD. Alguns direitos podem ser limitados quando houver obrigação
            legal de retenção dos dados.
          </p>

          
          <h2 id="exclusao" className="text-base font-semibold pt-4">
            12. Exclusão da conta
          </h2>
          <p>
            O Cliente (profissional de saúde) pode solicitar a exclusão de
            sua conta a qualquer momento, diretamente pelas configurações
            da Plataforma (no aplicativo iOS e no portal web). A exclusão
            é tratada como exercício do direito de eliminação previsto no
            Art. 18, inciso VI, da LGPD, observadas as limitações legais
            de retenção descritas abaixo.
          </p>

          <h3 className="font-medium mt-3">
            12.1 Prazo de carência (14 dias)
          </h3>
          <p>
            Toda solicitação de exclusão tem um prazo de carência de{" "}
            <strong>14 dias</strong> contados da data da solicitação.
            Durante esse período:
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li>
              A conta permanece acessível para que o Cliente possa
              <strong> reverter a exclusão</strong> — basta fazer login no
              portal web e clicar em &quot;Cancelar exclusão&quot; no
              banner exibido no topo da tela.
            </li>
            <li>
              A renovação automática da assinatura é interrompida (
              <code className="text-xs bg-muted px-1 py-0.5 rounded">
                cancel_at_period_end
              </code>{" "}
              no provedor de pagamento), de forma reversível caso a
              exclusão seja cancelada.
            </li>
            <li>
              Novas solicitações de exclusão dentro do período não reiniciam
              a contagem: o prazo original é preservado.
            </li>
          </ul>

          <h3 className="font-medium mt-3">
            12.2 Anonimização (após 14 dias)
          </h3>
          <p>
            Decorrido o prazo de carência sem cancelamento, o YourBrand
            executa a anonimização definitiva da conta. Nesse processo são{" "}
            <strong>removidos ou anonimizados irreversivelmente</strong>:
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li>
              Dados pessoais do profissional: nome, email, telefone,
              endereço, CRM, RQE, especialidade, foto de perfil, arquivos
              de imagem no armazenamento.
            </li>
            <li>
              Credenciais de acesso: senhas, tokens de OAuth (Google, Apple)
              e sessões ativas. Tokens de recuperação (password reset) são
              purgados.
            </li>
            <li>
              Dados pessoais de pacientes cadastrados pelo profissional:
              nome, CPF, email, telefone, endereço, data de nascimento e
              dados clínicos em campo livre.
            </li>
            <li>
              Templates de documentos personalizados, mensagens de chat
              com a IA, notificações, feedback enviado à Plataforma.
            </li>
            <li>
              Identificadores externos do provedor de pagamento (Stripe
              customer ID e subscription ID) são removidos do nosso
              banco.
            </li>
            <li>
              Metadados de endereço IP, user-agent e conteúdo livre em
              logs de auditoria e registros de processamento de IA são
              redigidos.
            </li>
          </ul>

          <h3 className="font-medium mt-3">
            12.3 Dados retidos por obrigação legal
          </h3>
          <p>
            Os seguintes registros <strong>não são excluídos</strong>,
            mas permanecem em forma anonimizada (sem vínculo direto com
            identidade) pelos prazos legais:
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-2">
            <li>
              <span className="font-medium">Prontuários médicos</span>{" "}
              (consultas, transcrições, documentos clínicos gerados):
              mantidos por <strong>20 anos</strong>, conforme Resolução
              CFM nº 2.314/2022. O <strong>vínculo com a identidade do
              médico</strong> é removido (o registro do profissional no
              banco é anonimizado), mas o <strong>conteúdo clínico do
              prontuário permanece íntegro e não é editado ou reduzido
              </strong>, por exigência da referida Resolução CFM que
              determina a guarda do prontuário em sua forma original.
              Conteúdo clínico pode conter identificações de pacientes,
              protegidas por sigilo médico (art. 73 e seguintes do
              Código de Ética Médica).
            </li>
            <li>
              <span className="font-medium">Logs de auditoria fiscal</span>{" "}
              relacionados a cobranças: mantidos pelos prazos previstos
              na legislação tributária e civil (até 5 anos após o fato
              gerador).
            </li>
            <li>
              <span className="font-medium">
                Registro da própria solicitação de exclusão
              </span>
              : mantido em forma minimamente identificável
              (userId + data + ação) para comprovação de conformidade
              com a LGPD, sem dados livres (motivo, IP, user-agent são
              redigidos).
            </li>
          </ul>

          <h3 className="font-medium mt-3">
            12.4 Efeito da exclusão sobre a assinatura
          </h3>
          <p>
            Durante o período de carência, a renovação automática da
            assinatura é pausada, mas a assinatura atual permanece ativa
            até o fim do ciclo de cobrança já pago. Ao final do prazo de
            14 dias, a assinatura é cancelada definitivamente. Caso o
            ciclo de cobrança termine dentro do período de carência e o
            provedor de pagamento encerre a assinatura automaticamente,
            o cancelamento da exclusão permanece válido mas sem
            restauração automática da assinatura — será necessário
            realizar uma nova contratação.
          </p>

          <h3 className="font-medium mt-3">
            12.5 Confidencialidade e integridade após anonimização
          </h3>
          <p>
            Após a anonimização, os registros remanescentes não podem
            ser razoavelmente reassociados a uma pessoa natural
            identificada ou identificável, conforme o conceito de
            anonimização previsto no Art. 5º, III, da LGPD. O YourBrand
            mantém controles técnicos e organizacionais para preservar
            essa condição ao longo do período de retenção.
          </p>

          
          <h2 id="sigilo" className="text-base font-semibold pt-4">
            13. Sigilo médico e dados sensíveis de saúde
          </h2>
          <p>
            O YourBrand se compromete com a confidencialidade dos dados de saúde
            tratados na Plataforma. O profissional de saúde é responsável por
            manter o sigilo médico conforme o Código de Ética Médica (Resolução
            CFM nº 2.217/2018). O YourBrand não contata pacientes diretamente, e
            o acesso aos dados de pacientes é restrito ao profissional que os
            inseriu.
          </p>

          
          <h2 id="menores" className="text-base font-semibold pt-4">
            14. Crianças e adolescentes (Art. 14 da LGPD)
          </h2>
          <p>
            A Plataforma é destinada exclusivamente a profissionais de saúde
            maiores de 18 anos. Quando o profissional registrar dados de
            pacientes menores de idade, é de sua responsabilidade garantir que o
            consentimento dos pais ou responsáveis legais foi obtido conforme a
            legislação vigente. O YourBrand não coleta dados diretamente de
            menores de idade.
          </p>

          
          <h2 id="cookies" className="text-base font-semibold pt-4">
            15. Cookies e tecnologias similares
          </h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <span className="font-medium">Cookies essenciais</span>:
              necessários para o funcionamento da Plataforma (autenticação,
              sessão).
            </li>
            <li>
              <span className="font-medium">Cookies de analytics</span>:
              utilizados para análise de uso do produto e melhoria contínua.
              Podem ser desativados nas configurações do navegador.
            </li>
          </ul>
          <p className="mt-2">
            Utilizamos o Google Tag Manager para gerenciar tags de analytics.
          </p>

          
          <h2 id="incidentes" className="text-base font-semibold pt-4">
            16. Resposta a incidentes de segurança
          </h2>
          <p>
            Em caso de incidente de segurança envolvendo dados pessoais, o
            YourBrand notificará a ANPD e os titulares afetados conforme a
            Resolução CD/ANPD nº 15/2024 e nos prazos estabelecidos pela
            autoridade competente.
          </p>

          
          <h2 id="alteracoes" className="text-base font-semibold pt-4">
            17. Alterações nesta política
          </h2>
          <p>
            O YourBrand reserva-se o direito de atualizar esta Política de
            Privacidade a qualquer momento. Alterações relevantes que impliquem
            novas autorizações ou afetem diretamente os direitos do Titular serão
            comunicadas por email. A data de atualização no topo do documento
            reflete a versão vigente.
          </p>

          
          <h2 id="contato" className="text-base font-semibold pt-4">
            18. Contato e Encarregado (DPO)
          </h2>
          <p>
            Para dúvidas, solicitações ou exercício de direitos previstos na
            LGPD, entre em contato com nosso Encarregado de Dados (DPO):
          </p>
          <p className="mt-2">
            <span className="font-medium">Email</span>:{" "}
            <a href="mailto:contato@your-domain.com" className="text-primary hover:underline">
              contato@your-domain.com
            </a>
          </p>
          <p className="mt-2">
            Autoridade competente: Autoridade Nacional de Proteção de Dados
            (ANPD) —{" "}
            <a href="https://www.gov.br/anpd" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
              www.gov.br/anpd
            </a>
          </p>
        </section>

        <footer className="pt-6 border-t flex items-center justify-between text-sm">
          <Link className="text-primary hover:underline" href="/terms">
            Termos de Uso
          </Link>
          <Link className="text-primary hover:underline" href="/support">
            Central de Ajuda
          </Link>
        </footer>
      </div>
    </main>);
}
