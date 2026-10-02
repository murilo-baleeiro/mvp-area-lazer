"use client";

import { useEffect, useState } from "react";
import * as Icons from "lucide-react";
import Image from "next/image";

type WaStatus = {
  isConnected: boolean;
  isInitializing: boolean;
  qrCodeUrl: string | null;
};

export default function WaConnection() {
  const [status, setStatus] = useState<WaStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    try {
      const res = await fetch("/api/whatsapp/status");
      const data = await res.json();
      setStatus(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(() => {
      if (!status?.isConnected) {
        fetchStatus();
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [status?.isConnected]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Icons.Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
        <p className="mt-4 text-sm text-gray-500">Verificando status da conexão...</p>
      </div>
    );
  }

  if (status?.isConnected) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
          <Icons.Check className="w-8 h-8 text-green-600" />
        </div>
        <h2 className="text-lg font-semibold text-gray-900">WhatsApp Conectado!</h2>
        <p className="mt-2 text-sm text-gray-500 max-w-sm">
          O número principal já está vinculado. A plataforma está escutando novas mensagens e as respostas automáticas estão ativadas.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-6 text-center">
      <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-6">
        <Icons.Smartphone className="w-8 h-8 text-blue-600" />
      </div>
      <h2 className="text-lg font-semibold text-gray-900">Vincular Aparelho</h2>
      <p className="mt-2 text-sm text-gray-500 max-w-md mb-8">
        Para vincular, abra o WhatsApp no celular principal do estabelecimento, vá em <strong>Aparelhos Conectados</strong>, toque em <strong>Conectar um aparelho</strong> e aponte a câmera para o código abaixo:
      </p>

      {status?.qrCodeUrl ? (
        <div className="p-4 bg-white border border-gray-200 rounded-xl shadow-sm">
          <Image src={status.qrCodeUrl} alt="QR Code WhatsApp" width={256} height={256} className="rounded-lg" />
        </div>
      ) : status?.isInitializing ? (
        <div className="flex flex-col items-center justify-center py-12">
          <Icons.Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
          <p className="mt-4 text-sm text-gray-500">Gerando QR Code...</p>
        </div>
      ) : (
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl">
          <p className="text-sm text-gray-500">Aguardando geração do código...</p>
        </div>
      )}
    </div>
  );
}
