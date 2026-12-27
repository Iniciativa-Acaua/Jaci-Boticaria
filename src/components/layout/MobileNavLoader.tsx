import { getCurrentUser } from "@/lib/auth/session";
import MobileNav from "./MobileNav";

export default async function MobileNavLoader() {
  const user = await getCurrentUser();
  return (
    <MobileNav
      user={
        user
          ? { name: user.name, avatarUrl: user.avatarUrl, role: user.role }
          : null
      }
    />
  );
}