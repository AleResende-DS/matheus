import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}
export function formatCPF(cpf: string): string {
    const cleaned = cpf.replace(/\D/g, "");
    return cleaned.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}
export function formatCNPJ(cnpj: string): string {
    const cleaned = cnpj.replace(/\D/g, "");
    return cleaned.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
}
export function formatPhone(phone: string): string {
    const cleaned = phone.replace(/\D/g, "");
    if (cleaned.length === 11) {
        return cleaned.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
    }
    return cleaned.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
}
export function getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12)
        return "Bom dia";
    if (hour < 18)
        return "Boa tarde";
    return "Boa noite";
}
export function formatDate(date: Date): string {
    return new Intl.DateTimeFormat("pt-BR", {
        weekday: "long",
        day: "numeric",
        month: "long",
    }).format(date);
}
export function formatTime(date: Date): string {
    return new Intl.DateTimeFormat("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
    }).format(date);
}
export function formatMinutes(minutes: number): string {
    if (minutes === 0)
        return "—";
    if (minutes < 60)
        return `${minutes} min`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m === 0 ? `${h}h` : `${h}h ${m}min`;
}
export function formatAudioSeconds(seconds: number): string {
    if (seconds === 0)
        return "—";
    return formatMinutes(Math.round(seconds / 60));
}
const WEEKDAY_NAMES_PT = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export function formatProductiveWeekday(weekday: number): string {
    return WEEKDAY_NAMES_PT[weekday] ?? "—";
}
export function formatWords(words: number): string {
    if (words === 0)
        return "—";
    if (words >= 1000)
        return `${(words / 1000).toFixed(1)}k`;
    return words.toString();
}
export function formatRelativeDateTime(datetime: string): string {
    const date = new Date(datetime);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
    const dateDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const timeStr = new Intl.DateTimeFormat("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
    }).format(date);
    if (dateDay.getTime() === today.getTime())
        return `hoje ${timeStr}`;
    if (dateDay.getTime() === yesterday.getTime())
        return `ontem ${timeStr}`;
    const dateStr = new Intl.DateTimeFormat("pt-BR", {
        day: "numeric",
        month: "short",
    }).format(date);
    return `${dateStr} ${timeStr}`;
}
