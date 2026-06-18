import { tool } from 'ai';
import { z } from 'zod';
const CalculatorType = z.enum([
    'creatinine_clearance',
    'bmi',
    'pediatric_dose',
    'gfr',
    'sodium_correction',
    'renal_dose_adjustment',
]);
export function createMedicalCalculatorTool() {
    return tool({
        description: '[removed]',
        inputSchema: z.object({
            calculator: CalculatorType.describe('Tipo de cálculo'),
            params: z.record(z.string(), z.number()).describe('Parâmetros numéricos do cálculo (ex: { weight: 70, age: 45, creatinine: 1.2, sex: 1 })'),
        }),
        execute: async ({ calculator, params }) => {
            switch (calculator) {
                case 'creatinine_clearance':
                    return cockcroftGault(params);
                case 'bmi':
                    return calculateBmi(params);
                case 'pediatric_dose':
                    return pediatricDose(params);
                case 'gfr':
                    return estimateGfr(params);
                case 'sodium_correction':
                    return correctSodium(params);
                case 'renal_dose_adjustment':
                    return renalDoseAdjustment(params);
                default:
                    return { error: 'Calculadora não reconhecida' };
            }
        },
    });
}
function cockcroftGault(p: Record<string, number>) {
    const { weight, age, creatinine, sex } = p;
    if (!weight || !age || !creatinine) {
        return { error: 'Parâmetros obrigatórios: weight (kg), age (anos), creatinine (mg/dL), sex (0=feminino, 1=masculino)' };
    }
    const factor = (sex ?? 1) === 0 ? 0.85 : 1;
    const result = ((140 - age) * weight * factor) / (72 * creatinine);
    return {
        calculator: 'Clearance de Creatinina (Cockcroft-Gault)',
        result: Math.round(result * 100) / 100,
        unit: 'mL/min',
        formula: 'CrCl = ((140 - idade) × peso × fator) / (72 × creatinina sérica)',
        reference: 'Cockcroft DW, Gault MH. Nephron. 1976;16(1):31-41',
    };
}
function calculateBmi(p: Record<string, number>) {
    const { weight, height } = p;
    if (!weight || !height) {
        return { error: 'Parâmetros obrigatórios: weight (kg), height (m)' };
    }
    const bmi = weight / (height * height);
    let classification = '';
    if (bmi < 18.5)
        classification = 'Abaixo do peso';
    else if (bmi < 25)
        classification = 'Peso normal';
    else if (bmi < 30)
        classification = 'Sobrepeso';
    else if (bmi < 35)
        classification = 'Obesidade grau I';
    else if (bmi < 40)
        classification = 'Obesidade grau II';
    else
        classification = 'Obesidade grau III';
    return {
        calculator: 'Índice de Massa Corporal (IMC)',
        result: Math.round(bmi * 100) / 100,
        unit: 'kg/m²',
        classification,
        formula: 'IMC = peso / altura²',
        reference: 'WHO. Obesity: preventing and managing the global epidemic. 2000',
    };
}
function pediatricDose(p: Record<string, number>) {
    const { weight, dose_per_kg, frequency } = p;
    if (!weight || !dose_per_kg) {
        return { error: 'Parâmetros obrigatórios: weight (kg), dose_per_kg (mg/kg), frequency (doses/dia, opcional)' };
    }
    const totalDaily = weight * dose_per_kg;
    const freq = frequency || 1;
    const perDose = totalDaily / freq;
    return {
        calculator: 'Dosagem Pediátrica por Peso',
        totalDaily: Math.round(totalDaily * 100) / 100,
        perDose: Math.round(perDose * 100) / 100,
        unit: 'mg',
        frequency: freq,
        formula: 'Dose = peso × dose_por_kg',
    };
}
function estimateGfr(p: Record<string, number>) {
    const { creatinine, age, sex } = p;
    if (!creatinine || !age) {
        return { error: 'Parâmetros obrigatórios: creatinine (mg/dL), age (anos), sex (0=feminino, 1=masculino)' };
    }
    const isFemale = (sex ?? 1) === 0;
    const kappa = isFemale ? 0.7 : 0.9;
    const alpha = isFemale ? -0.241 : -0.302;
    const scrKappa = creatinine / kappa;
    const gfr = 142 *
        Math.pow(Math.min(scrKappa, 1), alpha) *
        Math.pow(Math.max(scrKappa, 1), -1.2) *
        Math.pow(0.9938, age) *
        (isFemale ? 1.012 : 1);
    return {
        calculator: 'Taxa de Filtração Glomerular (CKD-EPI 2021)',
        result: Math.round(gfr * 100) / 100,
        unit: 'mL/min/1.73m²',
        reference: 'Inker LA et al. N Engl J Med. 2021;385(19):1737-1749',
    };
}
function correctSodium(p: Record<string, number>) {
    const { sodium, glucose } = p;
    if (!sodium || !glucose) {
        return { error: 'Parâmetros obrigatórios: sodium (mEq/L), glucose (mg/dL)' };
    }
    const corrected = sodium + 0.016 * (glucose - 100);
    return {
        calculator: 'Correção de Sódio para Hiperglicemia',
        result: Math.round(corrected * 100) / 100,
        unit: 'mEq/L',
        formula: 'Na corrigido = Na medido + 0.016 × (glicose - 100)',
        reference: 'Katz MA. N Engl J Med. 1973;289(16):843-844',
    };
}
function renalDoseAdjustment(p: Record<string, number>) {
    const { gfr } = p;
    if (!gfr) {
        return { error: 'Parâmetro obrigatório: gfr (mL/min)' };
    }
    let stage = '';
    let recommendation = '';
    if (gfr >= 90) {
        stage = 'G1 (Normal)';
        recommendation = 'Dose habitual na maioria dos fármacos';
    }
    else if (gfr >= 60) {
        stage = 'G2 (Leve)';
        recommendation = 'Dose habitual para maioria. Monitorar nefrotóxicos.';
    }
    else if (gfr >= 30) {
        stage = 'G3 (Moderado)';
        recommendation = 'Ajustar dose de fármacos com eliminação renal. Reduzir 25-50%.';
    }
    else if (gfr >= 15) {
        stage = 'G4 (Grave)';
        recommendation = 'Reduzir dose 50-75% para eliminação renal. Evitar nefrotóxicos.';
    }
    else {
        stage = 'G5 (Falência renal)';
        recommendation = 'Consultar tabela específica. Muitos fármacos contraindicados.';
    }
    return {
        calculator: 'Ajuste de Dose Renal',
        gfr,
        stage,
        recommendation,
        reference: 'KDIGO 2012 Clinical Practice Guideline for CKD',
    };
}
