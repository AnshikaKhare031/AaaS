import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Add Product | AasCreation Admin",
  description: "Create a new handmade product in the store inventory.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AddProductLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
