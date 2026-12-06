import { useEffect, useRef, useState } from "react";
import { Modal } from "./Modal";
import { api } from "../services/api";
import type { EntryItem } from "../types";
import { extractReceipt } from "../utils/receipt";
import { Button } from "./ui/Button";

interface BarcodeDetectorInstance {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}

type BarcodeDetectorConstructor = new (options: {
  formats: string[];
}) => BarcodeDetectorInstance;

export function ReceiptScanner({
  close,
  complete,
}: {
  close: () => void;
  complete: (data: {
    description?: string;
    amountCents?: number;
    date?: string;
    items?: EntryItem[];
  }) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const [receiptUrl, setReceiptUrl] = useState("");
  const [reading, setReading] = useState(false);
  const [manual, setManual] = useState(false);
  const [link, setLink] = useState("");

  useEffect(() => {
    if (manual || receiptUrl) return;
    let stopped = false;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const Detector = (
      window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor }
    ).BarcodeDetector;
    async function start() {
      if (!Detector || !navigator.mediaDevices?.getUserMedia) {
        setError(
          "A leitura pela câmera não está disponível neste navegador. Tente outro navegador ou cadastre o lançamento manualmente.",
        );
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        });
        if (stopped) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        const track = stream.getVideoTracks()[0];
        try {
          const capabilities =
            track.getCapabilities() as MediaTrackCapabilities & {
              focusMode?: string[];
            };
          if (capabilities.focusMode?.includes("continuous")) {
            await track.applyConstraints({
              advanced: [
                { focusMode: "continuous" } as MediaTrackConstraintSet,
              ],
            });
          }
        } catch {
          // Automatic focus is optional and depends on the camera and browser.
        }
        if (!video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        const detector = new Detector({ formats: ["qr_code"] });
        const scan = async () => {
          if (stopped || !video.current) return;
          try {
            const codes = await detector.detect(video.current);
            if (codes[0]) {
              const url = new URL(codes[0].rawValue);
              if (
                !["https:", "http:"].includes(url.protocol) ||
                !/(^|\.)gov\.br$/i.test(url.hostname)
              )
                throw new Error("invalid");
              stopped = true;
              stream?.getTracks().forEach((track) => track.stop());
              setReceiptUrl(url.href);
              return;
            }
          } catch {
            if (!stopped)
              setError(
                "Não foi possível ler um link de nota fiscal válido. Tente novamente.",
              );
          }
          if (!stopped) timer = setTimeout(scan, 300);
        };
        void scan();
      } catch {
        if (!stopped)
          setError(
            "Não foi possível acessar a câmera. Confira a permissão e tente novamente.",
          );
      }
    }
    void start();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [manual, receiptUrl]);

  function useLink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const url = new URL(link.trim());
      if (
        !["http:", "https:"].includes(url.protocol) ||
        !/(^|\.)gov\.br$/i.test(url.hostname)
      )
        throw new Error();
      setError("");
      setReceiptUrl(url.href);
    } catch {
      setError("Informe um link válido de nota fiscal da SEFAZ.");
    }
  }

  async function readReceipt() {
    setReading(true);
    setError("");
    try {
      const { html } = await api<{ html: string }>("/folders/receipt", "POST", {
        url: receiptUrl,
      });
      const { description, amountCents, items, date } = extractReceipt(html);
      if (!amountCents)
        throw new Error(
          "A página da SEFAZ não apresentou um valor identificável.",
        );
      complete({ description, amountCents, items, date });
    } catch (error) {
      setError(
        error instanceof Error
          ? `${error.message} Abra a nota e informe o valor e o estabelecimento no lançamento.`
          : "Não foi possível consultar a nota. Abra a nota e informe os dados manualmente.",
      );
    } finally {
      setReading(false);
    }
  }

  return (
    <Modal title="Ler nota fiscal" close={close}>
      <p className="text-muted text-[12px] leading-[1.7] mb-4">
        {manual && !receiptUrl
          ? "Cole o link da nota fiscal para consultá-la."
          : "Aponte a câmera para o QR Code e ajuste a distância até a imagem ficar nítida."}
      </p>
      {!receiptUrl && !manual && (
        <div className="relative overflow-hidden rounded-[12px] bg-black">
          <video
            ref={video}
            muted
            playsInline
            className="w-full min-h-[200px] object-cover"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 w-44 h-44 max-w-[60%] -translate-x-1/2 -translate-y-1/2 border-2 border-white rounded-xl shadow-[0_0_0_999px_#0005]"
          />
        </div>
      )}
      {manual && !receiptUrl && (
        <form onSubmit={useLink} className="space-y-4">
          <label className="flex flex-col gap-2 text-[12px] font-medium">
            Link da SEFAZ
            <input
              autoFocus
              type="url"
              required
              value={link}
              onChange={(event) => setLink(event.target.value)}
              placeholder="https://..."
              className="w-full border border-border rounded-[12px] px-4 py-3 bg-input text-text text-[13px]"
            />
          </label>
          <Button type="submit">Continuar</Button>
        </form>
      )}
      {receiptUrl && (
        <div className="flex flex-wrap gap-3 mt-4">
          <Button
            type="button"
            disabled={reading}
            onClick={() => void readReceipt()}
          >
            {reading ? "Consultando…" : "Consultar nota"}
          </Button>
          <a
            className="text-brand underline text-[12px] self-center"
            href={receiptUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Abrir nota na SEFAZ
          </a>
        </div>
      )}
      {error && (
        <p role="alert" className="text-danger text-[12px] mt-4">
          {error}
        </p>
      )}
      {!receiptUrl && (
        <div className="flex justify-end mt-5">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setError("");
              setManual(!manual);
            }}
          >
            {manual ? "Usar câmera" : "Informar link da SEFAZ"}
          </Button>
        </div>
      )}
    </Modal>
  );
}
