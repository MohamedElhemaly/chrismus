"use client";

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

const MAX_CHARS = 500;
const MAX_SECONDS = 60;

type SendState = "idle" | "sending" | "sent" | "error";

const noopSubscribe = () => () => {};
const getCanRecord = () =>
  typeof window !== "undefined" &&
  typeof window.MediaRecorder !== "undefined" &&
  Boolean(navigator.mediaDevices?.getUserMedia);
const getServerCanRecord = () => false;

export function ReplyBox({ slug }: { slug: string }) {
  const [mode, setMode] = useState<"text" | "voice">("text");
  const [text, setText] = useState("");
  const [state, setState] = useState<SendState>("idle");
  const [error, setError] = useState("");
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [clip, setClip] = useState<{ blob: Blob; url: string; name: string } | null>(null);
  const canRecord = useSyncExternalStore(noopSubscribe, getCanRecord, getServerCanRecord);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const tickRef = useRef<number | null>(null);
  const clipUrlRef = useRef<string | null>(null);

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (tickRef.current !== null) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
  }, []);

  useEffect(
    () => () => {
      stopTracks();
      if (clipUrlRef.current) URL.revokeObjectURL(clipUrlRef.current);
    },
    [stopTracks]
  );

  const stopRecording = useCallback(() => {
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
    setRecording(false);
    stopTracks();
  }, [stopTracks]);

  const startRecording = async () => {
    setError("");
    setState("idle");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const candidates = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];
      const mimeType = candidates.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
      const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      rec.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      rec.onstop = () => {
        const type = rec.mimeType || "audio/webm";
        const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
        const blob = new Blob(chunksRef.current, { type });
        if (clipUrlRef.current) URL.revokeObjectURL(clipUrlRef.current);
        const url = URL.createObjectURL(blob);
        clipUrlRef.current = url;
        setClip({ blob, url, name: `reply.${ext}` });
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
      setSeconds(0);
      let elapsed = 0;
      tickRef.current = window.setInterval(() => {
        elapsed += 1;
        setSeconds(Math.min(MAX_SECONDS, elapsed));
        if (elapsed >= MAX_SECONDS) {
          stopRecording();
        }
      }, 1000);
    } catch {
      setError("مش قادر أوصل للمايك. اكتب رسالة بدلًا منه.");
      stopTracks();
    }
  };

  const send = async () => {
    if (state === "sending") return;
    setError("");
    if (mode === "text" && !text.trim()) {
      setError("اكتب حاجة الأول");
      return;
    }
    if (mode === "voice" && !clip) {
      setError("سجّل فويس الأول");
      return;
    }
    setState("sending");
    try {
      const form = new FormData();
      form.append("kind", mode);
      form.append("body", text.trim());
      if (mode === "voice" && clip) {
        form.append("file", new File([clip.blob], clip.name, { type: clip.blob.type }));
      }
      const res = await fetch(`/api/t/${encodeURIComponent(slug)}/reply`, {
        method: "POST",
        body: form,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState("error");
        setError(typeof json.error === "string" ? json.error : "مش قادر أبعت، جرّب تاني");
        return;
      }
      setState("sent");
      setText("");
      setClip(null);
      setSeconds(0);
      if (clipUrlRef.current) {
        URL.revokeObjectURL(clipUrlRef.current);
        clipUrlRef.current = null;
      }
    } catch {
      setState("error");
      setError("مش قادر أبعت، جرّب تاني");
    }
  };

  if (state === "sent") {
    return (
      <div id="reply-box" className="reply-box reply-sent" aria-live="polite">
        <p className="reply-sent-text">وصلت. شكرًا 🤍</p>
      </div>
    );
  }

  return (
    <div id="reply-box" className="reply-box">
      <h3 className="reply-title">ابعتلي حاجة</h3>
      <div className="reply-modes" role="tablist" aria-label="نوع الرسالة">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "text"}
          className={`reply-mode${mode === "text" ? " is-active" : ""}`}
          onClick={() => setMode("text")}
        >
          كلام
        </button>
        {canRecord && (
          <button
            type="button"
            role="tab"
            aria-selected={mode === "voice"}
            className={`reply-mode${mode === "voice" ? " is-active" : ""}`}
            onClick={() => setMode("voice")}
          >
            فويس
          </button>
        )}
      </div>

      <textarea
        className="reply-input"
        maxLength={MAX_CHARS}
        rows={3}
        placeholder={mode === "text" ? "اكتب اللي في بالك…" : "تحب تضيف كلمة مع الفويس؟"}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <p className="reply-count" aria-hidden="true">
        {text.length} / {MAX_CHARS}
      </p>

      {mode === "voice" && (
        <div className="reply-recorder">
          {!recording && !clip && (
            <button type="button" className="reply-rec-btn" onClick={() => void startRecording()}>
              ● سجّل
            </button>
          )}
          {recording && (
            <button type="button" className="reply-rec-btn is-live" onClick={stopRecording}>
              ■ وقّف · {seconds}ث
            </button>
          )}
          {clip && !recording && (
            <>
              <audio className="reply-audio" src={clip.url} controls preload="metadata" />
              <button
                type="button"
                className="reply-again"
                onClick={() => {
                  if (clipUrlRef.current) URL.revokeObjectURL(clipUrlRef.current);
                  clipUrlRef.current = null;
                  setClip(null);
                  setSeconds(0);
                }}
              >
                سجّل تاني
              </button>
            </>
          )}
        </div>
      )}

      {error ? (
        <p className="reply-error" role="alert">
          {error}
        </p>
      ) : null}

      <button
        type="button"
        className="reply-send"
        onClick={() => void send()}
        disabled={state === "sending"}
      >
        {state === "sending" ? "بيتبعت…" : "ابعت"}
      </button>
    </div>
  );
}
