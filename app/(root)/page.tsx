import HeaderBox from "@/components/HeaderBox";
import RecentTransactions from "@/components/RecentTransactions";
import RightSidebar from "@/components/RightSidebar";
import TotalBalanceBox from "@/components/TotalBalanceBox";
import WalletBalanceBox from "@/components/WalletBalanceBox";
import { getAccount, getAccounts } from "@/lib/actions/bank.actions";
import { getBalanceAmount } from "@/lib/actions/dwolla.actions";
import { getTransactionsByUserId } from "@/lib/actions/transaction.actions";
import { getBanks, getLoggedInUser } from "@/lib/actions/user.actions";
import { Wallet } from "lucide-react";
import React, { Suspense } from "react";

const Home = async ({ searchParams: { id, page } }: SearchParamProps) => {

  const currentPage = Number(page as string) || 1;
  const loggedIn = await getLoggedInUser();
  if (!loggedIn) return
  const accounts = await getAccounts({
    userId: loggedIn.$id
  })
  if (!accounts) return;
  const accountsData = accounts?.data;
  const appwriteItemId = (id as string) || accountsData[0]?.appwriteItemId;
  const account = await getAccount({ appwriteItemId })
  const banks = await getBanks({ userId: loggedIn.$id })
  if (!banks) return;

  const balanceUrl = banks && `${banks[0]?.balanceSourceUrl}/balance`
  console.log("FROM HOME-page.tsx getting balanceamount with balanceUrl: ", balanceUrl);
  const balanceAmount = await getBalanceAmount(balanceUrl);
  const transactions = await getTransactionsByUserId({ userId: loggedIn.$id })

  if (!transactions) return;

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

              {/* <TotalBalanceBox
              accounts={accountsData}
              totalBanks={accounts?.totalBanks}
              totalCurrentBalance={accounts?.totalCurrentBalance}
              totalAvailableBalance={accounts?.totalAvailableBalance}
            /> */}

              <WalletBalanceBox
                walletBalance={balanceAmount || "0.00"}
              />
            </header>
            <RecentTransactions
              //accounts={accountsData}
              transactions={transactions.documents}
              loadWalletTransactions={transactions.loadWallet}
              loadBankTransactions={transactions.loadBank}
              transferTransactions={transactions.transfer}
              //appwriteItemId={appwriteItemId}
              page={currentPage}
            />


          </div>
          {/* <RightSidebar
          user={loggedIn}
          transactions={accounts?.transactions}
          banks={accountsData?.slice(0, 2)}
        /> */}

        </section>
      </Suspense>

    </>
  );
};

export default Home;
