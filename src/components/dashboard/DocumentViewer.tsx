import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { loadVerificationFile } from "@/lib/firestore/workflows";
import { useEffect, useState } from "react";

/** Shows one private seller document. The file stays in this tab's memory and is dropped on close. */
export default function DocumentViewer({ uid, path, title, onClose }: { uid: string; path: string; title: string; onClose: () => void }) {
  const [file, setFile] = useState<{ url: string; image: boolean } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let url = "";
    let closed = false;
    loadVerificationFile(uid, path).then((blob) => {
      if (closed) return;
      url = URL.createObjectURL(blob);
      setFile({ url, image: blob.type.startsWith("image/") });
    }).catch((reason) => { if (!closed) setError(reason instanceof Error ? reason.message : "Could not open this document."); });
    return () => { closed = true; if (url) URL.revokeObjectURL(url); };
  }, [uid, path]);

  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
    <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription>Private document. Opening it is recorded in the activity log.</DialogDescription>
      {error ? <p role="alert" className="text-red-600">{error}</p> : !file ? <p role="status">Opening document…</p> : <>
        {file.image ? <img src={file.url} alt={title} className="mx-auto max-h-[65vh] w-auto max-w-full rounded-lg object-contain" /> : <p>This document is a PDF.</p>}
        <a href={file.url} target="_blank" rel="noopener noreferrer" className="justify-self-start rounded-xl border px-4 py-2 font-bold text-primary">{file.image ? "Open full size" : "Open PDF"}</a>
      </>}
    </DialogContent>
  </Dialog>;
}
