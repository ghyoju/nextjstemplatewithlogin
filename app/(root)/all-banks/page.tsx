import HeaderBox from "@/components/HeaderBox";
import LoadBankForm from "@/components/LoadBankForm";
import { getAccounts } from "@/lib/actions/bank.actions";
import { getAllBanks, getLoggedInUser } from "@/lib/actions/user.actions";
import React from "react";

const AllBanks = async () => {
  const loggedIn = await getLoggedInUser();
  if (!loggedIn) return
  const banks = await getAllBanks()
  if (!banks) return

  return (
    <section className="payment-transfer">
      <HeaderBox title="Load Bank" subtext="" />
      <section className="size-full pt-5">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-4">Banks with User Details</h1>

          <ul className="space-y-4">
            {banks.map((bank: any) => (
              <li key={bank.$id} className="border rounded-lg p-4 shadow-sm">
                <p className="font-semibold">Bank: {bank.name}</p>
                <p>AccoutType: {bank.subtype}</p>
                <p>SharableId: {bank.sharableId}</p>
                {bank.user ? (
                  <div className="mt-2 pl-4 border-l-2 border-gray-300">
                    <p className="font-medium">User Details:</p>
                    <p>UserId: {bank.user.userId}</p>
                    <p>Username: {bank.user.firstName}  {bank.user.lastName}</p>
                    <p>Email: {bank.user.email}</p>
                  </div>
                ) : (
                  <p className="text-red-500 mt-2">❌ No user found</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </section>
  )
};

export default AllBanks;
