import { useMemo, useState } from "react";
import { Check, Search } from "lucide-react";
import { motion } from "framer-motion";
import {
  buttonTapVariants,
  cardItemVariants,
  staggerContainerVariants,
} from "../../../../utils/motionVariants";
import { type RoleChoice } from "./roleCatalog";

interface StepRoleCardsProps {
  choices: RoleChoice[];
  selectedKey: string;
  onSelect: (key: string) => void;
  disabled?: boolean;
}

export function StepRoleCards({
  choices,
  selectedKey,
  onSelect,
  disabled = false,
}: StepRoleCardsProps) {
  const [query, setQuery] = useState("");
  const showSearch = choices.length > 4;

  const filteredChoices = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return choices;
    return choices.filter(
      (c) =>
        c.cardCaption.toLowerCase().includes(q) ||
        c.label.toLowerCase().includes(q) ||
        c.shortTag.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q),
    );
  }, [choices, query]);

  return (
    <div className="flex flex-col gap-3.5">
      <h3 className="m-0 text-sm font-bold text-strong">
        Pilih Peran Akun yang Akan Didaftarkan
      </h3>

      {showSearch && (
        <div className="relative">
          <Search
            size={15}
            className="text-soft absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari peran atau deskripsi wewenang..."
            aria-label="Cari peran akun"
            className="w-full h-10 pl-9.5 pr-3.5 rounded-lg border border-fco-border dark:border-fco-border-dark surface-card text-sm text-strong placeholder:text-soft focus:outline-none focus:border-fco-blue focus:ring-2 focus:ring-fco-blue/15"
          />
        </div>
      )}

      {filteredChoices.length === 0 ? (
        <div className="p-6 rounded-lg surface-inset border border-dashed border-fco-border dark:border-fco-border-dark text-center text-xs text-soft">
          Tidak ada peran yang cocok dengan pencarian &ldquo;{query.trim()}&rdquo;.
        </div>
      ) : (
        <motion.div
          variants={staggerContainerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch"
        >
          {filteredChoices.map((choice) => {
            const isSelected = choice.key === selectedKey;
            return (
              <motion.button
                key={choice.key}
                type="button"
                disabled={disabled}
                variants={cardItemVariants}
                whileTap={buttonTapVariants}
                onClick={() => onSelect(choice.key)}
                aria-pressed={isSelected}
                className={`relative group h-full px-4 pt-6 pb-5 rounded-lg border-2 text-center cursor-pointer transition-all duration-150 flex flex-col items-center justify-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fco-blue/30 disabled:opacity-60 disabled:cursor-not-allowed ${
                  isSelected ? choice.cardSelectedClass : choice.cardClass
                }`}
              >
                <span
                  className={`absolute top-3 right-3 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                    isSelected
                      ? choice.checkClass
                      : "border-slate-300/90 dark:border-slate-600 bg-white/80 dark:bg-slate-900/60"
                  }`}
                  aria-hidden="true"
                >
                  {isSelected && <Check size={12} strokeWidth={3} />}
                </span>

                <span
                  className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                    isSelected ? choice.iconBoxSelectedClass : choice.iconBoxClass
                  }`}
                >
                  {choice.icon}
                </span>

                <div className="flex flex-col items-center gap-1 min-w-0">
                  <div
                    className={`text-sm font-bold leading-snug ${choice.titleClass}`}
                  >
                    {choice.cardCaption}
                  </div>
                  <p className="m-0 text-xs text-soft leading-relaxed">
                    {choice.description}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </motion.div>
      )}
    </div>
  );
}
