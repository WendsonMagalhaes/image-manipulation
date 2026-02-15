"use client";

import { useState } from "react";
import { motion } from "framer-motion";

const API_URL = "http://127.0.0.1:8000";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [originalPreview, setOriginalPreview] = useState<string | null>(null);
  const [removedPreview, setRemovedPreview] = useState<string | null>(null);
  const [removedBlob, setRemovedBlob] = useState<Blob | null>(null);

  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [modal, setModal] = useState<React.ReactNode | null>(null);

  const openModal = (content: React.ReactNode) => setModal(content);
  const closeModal = () => setModal(null);

  // =============================
  // REMOVER FUNDO
  // =============================
  async function removeBackground() {
    if (!file) return;

    setLoading(true);
    setStatusText("Removendo fundo...");

    const formData = new FormData();
    formData.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}/remove-background`);
    xhr.responseType = "blob";

    xhr.onload = () => {
      setLoading(false);
      const blob = xhr.response;
      setRemovedBlob(blob);
      setRemovedPreview(URL.createObjectURL(blob));
    };

    xhr.onerror = () => {
      setLoading(false);
      openModal(
        <Modal>
          <p>Erro ao remover fundo.</p>
          <Button onClick={closeModal}>Fechar</Button>
        </Modal>
      );
    };

    xhr.send(formData);
  }

  // =============================
  // UPLOAD ORIGINAL
  // =============================
  async function uploadOriginal() {
    if (!file) return;

    setLoading(true);
    setStatusText("Enviando imagem...");

    const formData = new FormData();
    formData.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}/upload-imgbb`);

    xhr.onload = () => {
      setLoading(false);
      const result = JSON.parse(xhr.responseText);
      if (result.imgbb_url) openModal(<LinkModal link={result.imgbb_url} closeModal={closeModal} />);
    };

    xhr.onerror = () => setLoading(false);

    xhr.send(formData);
  }

  // =============================
  // UPLOAD REMOVIDA
  // =============================
  async function uploadRemoved() {
    if (!removedBlob) return;

    setLoading(true);
    setStatusText("Enviando imagem...");

    const formData = new FormData();
    formData.append("file", removedBlob, "removed.png");

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}/upload-imgbb`);

    xhr.onload = () => {
      setLoading(false);
      const result = JSON.parse(xhr.responseText);
      if (result.imgbb_url) openModal(<LinkModal link={result.imgbb_url} closeModal={closeModal} />);
    };

    xhr.onerror = () => setLoading(false);

    xhr.send(formData);
  }

  // =============================
  // DOWNLOAD
  // =============================
  function downloadImage() {
    if (!removedBlob || !file) return;

    const originalName = file.name.replace(/\.[^/.]+$/, "");
    const newName = `${originalName}_sem_fundo.png`;

    const url = URL.createObjectURL(removedBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = newName;
    a.click();
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#0f2027] via-[#203a43] to-[#2c5364] text-white p-6">
      {modal}
      {loading && <FullScreenLoader text={statusText} />}

      <div className="max-w-5xl mx-auto">
        <h1 className="text-4xl font-bold text-center text-cyan-400 mb-10">
          AI Image Processor
        </h1>

        {/* INPUT */}
        <div className="text-center mb-8">
          <label className="cursor-pointer border-2 border-dashed border-cyan-400 rounded-xl px-8 py-6 hover:bg-white/5 transition">
            Clique para escolher imagem
            <input
              type="file"
              hidden
              onChange={(e) => {
                const selected = e.target.files?.[0] || null;
                setFile(selected);
                setRemovedPreview(null);
                if (selected) setOriginalPreview(URL.createObjectURL(selected));
              }}
            />
          </label>
        </div>

        {/* ORIGINAL */}
        {originalPreview && !removedPreview && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
            <img src={originalPreview} className="max-h-[600px] mx-auto rounded-xl shadow-2xl" />

            <div className="flex gap-6 justify-center mt-6 flex-wrap">
              <Button onClick={removeBackground} disabled={loading}>Remover Fundo</Button>
              <Button onClick={uploadOriginal} variant="secondary" disabled={loading}>Enviar para imgbb</Button>
            </div>
          </motion.div>
        )}

        {/* REMOVIDA */}
        {removedPreview && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
            <img src={removedPreview} className="max-h-[600px] mx-auto rounded-xl shadow-2xl" />

            <div className="flex gap-6 justify-center mt-6 flex-wrap">
              <Button onClick={downloadImage} disabled={loading}>Baixar Imagem</Button>
              <Button onClick={uploadRemoved} variant="secondary" disabled={loading}>Subir para imgbb</Button>
            </div>
          </motion.div>
        )}
      </div>
    </main>
  );
}

// =============================
// COMPONENTES
// =============================

function FullScreenLoader({ text }: { text: string }) {
  return (
    <div className="fixed inset-0 bg-black/90 flex flex-col items-center justify-center z-50">
      <div className="w-16 h-16 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mb-4"></div>
      <p className="text-white text-xl">{text}</p>
    </div>
  );
}

function Modal({ children }: any) {
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-6">
      <div className="bg-[#1e1e1e] p-8 rounded-2xl shadow-xl text-center max-w-md w-full space-y-4">{children}</div>
    </div>
  );
}

function Button({ children, onClick, variant = "primary", disabled }: any) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        px-6 py-2 rounded-lg font-bold transition transform
        active:scale-95
        disabled:opacity-50 disabled:cursor-not-allowed
        ${variant === "primary"
          ? "bg-cyan-400 hover:bg-cyan-500 text-black"
          : "bg-gray-600 hover:bg-gray-700 text-white"}
      `}
    >
      {children}
    </button>
  );
}

function LinkModal({ link, closeModal }: any) {
  return (
    <Modal>
      <h2 className="text-lg text-cyan-400 font-bold">Imagem enviada com sucesso!</h2>
      <input value={link} readOnly className="w-full mt-4 p-2 rounded text-black" />
      <Button onClick={() => navigator.clipboard.writeText(link)}>Copiar Link</Button>
      <Button onClick={closeModal} variant="secondary">Fechar</Button>
    </Modal>
  );
}
