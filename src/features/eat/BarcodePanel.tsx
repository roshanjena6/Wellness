import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { barcodeColours } from "@/components/illustration-palette";
import { InfoNote } from "@/components/InfoNote";
import layout from "@/components/layout.module.css";
import { showError } from "@/components/messages/store";
import { Panel } from "@/components/Panel";
import { useForm } from "@/components/useForm";
import { barcodeBars } from "@/domain/barcode";
import type { Food } from "@/domain/types";
import styles from "./eat.module.css";
import { readPhoto, readVideo } from "./scanner";
import { lookUpBarcode } from "./service";

const SAMPLE_CODE = "2000000000015";
const NOT_SCANNED = "Nothing scanned";

export interface Lookup {
  code: string;
  food: Food | null;
}

/** `note` says what happened last. The page owns it, because saving a food clears it. */
export function BarcodePanel({
  note,
  onNote,
  onLookup,
}: {
  note: string;
  onNote: (note: string) => void;
  onLookup: (found: Lookup) => void;
}) {
  const camera = useCamera(onNote);
  const [sample, setSample] = useState(false);
  const [reading, setReading] = useState(false);
  const { form, field } = useForm<Lookup>({
    save: (valueOf) => lookUpBarcode(valueOf("code")),
    onSaved: (found, element) => {
      camera.stop();
      element.reset();
      onLookup(found);
    },
  });
  const scanned = (code: string) => {
    camera.stop();
    const result = lookUpBarcode(code);
    if (result.ok) onLookup(result);
    else showError(result);
  };
  const scanPhoto = async (file: File) => {
    onNote("");
    setReading(true);
    try {
      const code = await readPhoto(file);
      if (code) scanned(code);
      else
        showError({
          title: NOT_SCANNED,
          message: "No barcode found in that photo. Get closer, keep it flat and try again.",
        });
    } catch {
      showError({ title: NOT_SCANNED, message: "That photo couldn’t be scanned. Type the number instead." });
    } finally {
      setReading(false);
    }
  };

  return (
    <Panel span={5} dark>
      <h2>
        Barcode <InfoNote note="scan" />
      </h2>
      {camera.stream ? (
        <>
          <CameraPicture
            stream={camera.stream}
            onCode={scanned}
            onFailed={() => {
              camera.stop();
              onNote("The scanner didn’t load. Type the number instead.");
            }}
          />
          <p>Camera is on. Hold the barcode inside the frame.</p>
          <Button variant="accent" onClick={camera.stop}>
            Stop camera
          </Button>
        </>
      ) : (
        <div className={layout.row}>
          <Button variant="accent" icon="cam" disabled={camera.starting} onClick={() => void camera.start()}>
            Scan with camera
          </Button>
          <label className={styles.fileButton}>
            {reading ? "Reading the photo" : "Scan a photo"}
            <input
              type="file"
              accept="image/*"
              disabled={reading}
              onChange={({ target }) => {
                const file = target.files?.[0];
                target.value = ""; // The same photo can be chosen again.
                if (file) void scanPhoto(file);
              }}
            />
          </label>
        </div>
      )}
      <div role="status">{note && <p className={styles.scanNote}>{note}</p>}</div>
      <form {...form} className={styles.typeCode}>
        <Field label="Or type the number" inputMode="numeric" maxLength={13} autoComplete="off" {...field("code")} />
        <Button type="submit">Look up</Button>
      </form>
      <p>
        <Button
          variant="text"
          aria-expanded={sample}
          onClick={() => {
            setSample(!sample);
          }}
        >
          {sample ? "Hide sample barcode" : "Show a sample barcode"}
        </Button>
      </p>
      {sample && <BarcodePicture code={SAMPLE_CODE} />}
    </Panel>
  );
}

function BarcodePicture({ code }: { code: string }) {
  const { bars, paper } = barcodeColours;
  return (
    <svg className={styles.sample} viewBox="0 0 125 60" role="img" aria-label={`Sample barcode ${code}`}>
      <rect width="125" height="60" fill={paper} />
      {[...barcodeBars(code)].map(
        (bar, index) => bar === "1" && <rect key={index} x={15 + index} y="6" width="1.02" height="42" fill={bars} />,
      )}
      <text x="62" y="57" textAnchor="middle" fontSize="7.5" fill={bars}>
        {code}
      </text>
    </svg>
  );
}

const stopStream = (stream: MediaStream) => {
  for (const track of stream.getTracks()) track.stop();
};

function useCamera(onNote: (note: string) => void) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [starting, setStarting] = useState(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  // Leaving the page turns the camera off too.
  useEffect(
    () => () => {
      if (stream) stopStream(stream);
    },
    [stream],
  );

  const start = async () => {
    onNote("");
    // Browsers leave this out when the page isn't on HTTPS or localhost, whatever the types say.
    const devices = navigator.mediaDevices as MediaDevices | undefined;
    if (!devices) {
      onNote("The camera isn’t available in this view. Scan a photo or type the number instead.");
      return;
    }
    setStarting(true);
    try {
      const next = await devices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } } });
      // They may have left while the browser was asking.
      if (mounted.current) setStream(next);
      else stopStream(next);
    } catch (error) {
      onNote(
        error instanceof DOMException && error.name === "NotFoundError"
          ? "No camera was found. Scan a photo or type the number instead."
          : "The camera is blocked here. Allow it and try again, or scan a photo or type the number.",
      );
    } finally {
      setStarting(false);
    }
  };
  const stop = () => {
    setStream(null);
  };
  return { stream, starting, start, stop };
}

function CameraPicture({
  stream,
  onCode,
  onFailed,
}: {
  stream: MediaStream;
  onCode: (code: string) => void;
  onFailed: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const found = useEffectEvent(onCode);
  const failed = useEffectEvent(onFailed);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    element.srcObject = stream;
    // Stopping the camera while it starts rejects this. There is nothing to do about it.
    element.play().catch(() => undefined);
    return readVideo(
      element,
      (code) => {
        found(code);
      },
      () => {
        failed();
      },
    );
  }, [stream]);
  return (
    <div className={styles.camera}>
      <video ref={video} playsInline muted aria-label="Live camera picture" />
      <span className={styles.frame} />
    </div>
  );
}
