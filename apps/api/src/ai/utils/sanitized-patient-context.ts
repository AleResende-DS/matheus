export function buildSanitizedPatientContext(patient: any) {
    if (!patient)
        return {};
    const birthDate = patient?.birthDate ? new Date(patient.birthDate) : undefined;
    const age = birthDate ? calculateAge(birthDate) : undefined;
    const md = patient?.medicalData ?? {};
    const genderMap: Record<string, 'MALE' | 'FEMALE' | 'OTHER'> = {
        male: 'MALE',
        female: 'FEMALE',
        intersex: 'OTHER',
    };
    return {
        age,
        gender: genderMap[md.biologicalGender as string] ?? undefined,
        allergies: Array.isArray(md.allergies) && md.allergies.length > 0
            ? md.allergies.join(', ')
            : undefined,
        bloodType: md.bloodType || undefined,
        notes: md.observations || undefined,
        conditions: Array.isArray(md.activeDiagnoses) && md.activeDiagnoses.length > 0
            ? md.activeDiagnoses
            : undefined,
        chronicMedications: Array.isArray(md.activeMedications) && md.activeMedications.length > 0
            ? md.activeMedications
            : undefined,
    };
}
export function calculateAge(birthDate: Date): number {
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age;
}
