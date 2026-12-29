"use client";
/* «فاکتورها»: the owner's A4 invoice tool (approved demo code), stored on the server. */
import { useEffect, useRef } from "react";
import { mountInvoices } from "@/lib/demo/invoices";

export default function OwnerInvoices() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => (host.current ? mountInvoices(host.current) : undefined), []);
  return <div ref={host} />;
}
