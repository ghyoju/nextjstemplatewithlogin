import HeaderBox from "@/components/HeaderBox";
import { getBanks, getLoggedInUser } from "@/lib/actions/user.actions";
import { Wallet } from "lucide-react";
import React, { Suspense } from "react";

const Home = async ({ searchParams: { id, page } }: SearchParamProps) => {

  const currentPage = Number(page as string) || 1;
  const loggedIn = await getLoggedInUser();
  if (!loggedIn) return

  return (
    <>
      <Suspense fallback={<div>Loading main page...</div>}>

        <section className="home">
          <div className="home-content">
            <header className="home-header">
              <HeaderBox
                type="greeting"
                title="Welcome"
                user={loggedIn?.firstName || "Guest"}
                subtext="Access and Manage your account and transactions efficiently"
              />
            </header>
          </div>
        </section>
      </Suspense>

    </>
  );
};

export default Home;
