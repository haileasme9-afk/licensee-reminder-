"use client";

import type { CertificateWithUser } from "@/lib/types";
import { getCertificateStatus } from "@/lib/certificates";
import { formatDate } from "@/lib/date";

export default function CertificateReport({
  certificates,
}: {
  certificates: CertificateWithUser[];
}) {
  function downloadCsv() {
    const header = [
      "Certificate",
      "Type",
      "Issuer",
      "Serial or domain",
      "Start date",
      "Expiry date",
      "Status",
      "Owner",
    ];
    const rows = certificates.map((certificate) => [
      certificate.certificateName,
      certificate.certificateType,
      certificate.issuer,
      certificate.serialNumber ?? "",
      certificate.startsAt ?? "",
      certificate.expiresAt,
      getCertificateStatus(certificate),
      certificate.userEmail,
    ]);
    const csv = [header, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "certificates-report.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const active = certificates.filter((certificate) => certificate.status !== "archived");
  const groups = new Map<string, number>();
  for (const certificate of active) {
    groups.set(
      certificate.certificateType,
      (groups.get(certificate.certificateType) ?? 0) + 1
    );
  }
  const maxGroup = Math.max(1, ...groups.values());

  return (
    <div className="space-y-6">
      <section className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Certificates by type</h2>
            <p className="mt-1 text-xs text-slate-500">
              Active and expired certificates, grouped by certificate type.
            </p>
          </div>
          <button type="button" onClick={downloadCsv} className="btn-secondary">
            Export CSV
          </button>
        </div>
        {groups.size === 0 ? (
          <p className="mt-8 text-sm text-slate-500">No certificate data to report yet.</p>
        ) : (
          <div className="mt-6 space-y-4">
            {[...groups.entries()]
              .sort((a, b) => b[1] - a[1])
              .map(([type, count]) => (
                <div key={type}>
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="text-slate-300">{type}</span>
                    <span className="text-slate-500">{count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-600 to-cyan-400"
                      style={{ width: `${(count / maxGroup) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
          </div>
        )}
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-white/[0.06] px-5 py-5 sm:px-6">
          <h2 className="text-lg font-semibold text-white">Expiry report</h2>
          <p className="mt-1 text-xs text-slate-500">
            Certificate status based on today&apos;s date and the 30-day warning window.
          </p>
        </div>
        {active.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-slate-500">
            Add certificates to see your expiry report.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse">
              <thead>
                <tr className="border-b border-white/[0.06] bg-white/[0.02]">
                  <th className="table-head">Certificate</th>
                  <th className="table-head">Issuer</th>
                  <th className="table-head">Type</th>
                  <th className="table-head">Expiry date</th>
                  <th className="table-head">Status</th>
                  <th className="table-head">Owner</th>
                </tr>
              </thead>
              <tbody>
                {active
                  .slice()
                  .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))
                  .map((certificate) => {
                    const status = getCertificateStatus(certificate);
                    return (
                      <tr key={certificate.id} className="border-b border-white/[0.04] last:border-0">
                        <td className="table-cell font-medium text-white">
                          {certificate.certificateName}
                        </td>
                        <td className="table-cell text-xs">{certificate.issuer}</td>
                        <td className="table-cell text-xs">{certificate.certificateType}</td>
                        <td className="table-cell whitespace-nowrap text-xs">
                          {formatDate(certificate.expiresAt)}
                        </td>
                        <td className="table-cell">
                          <span className="badge border border-white/10 bg-white/[0.04] capitalize text-slate-300">
                            {status}
                          </span>
                        </td>
                        <td className="table-cell text-xs text-slate-400">
                          {certificate.userName}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
