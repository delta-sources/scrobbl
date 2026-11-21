import { API_ERRORS } from "@/server/dev-api/errors";

export default function ErrorsPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-[28px] bg-white border border-gray-100 p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900">Error Codes</h1>
        <p className="mt-3 text-sm leading-6 text-gray-600">Errors follow Scrobbl-compatible codes. JSON responses include <code className="font-mono bg-[#F7F8FA] px-1 rounded">error</code> and <code className="font-mono bg-[#F7F8FA] px-1 rounded">message</code>; XML responses use <code className="font-mono bg-[#F7F8FA] px-1 rounded">&lt;lfm status="failed"&gt;</code>.</p>
      </div>
      <div className="rounded-[28px] bg-white border border-gray-100 p-6 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-gray-100 text-left text-gray-400"><th className="py-2 pr-4 font-medium">Code</th><th className="py-2 pr-4 font-medium">HTTP</th><th className="py-2 font-medium">Message</th></tr></thead>
          <tbody>
            {Object.values(API_ERRORS).map((e) => (
              <tr key={e.code} className="border-b border-gray-50 last:border-0">
                <td className="py-2 pr-4 font-mono text-gray-800">{e.code}</td>
                <td className="py-2 pr-4 text-gray-500">{e.httpStatus}</td>
                <td className="py-2 text-gray-600">{e.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
