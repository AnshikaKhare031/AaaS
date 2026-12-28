import { requireAdmin } from "@/lib/auth/require-admin";
import React from "react";
import { notFound } from "next/navigation";
import { getProductServer } from "@/lib/supabase/products-server";
import EditProductFormClient from "./EditProductFormClient";

interface EditProductPageProps {
  params: Promise<{
    id: string;
  }>;
}

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Edit Product | AasCreation Admin",
  description: "Update product features, price, description and replace image.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminEditProductPage({ params }: EditProductPageProps) {
  await requireAdmin();
  const { id } = await params;
  const product = await getProductServer(id);

  if (!product) {
    notFound();
  }

  return <EditProductFormClient product={product} />;
}
