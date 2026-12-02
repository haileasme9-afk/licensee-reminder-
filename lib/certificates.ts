import { daysUntil } from "./date";
import type { Certificate, CertificateStatus } from "./types";

export function getCertificateStatus(
  certificate: Certificate,
  warningDays = 30
): CertificateStatus {
  if (certificate.status === "archived") return "archived";
  const days = daysUntil(certificate.expiresAt);
  if (days < 0) return "expired";
  if (days <= warningDays) return "expiring";
  return "valid";
}
