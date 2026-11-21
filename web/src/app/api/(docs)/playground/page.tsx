import { ApiPlayground } from "@/components/docs/api-playground";

export default function PlaygroundPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-[28px] bg-white border border-gray-100 p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900">API Playground</h1>
        <p className="mt-3 text-sm leading-6 text-gray-600">
          Test Scrobbl developer API methods against <code className="font-mono bg-[#F7F8FA] px-1 rounded">/api/2.0</code>. Provide your shared secret to auto-generate <code className="font-mono bg-[#F7F8FA] px-1 rounded">api_sig</code> for signed methods.
        </p>
      </div>
      <ApiPlayground />
    </div>
  );
}
