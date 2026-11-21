import { notFound } from "next/navigation";
import { ApiPlayground } from "@/components/docs/api-playground";
import { METHOD_DOCS } from "@/lib/api-docs";

interface Props {
  params: Promise<{ method: string }>;
}

export default async function MethodPage({ params }: Props) {
  const { method: methodParam } = await params;
  const doc = METHOD_DOCS.find((m) => m.id.toLowerCase() === decodeURIComponent(methodParam).toLowerCase());
  if (!doc) notFound();

  return (
    <div className="space-y-6">
      <div className="rounded-[28px] bg-white border border-gray-100 p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#2A7A5D]">{doc.package}</p>
        <h1 className="mt-2 text-2xl font-bold text-gray-900 font-mono">{doc.id}</h1>
        <p className="mt-3 text-sm leading-6 text-gray-600">{doc.description}</p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-[#F7F8FA] border border-gray-200 px-3 py-1 text-gray-600">HTTP: {doc.http}</span>
          <span className="rounded-full bg-[#F7F8FA] border border-gray-200 px-3 py-1 text-gray-600">Auth: {doc.auth}</span>
        </div>
      </div>

      <div className="rounded-[28px] bg-white border border-gray-100 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Parameters</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-gray-100 text-left text-gray-400"><th className="py-2 pr-4 font-medium">Name</th><th className="py-2 pr-4 font-medium">Required</th><th className="py-2 pr-4 font-medium">Type</th><th className="py-2 font-medium">Description</th></tr></thead>
            <tbody>
              {doc.params.map((p) => (
                <tr key={p.name} className="border-b border-gray-50 last:border-0">
                  <td className="py-2 pr-4 font-mono text-gray-800">{p.name}</td>
                  <td className="py-2 pr-4">{p.required ? <span className="text-red-500 font-medium">Yes</span> : <span className="text-gray-400">No</span>}</td>
                  <td className="py-2 pr-4 text-gray-500">{p.type}</td>
                  <td className="py-2 text-gray-600">{p.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-[28px] bg-white border border-gray-100 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Sample response</h2>
        <pre className="bg-[#111827] text-gray-100 rounded-2xl p-4 text-xs overflow-x-auto"><code>{JSON.stringify(doc.sample, null, 2)}</code></pre>
      </div>

      <ApiPlayground initialMethodId={doc.id} />
    </div>
  );
}
