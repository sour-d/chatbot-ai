import { redirect } from "next/navigation";

export default function Home() {
  redirect("/discover"); // middleware bounces unauthenticated to /auth/sign-in
}
