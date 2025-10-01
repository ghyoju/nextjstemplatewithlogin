import MobileNav from "@/components/MobileNav";
import MobileNavbar from "@/components/MobileNav";
import Sidebar from "@/components/Sidebar";
import { getLoggedInUser } from "@/lib/actions/user.actions";
import Image from "next/image";
import { redirect } from "next/navigation";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const loggedIn = await getLoggedInUser();
  if (!loggedIn) {
    console.log("No loggedinUser");
  } else {
    console.log("Yes loggedinUser");
  }
  if (!loggedIn) redirect("/sign-in");
  return (
    <main className="flex h-screen w-full font-inter">
      <Sidebar user={loggedIn} />
      <div className="full size-full flex-col">
        <div className="root-layout">
          <Image
            src="/icons/logo.svg"
            alt="TemapateWithLogin logo"
            height={34}
            width={34}
          />
          <h1 className="text-center text-26 font-ibm-plex-serif font-bold text-black-1">
            Template
          </h1>
          <MobileNav user={loggedIn} />
        </div>
        {children}
      </div>
    </main>
  );
}
