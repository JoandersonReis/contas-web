import { useEffect, useRef, useState } from "react";
import { Modal } from "./Modal";
import { api } from "../services/api";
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
  complete: (data: { description?: string; amountCents?: number }) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const [receiptUrl, setReceiptUrl] = useState("");
  const [reading, setReading] = useState(false);

  useEffect(() => {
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
          video: { facingMode: "environment" },
        });
        if (stopped) {
          stream.getTracks().forEach((track) => track.stop());
          return;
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
  }, []);

  async function readReceipt() {
    setReading(true);
    setError("");
    try {
      const { html } = await api<{ html: string }>("/folders/receipt", "POST", {
        url: receiptUrl,
      });
      const doc = new DOMParser().parseFromString(html, "text/html");
      const text = doc.body?.innerText || doc.body?.textContent || "";
      const value = text.match(
        /(?:valor\s+(?:total|a\s+pagar)|total\s+(?:da\s+nota|a\s+pagar))\s*(?:R\$)?\s*[:\-]?\s*(?:R\$\s*)?([\d.]+,\d{2})/i,
      )?.[1];
      const amountCents = value
        ? Math.round(Number(value.replace(/\./g, "").replace(",", ".")) * 100)
        : undefined;
      const description =
        doc
          .querySelector("#u20, .txtTopo")
          ?.textContent?.trim()
          .slice(0, 160) || undefined;
      if (
        !amountCents ||
        !Number.isSafeInteger(amountCents) ||
        amountCents > 1000000000
      )
        throw new Error();
      complete({ description, amountCents });
    } catch {
      setError(
        "Não foi possível obter os dados automaticamente. Abra a nota e informe o valor e o estabelecimento no lançamento.",
      );
    } finally {
      setReading(false);
    }
  }

  return (
    <Modal title="Ler nota fiscal" close={close}>
      <p className="text-muted text-[12px] leading-[1.7] mb-4">
        Aponte a câmera para o QR Code da nota fiscal.
      </p>
      {!receiptUrl && (
        <video
          ref={video}
          muted
          playsInline
          className="w-full rounded-[12px] bg-black min-h-[160px]"
        />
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
      <div className="flex justify-end mt-5">
        <Button type="button" variant="secondary" onClick={() => complete({})}>
          Preencher manualmente
        </Button>
      </div>
    </Modal>
  );
}
