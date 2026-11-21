import { DocsShell } from "@/components/docs/docs-shell";

export default function ApiDocsLayout({ children }: { children: React.ReactNode }) {
  return <DocsShell>{children}</DocsShell>;
}
