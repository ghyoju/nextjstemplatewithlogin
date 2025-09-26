import HeaderBox from "@/components/HeaderBox";
import LoadBankForm from "@/components/LoadBankForm";
import { getAccounts } from "@/lib/actions/bank.actions";
import { getLoggedInUser } from "@/lib/actions/user.actions";
import React from "react";

const Send = async () => {
  const loggedIn = await getLoggedInUser();
  if (!loggedIn) return
  const accounts = await getAccounts({ userId: loggedIn.$id })
  if (!accounts) return
  const accountsData = accounts?.data

  return (
    <section className="payment-transfer">
      <HeaderBox title="Load Bank" subtext="" />
      <section className="size-full pt-5">
        <LoadBankForm accounts={accountsData} />
      </section>
    </section>
  )
};

export default Send;
