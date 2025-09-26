import React from "react";
import AnimatedCounter from "./AnimatedCounter";


const WalletBox = ({
  walletBalance,
}: WalletBalanceBoxProps) => {
  return (
    <section className="total-balance">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <p className="total-balance-label">Wallet Balance</p>
          <div className="total-balance-amount flex-center gap-2">
            <AnimatedCounter amount={walletBalance} />
          </div>
        </div>
      </div>
    </section>
  );
};

export default WalletBox;
