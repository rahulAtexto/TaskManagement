import { useEffect, useState } from "react";
import axios from "axios";

/**
 * Shows a private picture (proof photo, selfie, signature, ID proof).
 * These files need the login token, so a plain <img src> cannot load them.
 */
export default function AuthImage({ src, alt, className = "" }) {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let objectUrl;
    let cancelled = false;
    setFailed(false);
    axios
      .get(src, {
        responseType: "blob",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      })
      .then((res) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(res.data);
        setUrl(objectUrl);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  if (failed) return <div className={`bg-gray-100 text-gray-400 text-xs flex items-center justify-center ${className}`}>—</div>;
  if (!url) return <div className={`bg-gray-100 animate-pulse ${className}`} />;
  return (
    <a href={url} target="_blank" rel="noreferrer">
      <img src={url} alt={alt} className={`${className.includes("object-contain") ? "" : "object-cover"} ${className}`} />
    </a>
  );
}
