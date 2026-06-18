'use client';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { TagInput } from './tag-input';
import type { PatientMedicalData } from '@yourbrand/shared';
interface MedicalDataFieldsProps {
    value: PatientMedicalData;
    onChange: (data: PatientMedicalData) => void;
}
const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export function MedicalDataFields({ value, onChange }: MedicalDataFieldsProps) {
    const update = (partial: Partial<PatientMedicalData>) => {
        onChange({ ...value, ...partial });
    };
    return (<div className="space-y-5">
      
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label>Gênero biológico</Label>
          <Select value={value.biologicalGender || ''} onValueChange={(v) => update({ biologicalGender: v as any })}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione"/>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="male">Masculino</SelectItem>
              <SelectItem value="female">Feminino</SelectItem>
              <SelectItem value="intersex">Intersexo</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Tipo sanguíneo</Label>
          <Select value={value.bloodType || ''} onValueChange={(v) => update({ bloodType: v })}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione"/>
            </SelectTrigger>
            <SelectContent>
              {BLOOD_TYPES.map((bt) => (<SelectItem key={bt} value={bt}>{bt}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Separator />

      
      <div className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Condições e alergias
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>Alergias</Label>
            <TagInput value={value.allergies || []} onChange={(v) => update({ allergies: v })} placeholder="Ex: Dipirona, Latex..."/>
          </div>
          <div>
            <Label>Diagnósticos ativos</Label>
            <TagInput value={value.activeDiagnoses || []} onChange={(v) => update({ activeDiagnoses: v })} placeholder="Ex: HAS, DM2..."/>
          </div>
        </div>
        <div>
          <Label>Medicamentos em uso</Label>
          <TagInput value={value.activeMedications || []} onChange={(v) => update({ activeMedications: v })} placeholder="Ex: Losartana 50mg, Metformina 850mg..."/>
        </div>
      </div>

      <Separator />

      
      <div className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Histórico
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>Pessoal</Label>
            <TagInput value={value.personalHistory || []} onChange={(v) => update({ personalHistory: v })} placeholder="Ex: Tabagismo, Etilismo..."/>
          </div>
          <div>
            <Label>Familiar</Label>
            <TagInput value={value.familyHistory || []} onChange={(v) => update({ familyHistory: v })} placeholder="Ex: Ca mama (mae)..."/>
          </div>
        </div>
        <div>
          <Label>Cirúrgico</Label>
          <TagInput value={value.surgicalHistory || []} onChange={(v) => update({ surgicalHistory: v })} placeholder="Ex: Apendicectomia 2019..."/>
        </div>
      </div>

      <Separator />

      
      <div>
        <Label>Observações</Label>
        <Textarea value={value.observations || ''} onChange={(e) => update({ observations: e.target.value })} placeholder="Observações adicionais sobre o paciente..." rows={2} className="min-h-0 resize-none"/>
      </div>
    </div>);
}
