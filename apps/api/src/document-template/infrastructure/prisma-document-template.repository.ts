import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { DocumentTemplateEntity } from '../domain/document-template';
import { CreateDocumentTemplateInput, DocumentTemplateRepository, ListDocumentTemplatesInput, UpdateDocumentTemplateInput, } from '../application/ports/document-template.repository';
const DEFAULT_TEMPLATES: Array<{
    key: string;
    name: string;
    description: string;
    prompt: string;
}> = [
    {
        key: 'SOAP',
        name: 'SOAP',
        description: 'Template SOAP estruturado para documentação clínica completa com subjetivo, objetivo, avaliação e plano.',
        prompt: `### Subjetivo
Informações relatadas pelo paciente sobre a queixa atual, sintomas e percepções.
Formato: Parágrafo narrativo seguido de lista não ordenada com detalhes estruturados:
- **Queixa principal**: descrição breve e clara do motivo da consulta
- **História e evolução**: cronologia dos eventos, início, duração e progressão
- **Sintomas associados**: lista de sintomas secundários
- **Fatores de melhora/piora**: o que alivia ou agrava
- **Impacto funcional**: como afeta atividades diárias
- **Medicações em uso**: lista de medicamentos atuais com dose e frequência
- **Alergias**: agentes e reações

---

### Objetivo
Dados observáveis do exame físico e resultados de exames complementares.
Formato: Lista não ordenada com dados objetivos:
- **Sinais vitais**: PA, FC, FR, Temp, SpO2, altura, peso, IMC
- **Estado geral**: aparência, hidratação, consciência, orientação
- **Exame físico por sistemas**: achados positivos e negativos relevantes
- **Exames complementares**: resultados de laboratório, imagem ou outros exames trazidos/realizados

---

### Avaliação
Análise e interpretação dos dados coletados com hipóteses diagnósticas e raciocínio clínico.
Formato: Lista não ordenada estruturada:
- **Hipóteses diagnósticas**: lista ordenada por probabilidade
  - **Nome da hipótese**: texto
  - **Justificativa**: racional baseado em achados clínicos
- **Diagnósticos confirmados**: com base em critérios estabelecidos
- **Problemas ativos**: condições em curso que requerem acompanhamento
- **Avaliação de gravidade/risco**: classificação e necessidade de urgência

---

### Plano
Condutas terapêuticas, solicitações e orientações para manejo do caso.
Formato: Lista não ordenada estruturada por categoria:
- **Exames solicitados**: 
  - **Nome do exame**: tipo de exame
  - **Justificativa**: motivo clínico
  - **Prioridade**: rotina/urgente
  - **Preparo**: instruções ao paciente
- **Prescrição medicamentosa**:
  - **Medicamento**: nome comercial/genérico
  - **Dose**: quantidade e concentração
  - **Via**: oral/IV/IM/tópica
  - **Frequência**: intervalo de administração
  - **Duração**: tempo total de tratamento
- **Intervenções não medicamentosas**: fisioterapia, mudanças de estilo de vida, etc.
- **Orientações ao paciente**: instruções claras e educativas
- **Retorno/acompanhamento**: quando retornar e o que monitorar`,
    },
    {
        key: 'ANAMNESE_GERAL',
        name: 'Anamnese Geral',
        description: 'Anamnese completa e estruturada para primeira consulta com histórico detalhado e revisão de sistemas.',
        prompt: `### Queixa Principal
Motivo que levou o paciente a buscar atendimento médico.
Formato: Texto breve e objetivo (1-2 frases)

---

### História da Moléstia Atual
Detalhamento cronológico e descritivo do problema atual.
Formato: Parágrafo narrativo seguido de lista estruturada:
- **Início**: quando começou (data/período)
- **Duração**: há quanto tempo persiste
- **Característica**: natureza do sintoma (contínuo/intermitente, tipo de dor, etc.)
- **Localização**: onde ocorre e se irradia
- **Intensidade**: escala 0-10 ou descritiva
- **Evolução temporal**: melhora/piora/estável
- **Fatores desencadeantes**: o que provoca
- **Fatores de alívio/piora**: o que melhora ou agrava
- **Sintomas associados**: outros sintomas relacionados
- **Tratamentos já realizados**: o que já tentou e resultado

---

### Antecedentes Pessoais
Histórico de doenças prévias, cirurgias, internações e condições crônicas.
Formato: Lista não ordenada cronológica:
- **Doenças pregressas**: nome, ano de diagnóstico, tratamento realizado, status atual
- **Cirurgias**: procedimento, data, hospital, complicações
- **Internações**: motivo, data, duração, desfecho
- **Traumatismos**: tipo, data, sequelas
- **Transfusões**: quando e por que motivo
- **Vacinação**: status vacinal relevante

---

### Antecedentes Familiares
Doenças relevantes na história familiar com parentesco.
Formato: Lista não ordenada:
- **Doença**: nome da condição
- **Parentesco**: pai/mãe/irmão/avós/tios
- **Idade de início**: quando foi diagnosticado
- **Status**: vivo/falecido e causa se aplicável

---

### Medicações em Uso
Todos os medicamentos em uso regular ou esporádico.
Formato: Lista não ordenada detalhada:
- **Nome do medicamento**: comercial ou genérico
- **Dose**: quantidade e unidade
- **Via de administração**: oral/tópica/injetável
- **Frequência**: quantas vezes ao dia
- **Horários**: se relevante
- **Tempo de uso**: desde quando usa
- **Motivo**: para qual condição

---

### Alergias e Reações Adversas
Alergias medicamentosas, alimentares e ambientais.
Formato: Lista não ordenada:
- **Agente**: medicamento/alimento/substância
- **Tipo de reação**: urticária/anafilaxia/náusea/outro
- **Gravidade**: leve/moderada/grave
- **Data**: quando ocorreu

---

### Hábitos de Vida
Aspectos do estilo de vida relevantes para saúde.
Formato: Lista não ordenada estruturada:
- **Tabagismo**: nunca fumou/ex-tabagista/tabagista atual (quantidade, tempo, tipo)
- **Etilismo**: não/social/frequente (tipo de bebida, quantidade, frequência)
- **Drogas ilícitas**: uso atual ou pregresso (tipo, frequência)
- **Atividade física**: tipo, frequência semanal, duração
- **Alimentação**: padrão alimentar, restrições, frequência de refeições
- **Sono**: horas por noite, qualidade, distúrbios
- **Sexualidade**: atividade sexual, práticas de proteção (se relevante)

---

### Revisão de Sistemas
Investigação sintomatológica por sistemas para identificar queixas não relatadas.
Formato: Lista não ordenada por sistema (mencionar apenas se houver achados positivos):
- **Geral**: febre, perda/ganho de peso, fadiga, sudorese noturna
- **Pele**: lesões, prurido, alterações de cor
- **Cabeça/Pescoço**: cefaleia, dor facial, nódulos
- **Olhos**: alterações visuais, dor, secreção
- **Ouvidos**: hipoacusia, zumbido, otorreia
- **Nariz**: obstrução, rinorreia, epistaxe
- **Boca/Garganta**: dor, dificuldade de deglutição, lesões
- **Cardiovascular**: dor torácica, palpitações, edema, dispneia
- **Respiratório**: tosse, expectoração, dispneia, chiado
- **Gastrointestinal**: náusea, vômito, diarreia, constipação, dor abdominal
- **Geniturinário**: disúria, hematúria, alterações menstruais, corrimento
- **Musculoesquelético**: dor articular, rigidez, limitação de movimento
- **Neurológico**: tontura, parestesia, fraqueza, convulsões
- **Psiquiátrico**: humor, ansiedade, cognição, sono

---

### Exame Físico
Achados do exame físico realizado durante a consulta.
Formato: Lista não ordenada por sistemas:
- **Sinais vitais**: PA, FC, FR, Temp, SpO2, peso, altura, IMC
- **Estado geral**: aparência, nível de consciência, orientação, hidratação, nutrição
- **Pele/anexos**: cor, lesões, turgor, hidratação
- **Cabeça/pescoço**: inspeção, palpação, tireóide, linfonodos
- **Olhos**: pupilas, conjuntiva, esclera
- **Ouvidos/Nariz/Garganta**: otoscopia, rinoscopia, orofaringe
- **Cardiovascular**: ausculta cardíaca, pulsos, perfusão
- **Respiratório**: inspeção, ausculta pulmonar
- **Abdome**: inspeção, ausculta, palpação, percussão
- **Geniturinário**: se examinado
- **Musculoesquelético**: inspeção, palpação, mobilidade
- **Neurológico**: força, sensibilidade, reflexos, coordenação, nervos cranianos

---

### Avaliação e Hipóteses Diagnósticas
Síntese clínica com principais hipóteses e raciocínio.
Formato: Lista não ordenada estruturada:
- **Diagnósticos confirmados**: com evidências estabelecidas
- **Hipóteses diagnósticas**: ordenadas por probabilidade com justificativa
- **Diagnósticos diferenciais**: outras possibilidades a investigar
- **Problemas ativos**: lista de condições em seguimento

---

### Plano Terapêutico Inicial
Conduta proposta baseada na avaliação.
Formato: Lista não ordenada estruturada:
- **Exames complementares**: solicitações com justificativa
- **Tratamento medicamentoso**: prescrições com posologia
- **Intervenções não medicamentosas**: orientações, encaminhamentos
- **Orientações ao paciente**: educação e autocuidado
- **Retorno**: prazo e objetivos do acompanhamento`,
    },
    {
        key: 'ATESTADO',
        name: 'Atestado',
        description: 'Atestado médico conciso com período de afastamento e CID-10 da condição principal.',
        prompt: `### Texto do Atestado
Texto formal informando o afastamento necessário.
Formato: Parágrafo único seguindo o modelo:
"Atesto para os devidos fins que o paciente acima deve afastar-se de suas atividades laborais e/ou escolares por [número] dias, a contar a partir de hoje."

---

### CID-10
Classificação internacional da condição que motivou o afastamento.
Formato: Lista não ordenada:
- **Código CID-10**: código alfanumérico (ex: J00, M54.5)
- **Descrição**: nome completo da condição conforme CID-10

---

### Observações Complementares
Informações adicionais relevantes para o empregador/instituição (opcional).
Formato: Texto livre
Exemplos: restrições específicas, recomendações de repouso, contraindicações`,
    },
    {
        key: 'PEDIDO_EXAMES',
        name: 'Pedido de exames',
        description: 'Solicitação estruturada de exames complementares com indicação clínica, prioridade e preparo necessário.',
        prompt: `### Indicação Clínica
Justificativa e contexto clínico para as solicitações.
Formato: Texto narrativo breve explicando suspeita diagnóstica ou acompanhamento

---

### Exames Laboratoriais
Lista de exames de sangue, urina, fezes ou outros fluidos.
Formato: Lista não ordenada:
- **Nome do exame**: hemograma completo, glicemia de jejum, etc.
- **Justificativa**: motivo específico (ex: investigação de anemia)
- **Preparo**: jejum, coleta matinal, restrições alimentares
- **Prioridade**: rotina/urgente/muito urgente

---

### Exames de Imagem
Solicitações de radiologia, ultrassom, tomografia, ressonância, etc.
Formato: Lista não ordenada:
- **Tipo de exame**: RX tórax PA/Perfil, USG abdome total, TC crânio sem contraste, etc.
- **Região/órgão**: especificação anatômica
- **Com contraste?**: sim/não e tipo de contraste
- **Justificativa**: suspeita ou acompanhamento
- **Prioridade**: rotina/urgente

---

### Outros Exames Complementares
Procedimentos especializados como endoscopia, biópsias, testes funcionais.
Formato: Lista não ordenada:
- **Nome do procedimento**: texto
- **Indicação**: motivo clínico
- **Preparo**: instruções ao paciente
- **Observações**: cuidados especiais, risco de sedação, etc.

---

### Observações Gerais
Instruções adicionais ou informações importantes para realização dos exames.
Formato: Texto livre

---

### Retorno com Resultados
Orientação sobre prazo e forma de retorno.
Formato: Texto (ex: "Retornar com resultados em X dias para reavaliação")`,
    },
    {
        key: 'CONSULTA_RETORNO',
        name: 'Consulta de retorno',
        description: 'Documentação de consulta de retorno com evolução, resultados de exames, ajustes terapêuticos e novo plano.',
        prompt: `### Motivo do Retorno
Razão desta consulta de seguimento.
Formato: Texto breve (ex: reavaliação após tratamento, análise de exames, ajuste medicamentoso)

---

### Intervalo desde a Última Consulta
Tempo decorrido e eventos intercorrentes.
Formato: Lista não ordenada:
- **Data da última consulta**: dd/mm/aaaa
- **Intervalo**: número de dias/semanas/meses
- **Eventos relevantes**: intercorrências, internações, novos sintomas

---

### Evolução dos Sintomas
Mudanças relatadas pelo paciente desde a última avaliação.
Formato: Lista não ordenada por sintoma:
- **Sintoma X**:
  - **Status**: melhorou/piorou/inalterado
  - **Intensidade atual**: escala ou descrição
  - **Frequência**: mudança no padrão
  - **Impacto funcional**: como está afetando atividades

---

### Aderência ao Tratamento
Adesão às prescrições e orientações anteriores.
Formato: Lista não ordenada:
- **Medicações**: uso conforme prescrito/uso irregular/não usou (especificar)
- **Orientações não medicamentosas**: seguiu/seguiu parcialmente/não seguiu
- **Dificuldades relatadas**: efeitos adversos, custo, esquecimento, outros

---

### Resultados de Exames
Exames realizados desde a última consulta com interpretação.
Formato: Lista não ordenada:
- **Nome do exame**: tipo de exame
- **Data de realização**: dd/mm/aaaa
- **Resultados principais**: valores/achados mais relevantes
- **Interpretação**: normal/alterado e significado clínico

---

### Reavaliação do Exame Físico
Achados atuais comparados à avaliação anterior (se aplicável).
Formato: Lista não ordenada:
- **Sinais vitais**: PA, FC, FR, Temp, SpO2, peso (destacar mudanças)
- **Achados relevantes**: novos achados ou mudanças significativas

---

### Avaliação Atual
Impressão clínica sobre a evolução do caso.
Formato: Lista não ordenada:
- **Resposta ao tratamento**: boa/parcial/ausente
- **Status diagnóstico**: confirmação, revisão de hipóteses
- **Novos problemas identificados**: se houver
- **Prognóstico**: perspectiva de evolução

---

### Ajustes no Plano Terapêutico
Modificações na conduta com base na evolução.
Formato: Lista não ordenada estruturada:
- **Manutenção de medicações**: quais continuar
- **Alterações de dose/frequência**: ajustes necessários
- **Suspensão de medicamentos**: quais descontinuar e por quê
- **Novas prescrições**: adição de medicamentos com justificativa
- **Novos exames solicitados**: para monitoramento ou investigação adicional
- **Encaminhamentos**: especialistas ou serviços necessários

---

### Orientações Atualizadas
Novas instruções ou reforço de orientações anteriores.
Formato: Lista não ordenada

---

### Próximo Retorno
Agendamento do acompanhamento futuro.
Formato: Texto (prazo sugerido e objetivos do próximo encontro)`,
    },
    {
        key: 'ENCAMINHAMENTO_MEDICO',
        name: 'Encaminhamento médico',
        description: 'Encaminhamento simplificado a especialista com motivo e prioridade.',
        prompt: `### Especialidade
Especialidade médica ou serviço de destino.
Formato: Texto (ex: Cardiologia, Gastroenterologia, Ortopedia, Fisioterapia, etc.)

---

### Motivo do Encaminhamento
Razão clínica clara e objetiva para o encaminhamento.
Formato: Parágrafo breve explicando a suspeita diagnóstica, sintomas principais ou necessidade de avaliação especializada

---

### Prioridade
Grau de urgência do encaminhamento.
Formato: Texto único escolhendo entre:
- **Rotina**: seguimento normal, sem urgência
- **Prioritário**: necessita avaliação em tempo reduzido
- **Urgente**: requer atenção imediata com justificativa

---

### Observações
Informações clínicas relevantes para o especialista (opcional).
Formato: Texto livre
Exemplos: exames já realizados, medicações em uso, comorbidades importantes, dúvidas específicas`,
    },
    {
        key: 'PRESCRICAO_RECEITA',
        name: 'Prescrição/Receita',
        description: 'Receituário com lista de medicamentos e posologia completa.',
        prompt: `### Diagnóstico ou Indicação
Condição clínica que motiva a prescrição.
Formato: Texto breve (pode incluir CID-10 se necessário para medicamento controlado)

---

### Prescrição Medicamentosa
Lista numerada de medicamentos com posologia completa.
Formato: Lista ordenada (numerada). Para cada medicamento:

#### [Número]. [Nome do Medicamento]
- **Princípio ativo**: nome genérico
- **Apresentação**: forma farmacêutica e concentração (ex: comprimido 500mg, solução oral 100mg/5mL)
- **Dose**: quantidade por tomada
- **Via**: oral/sublingual/tópica/intramuscular/intravenosa/subcutânea/retal/inalatória
- **Frequência**: intervalo entre doses (ex: 8/8h, 12/12h, 1x ao dia, conforme necessário)
- **Duração**: tempo total de tratamento (ex: 7 dias, 30 dias, uso contínuo)
- **Orientações especiais**: tomar com alimentos/em jejum, evitar sol, não dirigir após uso, etc.

(Repetir estrutura para cada medicamento prescrito)`,
    },
    {
        key: 'RESUMO_CONSULTA',
        name: 'Resumo da consulta',
        description: 'Síntese clínica objetiva e concisa com principais achados, diagnósticos, condutas e orientações fornecidas.',
        prompt: `### Queixa Principal
Motivo central que levou à consulta.
Formato: Texto breve (1-2 frases)

---

### História Resumida
Síntese objetiva do quadro clínico.
Formato: Parágrafo curto com informações essenciais (início, evolução, sintomas principais, tratamentos prévios)

---

### Principais Achados
Achados relevantes do exame físico e/ou exames complementares.
Formato: Lista não ordenada:
- **Exame físico**: achados positivos e negativos importantes
- **Exames complementares**: principais resultados e interpretação
- **Sinais vitais**: se relevantes para o caso

---

### Diagnósticos e Hipóteses
Conclusões diagnósticas estabelecidas ou em investigação.
Formato: Lista não ordenada:
- **Diagnóstico principal**: nome (CID se pertinente)
- **Diagnósticos secundários**: outras condições identificadas
- **Hipóteses em investigação**: suspeitas a esclarecer

---

### Conduta Realizada
Intervenções e tratamentos implementados durante a consulta.
Formato: Lista não ordenada:
- **Medicamentos prescritos**: lista simplificada (nome e posologia básica)
- **Procedimentos realizados**: se aplicável
- **Exames solicitados**: lista de exames pedidos
- **Encaminhamentos**: especialistas ou serviços

---

### Orientações Fornecidas
Recomendações e educação ao paciente.
Formato: Lista não ordenada:
- Instruções sobre uso de medicamentos
- Modificações de estilo de vida
- Sinais de alerta
- Cuidados gerais
- Medidas de prevenção

---

### Plano de Acompanhamento
Seguimento proposto.
Formato: Lista não ordenada:
- **Retorno**: prazo sugerido e objetivo
- **Monitoramento**: o que acompanhar em casa
- **Reavaliação**: quando reavaliar sintomas ou exames

---

### Observações Finais
Informações adicionais pertinentes.
Formato: Texto livre (opcional)`,
    },
    {
        key: 'DECLARACAO_COMPARECIMENTO',
        name: 'Declaração de comparecimento',
        description: 'Declaração de comparecimento à consulta médica com data e horários opcionais.',
        prompt: `### Declaração de Comparecimento

Declaro para os devidos fins que o(a) paciente compareceu a esta consulta médica.

- **Data da consulta**: data em formato extenso
- **Horário de entrada**: se mencionado (opcional)
- **Horário de saída**: se mencionado (opcional)

Este documento serve para os fins que se fizerem necessários.`,
    },
    {
        key: 'RECOMENDACOES',
        name: 'Orientações ao paciente',
        description: 'Orientações e recomendações ao paciente em linguagem acessível sobre dieta, atividade física, medicamentos e retorno.',
        prompt: `### Orientações ao Paciente

Lista numerada de orientações claras e acessíveis para o paciente.

Incluir orientações sobre:
1. Dieta e alimentação (restrições específicas)
2. Atividade física (tipo, frequência, duração)
3. Cuidados gerais e repouso
4. Uso correto dos medicamentos prescritos
5. Monitoramento em casa (pressão, glicemia, peso, etc.)
6. Sinais de alerta para retorno imediato
7. Data sugerida para retorno

Usar linguagem simples e direta, evitando jargão médico.`,
    },
];
@Injectable()
export class PrismaDocumentTemplateRepository implements DocumentTemplateRepository {
    constructor(private readonly prisma: PrismaService) { }
    async ensureDefaultTemplates(userId: string): Promise<void> {
        const existing = await this.prisma.documentTemplate.findMany({
            where: { userId, isSystem: true },
            select: { id: true },
        });
        if (existing.length === DEFAULT_TEMPLATES.length) {
            return;
        }
        await Promise.all(DEFAULT_TEMPLATES.map((tpl) => this.prisma.documentTemplate.upsert({
            where: { userId_key: { userId, key: tpl.key } },
            update: {},
            create: {
                userId,
                key: tpl.key,
                name: tpl.name,
                description: tpl.description,
                prompt: tpl.prompt,
                isActive: true,
                isSystem: true,
            },
        })));
    }
    async list(input: ListDocumentTemplatesInput): Promise<DocumentTemplateEntity[]> {
        const search = input.search?.trim() || null;
        const where: any = {
            userId: input.userId,
            ...(input.onlyActive !== undefined ? { isActive: input.onlyActive } : {}),
            ...(search
                ? {
                    OR: [
                        { name: { contains: search, mode: 'insensitive' } },
                        { description: { contains: search, mode: 'insensitive' } },
                    ],
                }
                : {}),
        };
        if (input.isSystem !== null && input.isSystem !== undefined) {
            where.isSystem = input.isSystem;
        }
        const rows = await this.prisma.documentTemplate.findMany({
            where,
            orderBy: [{ isSystem: 'desc' }, { createdAt: 'asc' }],
        });
        return rows.map(toEntity);
    }
    async findById(id: string, userId: string): Promise<DocumentTemplateEntity | null> {
        const row = await this.prisma.documentTemplate.findFirst({
            where: { id, userId },
        });
        return row ? toEntity(row) : null;
    }
    async create(input: CreateDocumentTemplateInput): Promise<DocumentTemplateEntity> {
        const isUserAuthored = !(input.isSystem ?? false);
        const creator = async (tx: any) => tx.documentTemplate.create({
            data: {
                userId: input.userId,
                key: input.key,
                name: input.name,
                description: input.description ?? null,
                prompt: input.prompt,
                isActive: input.isActive ?? true,
                isSystem: input.isSystem ?? false,
            },
        });
        const created = isUserAuthored
            ? await this.prisma.fencedWrite(input.userId, creator)
            : await creator(this.prisma);
        return toEntity(created);
    }
    async update(id: string, userId: string, input: UpdateDocumentTemplateInput): Promise<DocumentTemplateEntity> {
        const updated = await this.prisma.fencedWrite(userId, (tx) => tx.documentTemplate.update({
            where: { id, userId },
            data: {
                ...(input.name !== undefined ? { name: input.name } : {}),
                ...(input.description !== undefined ? { description: input.description } : {}),
                ...(input.prompt !== undefined ? { prompt: input.prompt } : {}),
                ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
            },
        }));
        return toEntity(updated);
    }
    async delete(id: string, userId: string): Promise<void> {
        await this.prisma.fencedWrite(userId, (tx) => tx.documentTemplate.delete({
            where: { id, userId },
        }));
    }
    async toggleActive(id: string, userId: string, isActive: boolean): Promise<DocumentTemplateEntity> {
        const updated = await this.prisma.fencedWrite(userId, (tx) => tx.documentTemplate.update({
            where: { id, userId },
            data: { isActive },
        }));
        return toEntity(updated);
    }
    async duplicate(sourceId: string, userId: string, input: CreateDocumentTemplateInput): Promise<DocumentTemplateEntity> {
        return this.create(input);
    }
    async incrementUsage(input: {
        id: string;
        userId: string;
    }): Promise<void> {
        await this.prisma.fencedWrite(input.userId, (tx) => tx.documentTemplate.update({
            where: { id: input.id, userId: input.userId },
            data: {
                usageCount: { increment: 1 },
            },
        }));
    }
}
function toEntity(row: any): DocumentTemplateEntity {
    return {
        id: String(row.id),
        userId: String(row.userId),
        key: String(row.key),
        name: String(row.name),
        description: row.description ?? null,
        prompt: String(row.prompt),
        isActive: Boolean(row.isActive),
        isSystem: Boolean(row.isSystem ?? false),
        usageCount: Number(row.usageCount ?? 0),
        createdAt: row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt),
        updatedAt: row.updatedAt instanceof Date ? row.updatedAt : new Date(row.updatedAt),
    };
}
