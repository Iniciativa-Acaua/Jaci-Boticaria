"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import Modal from "@/components/admin/Modal";
import UserForm from "./UserForm";

export default function NewUserButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-medium text-white transition hover:bg-rose"
      >
        <Plus size={16} /> Novo usuário
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Novo usuário">
        <UserForm onDone={() => setOpen(false)} />
      </Modal>
    </>
  );
}