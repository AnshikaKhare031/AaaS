import { redirect } from "next/navigation";
import { getSession } from "./session";

// Verify the admin session in the server component before privileged data reads.
export async function requireAdmin() {
  if (!(await getSession())?.admin) redirect("/admin/login");
}
