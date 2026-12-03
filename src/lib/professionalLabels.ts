const PENDING_QUALIFICATION_PLACEHOLDER = "ожидает проверки администратором";

export function getProfessionalQualificationLabel(
  qualification: string | null | undefined,
  verificationStatus: string,
): string {
  const normalizedQualification = qualification?.trim();
  if (!normalizedQualification) return "Не указана";

  if (
    verificationStatus === "VERIFIED" &&
    normalizedQualification.toLocaleLowerCase("ru-RU") === PENDING_QUALIFICATION_PLACEHOLDER
  ) {
    return "Квалификация подтверждена";
  }

  return normalizedQualification;
}
