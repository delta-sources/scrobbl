import { NextResponse } from "next/server";
import { ApiCompatError } from "./errors";

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function toXmlValue(value: unknown, key?: string): string {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) {
    return value.map((item) => toXmlValue(item, key)).join("");
  }
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const attrs = Object.entries(obj)
      .filter(([k]) => k.startsWith("@attr") || k.startsWith("@"))
      .map(([k, v]) => {
        if (k === "@attr" && v && typeof v === "object") {
          return Object.entries(v as Record<string, unknown>)
            .map(([ak, av]) => ` ${ak}="${escapeXml(String(av))}"`)
            .join("");
        }
        if (k.startsWith("@")) return ` ${k.slice(1)}="${escapeXml(String(v))}"`;
        return "";
      })
      .join("");
    const children = Object.entries(obj)
      .filter(([k]) => !k.startsWith("@"))
      .map(([k, v]) => {
        if (k === "#text") return escapeXml(String(v));
        if (Array.isArray(v)) return v.map((item) => `<${k}${typeof item === "object" && item && "@attr" in (item as object) ? toXmlValueAttrs(item) : ""}>${toXmlInner(item)}</${k}>`).join("");
        if (typeof v === "object" && v !== null) return `<${k}${toXmlValueAttrs(v)}>${toXmlInner(v)}</${k}>`;
        return `<${k}>${escapeXml(String(v))}</${k}>`;
      })
      .join("");
    if (key) return `<${key}${attrs}>${children}</${key}>`;
    return children;
  }
  if (key) return `<${key}>${escapeXml(String(value))}</${key}>`;
  return escapeXml(String(value));
}

function toXmlValueAttrs(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  const obj = value as Record<string, unknown>;
  if ("@attr" in obj && obj["@attr"] && typeof obj["@attr"] === "object") {
    return Object.entries(obj["@attr"] as Record<string, unknown>).map(([k, v]) => ` ${k}="${escapeXml(String(v))}"`).join("");
  }
  return "";
}

function toXmlInner(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value !== "object") return escapeXml(String(value));
  const obj = value as Record<string, unknown>;
  return Object.entries(obj)
    .filter(([k]) => k !== "@attr")
    .map(([k, v]) => {
      if (k === "#text") return escapeXml(String(v));
      if (Array.isArray(v)) return v.map((item) => `<${k}${toXmlValueAttrs(item)}>${toXmlInner(item)}</${k}>`).join("");
      if (typeof v === "object" && v !== null) return `<${k}${toXmlValueAttrs(v)}>${toXmlInner(v)}</${k}>`;
      return `<${k}>${escapeXml(String(v))}</${k}>`;
    })
    .join("");
}

function objectToXml(body: Record<string, unknown>): string {
  const inner = Object.entries(body)
    .map(([k, v]) => {
      if (Array.isArray(v)) return v.map((item) => `<${k}${toXmlValueAttrs(item)}>${toXmlInner(item)}</${k}>`).join("");
      if (typeof v === "object" && v !== null) return `<${k}${toXmlValueAttrs(v)}>${toXmlInner(v)}</${k}>`;
      return `<${k}>${escapeXml(String(v))}</${k}>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<lfm status="ok">${inner}</lfm>`;
}

export function apiResponse(body: Record<string, unknown>, format: string | null | undefined): NextResponse {
  if (format === "xml") {
    return new NextResponse(objectToXml(body), {
      status: 200,
      headers: { "Content-Type": "application/xml; charset=utf-8" },
    });
  }
  return NextResponse.json(body);
}

export function apiErrorResponse(error: unknown, format: string | null | undefined): NextResponse {
  const err = error instanceof ApiCompatError ? error : new ApiCompatError(2, error instanceof Error ? error.message : "Unknown error");
  if (format === "xml") {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<lfm status="failed"><error code="${err.code}">${escapeXml(err.message)}</error></lfm>`;
    return new NextResponse(xml, { status: err.httpStatus, headers: { "Content-Type": "application/xml; charset=utf-8" } });
  }
  return NextResponse.json({ error: err.code, message: err.message }, { status: err.httpStatus });
}
