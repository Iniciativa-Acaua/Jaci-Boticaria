"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import Modal from "@/components/admin/Modal";
import CouponForm from "./CouponForm";

export default function NewCouponButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-full border border-ink/20 bg-white px-6 py-3 text-sm font-medium transition hover:border-rose hover:text-rose"
      >
        <Plus size={16} /> Cupom personalizado
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Novo cupom">
        <CouponForm onDone={() => setOpen(false)} />
      </Modal>
    </>
  );
}