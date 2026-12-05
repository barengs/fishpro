import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { FormField, inputCls } from "../../FormField";
import { SelectField } from "../../ui";
import { type ShipFormData } from "../../shipFormTypes";
import { type Owner } from "../../../services/owners";
import { type Captain } from "../../../services/captains";
import { authService } from "../../../services/auth";

interface StepShipIdentityProps {
  form: ShipFormData;
  setForm: React.Dispatch<React.SetStateAction<ShipFormData>>;
  owners: Owner[];
  captains: Captain[];
  loadingOptions: boolean;
  editingShipId?: number;
  fixedOwnerId?: number;
}

export function StepShipIdentity({
  form,
  setForm,
  owners,
  captains,
  loadingOptions,
  editingShipId,
  fixedOwnerId,
}: StepShipIdentityProps) {
  const storedUser = authService.getStoredUser();
  const fallbackOwnerLabel =
    storedUser?.profile?.full_name ||
    storedUser?.profile?.name ||
    storedUser?.username ||
    `Pemilik #${fixedOwnerId}`;

  const ownerOptions = fixedOwnerId
    ? [
        {
          value: fixedOwnerId,
          label:
            owners.find((o) => o.id === fixedOwnerId)?.full_name ||
            fallbackOwnerLabel,
        },
      ]
    : [
        { value: "", label: "— Pilih Pemilik Kapal —" },
        ...owners.map((o) => {
          const otherShips = (o.ships || []).filter(
            (s) => s.id !== editingShipId,
          );
          const typeLabel = o.owner_type === "company" ? "PT" : "Perorangan";
          const shipStatus =
            otherShips.length > 0
              ? `${otherShips.length} kapal`
              : "Belum ada kapal";
          return {
            value: o.id,
            label: `${o.full_name} (${typeLabel}) · ${shipStatus}`,
          };
        }),
      ];

  const captainOptions = [
    { value: "", label: "— Belum ada nahkoda —" },
    ...captains.map((c) => {
      const otherShips = (c.ships || []).filter((s) => s.id !== editingShipId);
      const activeOther = otherShips.filter((s) => s.active);
      const statusHint =
        activeOther.length > 0
          ? `Sudah di kapal: ${activeOther.map((s) => s.name).join(", ")}`
          : otherShips.length > 0
            ? `Nonaktif di: ${otherShips.map((s) => s.name).join(", ")}`
            : "Tersedia";
      return {
        value: c.id,
        label: `${c.full_name} (${c.license_number}) · ${statusHint}`,
      };
    }),
  ];

  const selectedOwner = owners.find(
    (o) => String(o.id) === String(fixedOwnerId || form.owner),
  );
  const ownerOtherShips = (selectedOwner?.ships || []).filter(
    (s) => s.id !== editingShipId,
  );

  const selectedCaptain = captains.find(
    (c) => String(c.id) === String(form.captain),
  );
  const captainOtherShips = (selectedCaptain?.ships || []).filter(
    (s) => s.id !== editingShipId,
  );
  const captainActiveShips = captainOtherShips.filter((s) => s.active);

  return (
    <div className="flex flex-col gap-3.5">
      <FormField label="Nama kapal" htmlFor="wz-name" required>
        <input
          id="wz-name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Contoh: KM Samudra Jaya"
          className={inputCls}
        />
      </FormField>

      <FormField
        label="Nomor registrasi"
        htmlFor="wz-reg"
        required
        hint="Unik, format: REG-XXXX"
      >
        <input
          id="wz-reg"
          value={form.registration_number}
          onChange={(e) =>
            setForm({ ...form, registration_number: e.target.value })
          }
          placeholder="Contoh: REG-0412"
          className={inputCls}
        />
      </FormField>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
        <div className="flex flex-col gap-1.5">
          <SelectField
            label="Pemilik Kapal"
            id="wz-owner"
            searchable={!fixedOwnerId}
            searchPlaceholder="Cari nama pemilik..."
            disabled={loadingOptions || Boolean(fixedOwnerId)}
            placeholder={
              loadingOptions ? "Memuat pemilik..." : "— Pilih Pemilik Kapal —"
            }
            value={fixedOwnerId ? String(fixedOwnerId) : form.owner || ""}
            onChange={(e) => setForm({ ...form, owner: e.target.value })}
            options={ownerOptions}
          />
          {selectedOwner && (
            <div
              className={`flex items-start gap-1.5 px-2.5 py-2 rounded-lg text-[11.5px] leading-snug border ${
                ownerOtherShips.length > 0
                  ? "bg-blue-50/80 dark:bg-blue-950/30 border-blue-200/80 dark:border-blue-800/50 text-blue-800 dark:text-blue-200"
                  : "bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700 text-subtext dark:text-slate-300"
              }`}
            >
              <Info size={13} className="shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {ownerOtherShips.length > 0
                  ? `Sudah terdaftar di ${ownerOtherShips.length} kapal (${ownerOtherShips
                      .map((s) => s.name)
                      .join(", ")}). Kapal ini akan ditambahkan ke armadanya.`
                  : "Belum memiliki kapal terdaftar sebelumnya."}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <SelectField
            label="Nahkoda"
            id="wz-captain"
            searchable
            searchPlaceholder="Cari nama atau nomor lisensi..."
            disabled={loadingOptions}
            placeholder={
              loadingOptions ? "Memuat nahkoda..." : "— Belum ada nahkoda —"
            }
            value={form.captain || ""}
            onChange={(e) => setForm({ ...form, captain: e.target.value })}
            options={captainOptions}
          />
          {selectedCaptain && (
            <div
              className={`flex items-start gap-1.5 px-2.5 py-2 rounded-lg text-[11.5px] leading-snug border ${
                captainActiveShips.length > 0
                  ? "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300"
                  : captainOtherShips.length > 0
                    ? "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300"
                    : "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-300"
              }`}
            >
              {captainActiveShips.length > 0 || captainOtherShips.length > 0 ? (
                <AlertTriangle
                  size={13}
                  className="shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              ) : (
                <CheckCircle2
                  size={13}
                  className="shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              )}
              <span>
                {captainActiveShips.length > 0
                  ? `Sudah bertugas di kapal aktif: ${captainActiveShips
                      .map((s) => `${s.name} (${s.registration_number})`)
                      .join(", ")}. Pilih nahkoda yang belum bertugas.`
                  : captainOtherShips.length > 0
                    ? `Pernah tercatat di kapal nonaktif (${captainOtherShips
                        .map((s) => s.name)
                        .join(", ")}), tersedia untuk ditugaskan.`
                    : "Tersedia dan belum ditugaskan di kapal mana pun."}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
