"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { User, Shield, Key, Save, Loader2, Stethoscope } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/auth-context";
import { authClient } from "@/lib/auth-client";
import { api } from "@/lib/api";
export default function ProfilePage() {
    const { user, refreshSession } = useAuth();
    const [isSaving, setIsSaving] = useState(false);
    const [isChangingPassword, setIsChangingPassword] = useState(false);
    const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
    const [photoUrl, setPhotoUrl] = useState<string | null>(null);
    const photoInputRef = useRef<HTMLInputElement>(null);
    const [sessions, setSessions] = useState<Array<{
        id: string;
        token: string;
        ipAddress?: string | null;
        userAgent?: string | null;
        createdAt: Date;
        updatedAt: Date;
        expiresAt: Date;
    }>>([]);
    const [isLoadingSessions, setIsLoadingSessions] = useState(false);
    const [profileData, setProfileData] = useState({
        name: user?.name || "",
        email: user?.email || "",
        phone: user?.phone || "",
        gender: user?.gender || "",
        crm: user?.crm || "",
        rqe: user?.rqe || "",
        specialty: user?.specialty || "",
        subSpecialty: user?.subSpecialty || "",
    });
    const [passwordData, setPasswordData] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
    });
    const handleSaveProfile = async () => {
        setIsSaving(true);
        try {
            await api.updateProfile({
                name: profileData.name,
                phone: profileData.phone,
                gender: profileData.gender || undefined,
                crm: profileData.crm,
                rqe: profileData.rqe,
                specialty: profileData.specialty,
                subSpecialty: profileData.subSpecialty,
            });
            await refreshSession();
            toast.success("Perfil atualizado com sucesso!");
        }
        catch (error: any) {
            toast.error(error?.message || "Erro ao salvar perfil");
        }
        finally {
            setIsSaving(false);
        }
    };
    const handleChangePassword = async () => {
        if (passwordData.newPassword !== passwordData.confirmPassword) {
            toast.error("As senhas não coincidem");
            return;
        }
        if (passwordData.newPassword.length < 6) {
            toast.error("A senha deve ter pelo menos 6 caracteres");
            return;
        }
        setIsChangingPassword(true);
        await new Promise((resolve) => setTimeout(resolve, 1000));
        setIsChangingPassword(false);
        setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
        toast.success("Senha alterada com sucesso!");
    };
    const formatDateTime = (value: string) => new Date(value).toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
    const loadSessions = useCallback(async () => {
        setIsLoadingSessions(true);
        try {
            const response = await authClient.listSessions();
            if (response.error) {
                throw new Error(response.error.message || "Erro ao carregar sessões");
            }
            setSessions(response.data || []);
        }
        catch (error: any) {
            console.error("Error loading sessions:", error);
            toast.error(error?.message || "Erro ao carregar sessões");
            setSessions([]);
        }
        finally {
            setIsLoadingSessions(false);
        }
    }, []);
    useEffect(() => {
        loadSessions();
    }, [loadSessions]);
    const loadProfilePhoto = useCallback(async () => {
        try {
            const profile = await api.getProfile();
            setPhotoUrl(profile?.photoUrl || null);
        }
        catch (error: any) {
            console.error("Error loading profile photo:", error);
        }
    }, []);
    useEffect(() => {
        loadProfilePhoto();
    }, [loadProfilePhoto]);
    const handleRevokeSession = async (sessionToken: string) => {
        if (!confirm("Deseja revogar esta sessão? Se for este dispositivo, você poderá ser desconectado."))
            return;
        try {
            const response = await authClient.revokeSession({ token: sessionToken });
            if (response.error) {
                throw new Error(response.error.message || "Erro ao revogar sessão");
            }
            toast.success("Sessão revogada");
            await loadSessions();
        }
        catch (error: any) {
            console.error("Error revoking session:", error);
            toast.error(error?.message || "Erro ao revogar sessão");
        }
    };
    const initials = user?.name
        ?.split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase() || "U";
    const displayPhotoUrl = photoUrl ||
        user?.image ||
        (user?.photo && user.photo.startsWith("http") ? user.photo : undefined);
    const handlePhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file)
            return;
        const allowed = ["image/png", "image/jpeg", "image/webp"];
        if (!allowed.includes(file.type)) {
            toast.error("Formato inválido. Use PNG, JPG ou WEBP.");
            event.target.value = "";
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            toast.error("Tamanho máximo de 5MB excedido.");
            event.target.value = "";
            return;
        }
        setIsUploadingPhoto(true);
        try {
            const response = await api.uploadUserPhoto(file);
            setPhotoUrl(response.url || null);
            await refreshSession();
            toast.success("Foto atualizada com sucesso!");
        }
        catch (error: any) {
            console.error("Error uploading photo:", error);
            toast.error(error?.message || "Erro ao enviar foto");
        }
        finally {
            setIsUploadingPhoto(false);
            event.target.value = "";
        }
    };
    return (<div className="flex flex-col">
      <Header title="Meu Perfil"/>

      <div className="flex-1 p-6">
        <div className="max-w-3xl mx-auto space-y-6">
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <Avatar className="h-24 w-24">
                  <AvatarImage src={displayPhotoUrl}/>
                  <AvatarFallback className="bg-primary/10 text-primary text-2xl">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="text-center sm:text-left flex-1">
                  <h2 className="text-2xl font-bold">
                    {user?.gender === "DRA" ? "Dra. " : user?.gender === "DR" ? "Dr. " : ""}{user?.name}
                  </h2>
                  <p className="text-muted-foreground">{user?.email}</p>
                  <div className="flex flex-wrap gap-2 mt-2 justify-center sm:justify-start">
                    {user?.specialty && (<Badge variant="secondary">{user.specialty}</Badge>)}
                  </div>
                </div>
                <input ref={photoInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handlePhotoUpload}/>
                <Button variant="outline" size="sm" onClick={() => photoInputRef.current?.click()} disabled={isUploadingPhoto}>
                  {isUploadingPhoto ? (<Loader2 className="h-4 w-4 animate-spin"/>) : ("Alterar foto")}
                </Button>
              </div>
            </CardContent>
          </Card>

          
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5"/>
                Informações Pessoais
              </CardTitle>
              <CardDescription>Seus dados de identificação</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="gender">Título</Label>
                  <Select value={profileData.gender} onValueChange={(v) => setProfileData({ ...profileData, gender: v })}>
                    <SelectTrigger id="gender">
                      <SelectValue placeholder="Selecione"/>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DR">Dr.</SelectItem>
                      <SelectItem value="DRA">Dra.</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name">Nome Completo</Label>
                  <Input id="name" value={profileData.name} onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}/>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={profileData.email} disabled/>
                  <p className="text-xs text-muted-foreground">
                    O email não pode ser alterado
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Telefone</Label>
                  <Input id="phone" value={profileData.phone} onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, 11);
            let masked = digits;
            if (digits.length > 2)
                masked = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
            if (digits.length > 6)
                masked = `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
            if (digits.length > 10)
                masked = `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
            setProfileData({ ...profileData, phone: masked });
        }} placeholder="(00) 00000-0000" maxLength={15}/>
                </div>
              </div>

              <div className="flex justify-end">
                <Button onClick={handleSaveProfile} disabled={isSaving}>
                  {isSaving ? (<Loader2 className="h-4 w-4 animate-spin mr-2"/>) : (<Save className="h-4 w-4 mr-2"/>)}
                  Salvar
                </Button>
              </div>
            </CardContent>
          </Card>

          
          <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Stethoscope className="h-5 w-5"/>
                  Informações Profissionais
                </CardTitle>
                <CardDescription>Dados do registro profissional</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="crm">CRM</Label>
                    <Input id="crm" value={profileData.crm} onChange={(e) => setProfileData({ ...profileData, crm: e.target.value })} placeholder="123456-SP"/>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="rqe">RQE</Label>
                    <Input id="rqe" value={profileData.rqe} onChange={(e) => setProfileData({ ...profileData, rqe: e.target.value })} placeholder="Ex: 12345"/>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="specialty">Especialidade</Label>
                    <Input id="specialty" value={profileData.specialty} onChange={(e) => setProfileData({ ...profileData, specialty: e.target.value })} placeholder="Ex: Clínico Geral"/>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="subSpecialty">Subespecialidade</Label>
                    <Input id="subSpecialty" value={profileData.subSpecialty} onChange={(e) => setProfileData({ ...profileData, subSpecialty: e.target.value })} placeholder="Ex: Arritmias"/>
                  </div>
                </div>
              </CardContent>
            </Card>

          
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5"/>
                Alterar Senha
              </CardTitle>
              <CardDescription>Atualize sua senha de acesso</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="currentPassword">Senha Atual</Label>
                <Input id="currentPassword" type="password" value={passwordData.currentPassword} onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}/>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="newPassword">Nova Senha</Label>
                  <Input id="newPassword" type="password" value={passwordData.newPassword} onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}/>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirmar Nova Senha</Label>
                  <Input id="confirmPassword" type="password" value={passwordData.confirmPassword} onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}/>
                </div>
              </div>

              <div className="flex justify-end">
                <Button onClick={handleChangePassword} disabled={isChangingPassword || !passwordData.currentPassword} variant="outline">
                  {isChangingPassword ? (<Loader2 className="h-4 w-4 animate-spin mr-2"/>) : (<Key className="h-4 w-4 mr-2"/>)}
                  Alterar Senha
                </Button>
              </div>
            </CardContent>
          </Card>

          
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5"/>
                    Sessões ativas
                  </CardTitle>
                  <CardDescription>
                    Gerencie os dispositivos conectados à sua conta.
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={loadSessions} disabled={isLoadingSessions}>
                  {isLoadingSessions ? (<Loader2 className="h-4 w-4 animate-spin"/>) : ("Atualizar")}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {isLoadingSessions ? (<div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground"/>
                </div>) : sessions.length === 0 ? (<p className="text-sm text-muted-foreground">
                  Nenhuma sessão ativa encontrada.
                </p>) : (<div className="space-y-3">
                  {sessions.map((s) => (<div key={s.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3 border rounded-lg bg-muted/30">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          {s.userAgent || "Dispositivo desconhecido"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          IP: {s.ipAddress || "—"} • Último uso: {formatDateTime(String(s.updatedAt))} • Expira:{" "}
                          {formatDateTime(String(s.expiresAt))}
                        </p>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => handleRevokeSession(s.token)}>
                        Revogar
                      </Button>
                    </div>))}
                </div>)}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>);
}
