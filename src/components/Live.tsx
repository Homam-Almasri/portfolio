import { useEffect, useRef, useState, type ReactNode } from "react";

interface LiveProps {
  url: string;
  title: string;
  /** what shows until the site is running */
  children: ReactNode;
  /** called with true while the site is running and on screen */
  onBusy: (busy: boolean) => void;
}

/** A picture of a site that turns into the site itself. Nothing is loaded from it before the click. */
export default function Live({ url, title, children, onBusy }: LiveProps) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"off" | "starting" | "on">("off");
  const off = state === "off";

  useEffect(() => {
    if (off || !box.current) return;
    const watch = new IntersectionObserver(([entry]) => onBusy(entry.isIntersecting));
    watch.observe(box.current);
    return () => {
      watch.disconnect();
      onBusy(false);
    };
  }, [off, onBusy]);

  return (
    <div ref={box} className={`live ${off ? "" : "is-open"} ${state === "on" ? "is-on" : ""}`}>
      {children}
      {!off && (
        <div className="live__frame">
          <iframe
            src={url}
            title={`${title}, running live`}
            allow="autoplay; fullscreen"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
            onLoad={() => setState("on")}
          />
        </div>
      )}
      <button className="pill pill--bright" onClick={() => setState(off ? "starting" : "off")}>
        {off ? "Run it here" : state === "on" ? "Close it" : "Starting…"}
      </button>
    </div>
  );
}
