'use client';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
interface AddressData {
    zipCode: string;
    street: string;
    number: string;
    complement: string;
    neighborhood: string;
    city: string;
    state: string;
}
interface AddressFieldsProps {
    value: AddressData;
    onChange: (data: AddressData) => void;
}
export function AddressFields({ value, onChange }: AddressFieldsProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [cepFetched, setCepFetched] = useState(!!value.street);
    const handleCepChange = async (cep: string) => {
        const clean = cep.replace(/\D/g, '');
        const formatted = clean.length > 5 ? `${clean.slice(0, 5)}-${clean.slice(5, 8)}` : clean;
        onChange({ ...value, zipCode: formatted });
        if (clean.length === 8) {
            setIsLoading(true);
            try {
                const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
                const data = await res.json();
                if (data.erro) {
                    toast.error('CEP não encontrado.');
                    setCepFetched(true);
                    return;
                }
                onChange({
                    ...value,
                    zipCode: formatted,
                    street: data.logradouro || '',
                    neighborhood: data.bairro || '',
                    city: data.localidade || '',
                    state: data.uf || '',
                    number: value.number,
                    complement: value.complement,
                });
                setCepFetched(true);
            }
            catch {
                toast.error('Erro ao buscar CEP.');
                setCepFetched(true);
            }
            finally {
                setIsLoading(false);
            }
        }
    };
    return (<div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="w-40">
          <Label>CEP</Label>
          <div className="relative">
            <Input value={value.zipCode} onChange={(e) => handleCepChange(e.target.value)} placeholder="00000-000" maxLength={9}/>
            {isLoading && (<Loader2 className="absolute right-2 top-2.5 h-4 w-4 animate-spin text-muted-foreground"/>)}
          </div>
        </div>
      </div>

      {cepFetched && (<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label>Logradouro</Label>
            <Input value={value.street} onChange={(e) => onChange({ ...value, street: e.target.value })} placeholder="Rua, Av..."/>
          </div>
          <div>
            <Label>Número</Label>
            <Input value={value.number} onChange={(e) => onChange({ ...value, number: e.target.value })} placeholder="123"/>
          </div>
          <div>
            <Label>Complemento</Label>
            <Input value={value.complement} onChange={(e) => onChange({ ...value, complement: e.target.value })} placeholder="Apto, Sala..."/>
          </div>
          <div>
            <Label>Bairro</Label>
            <Input value={value.neighborhood} onChange={(e) => onChange({ ...value, neighborhood: e.target.value })}/>
          </div>
          <div>
            <Label>Cidade</Label>
            <Input value={value.city} onChange={(e) => onChange({ ...value, city: e.target.value })}/>
          </div>
          <div>
            <Label>Estado</Label>
            <Input value={value.state} onChange={(e) => onChange({ ...value, state: e.target.value })} placeholder="SP" maxLength={2}/>
          </div>
        </div>)}
    </div>);
}
