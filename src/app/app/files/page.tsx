import type { Metadata } from "next";
import { product } from "@config";
import { Do, UploadForm } from "@/client/account-forms";
import { fileInUse, listFiles } from "@/server/files";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Files" };

export default async function Page() {
  const ws = await pageWorkspace(), files = listFiles(ws.id);
  return (
    <>
      <h1>Files</h1><p>Keep makers&apos; sheets, manuals and claim papers here. Photos added to a chair are here too.</p>
      <UploadForm accept={product.uploads.types.join(",")} />
      {files.length === 0 && <p>No files yet. Files can be up to {product.uploads.maxMb} MB.</p>}
      <ul className="plainlist">{files.map((f) => <li key={f.id}><a href={`/api/files/${f.id}`}>{f.name}</a>{fileInUse(ws.id, f.id) ? <small>Photo of a chair</small> : <span className="link"><Do path={`/api/files/${f.id}`} method="DELETE" confirm={`Delete ${f.name}?`}>Delete</Do></span>}</li>)}</ul>
    </>
  );
}
