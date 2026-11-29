"use client";
import { useRef, useState } from "react";
import { OperationForm } from "@/modules/properties/forms";
import { saveBook } from "./actions";
export function VersionUpload({ id }: { id: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  return (
    <OperationForm
      action={saveBook}
      hidden={{ operation: "version", id }}
      submit="Cargar nueva versión"
    >
      <label
        className="book-drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (input.current && e.dataTransfer.files.length === 1) {
            input.current.files = e.dataTransfer.files;
            setName(e.dataTransfer.files[0].name);
          }
        }}
      >
        Arrastrá un archivo o elegilo desde tu dispositivo
        <input
          ref={input}
          name="file"
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx"
          required
          onChange={(e) => setName(e.currentTarget.files?.[0]?.name ?? "")}
        />
        {name && <small>{name}</small>}
      </label>
      <p className="muted">PDF, PNG, JPG, DOCX o XLSX · hasta 10 MB.</p>
    </OperationForm>
  );
}
