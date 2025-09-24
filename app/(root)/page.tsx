import HeaderBox from "@/components/HeaderBox";
import RightSidebar from "@/components/RightSidebar";
import TotalBalanceBox from "@/components/TotalBalanceBox";
import { getAccount, getAccounts } from "@/lib/actions/bank.actions";
import { getLoggedInUser } from "@/lib/actions/user.actions";
import React from "react";

const Home = async ({ searchParams: { id, page } }: SearchParamProps) => {
  const loggedIn = await getLoggedInUser();

  const accounts = await getAccounts({ userId: loggedIn.$id })
  if (!accounts) return
  const accountsData = accounts?.data
  const appwriteItemId = accountsData[0].appwriteItemId

  console.log("^^^^1^^^^^^^^Home accounts", JSON.stringify(accounts));
  console.log("^^^^2^^^^^^^^Home calling getAccount appwriteItemId", appwriteItemId);
  const account = await getAccount({ appwriteItemId })

  console.log({ accounts, accountsData })

  return (
    <>
      <section className="home">
        <div className="home-content">
          <header className="home-header">
            <HeaderBox
              type="greeting"
              title="Welcome"
              user={loggedIn?.firstName || "Guest"}
              subtext="Access and Manage your account and transactions efficiently"
            />

            <TotalBalanceBox
              accounts={accountsData}
              totalBanks={accounts?.totalBanks}
              totalCurrentBalance={accounts?.totalCurrentBalance}
            />
          </header>
          TRANSACTIONS
        </div>
        <RightSidebar
          user={loggedIn}
          transactions={accounts?.transactions}
          banks={accountsData?.slice(0, 2)}
        />

      </section>
    </>
  );
};

export default Home;
