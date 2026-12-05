import { Eye, Pencil, Trash2 } from "lucide-react";

export function CrudActions({
  onDetail,
  onEdit,
  onDelete,
}: {
  onDetail?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  return (
    <div
      className="flex items-center gap-2 justify-end shrink-0"
      onClick={(e) => e.stopPropagation()}
    >
      {onDetail && (
        <button
          type="button"
          onClick={onDetail}
          title="Lihat rincian"
          aria-label="Lihat rincian"
          className="w-9 h-9 rounded-[9px] border-none bg-[#2563eb] hover:brightness-110 active:scale-95 text-white flex items-center justify-center cursor-pointer transition-all shadow-none"
        >
          <Eye size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      )}
      {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          title="Ubah data"
          aria-label="Ubah data"
          className="w-9 h-9 rounded-[9px] border-none bg-[#f59e0b] hover:brightness-110 active:scale-95 text-white flex items-center justify-center cursor-pointer transition-all shadow-none"
        >
          <Pencil size={15} strokeWidth={2.2} aria-hidden="true" />
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          title="Hapus"
          aria-label="Hapus"
          className="w-9 h-9 rounded-[9px] border-none bg-[#e11d48] hover:brightness-110 active:scale-95 text-white flex items-center justify-center cursor-pointer transition-all shadow-none"
        >
          <Trash2 size={15} strokeWidth={2.2} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
