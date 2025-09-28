import Link from 'next/link'
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BankTabItem } from './BankTabItem'
import BankInfo from './BankInfo'
import TransactionsTable from './TransactionsTable'
import { Pagination } from './Pagination'
import TransactionsForLoadingTable from './TransactionsTableForLoading'

const RecentTransactions = ({
  accounts,
  transactions = [],
  loadWalletTransactions = [],
  loadBankTransactions = [],
  transferTransactions = [],
  appwriteItemId,
  page = 1,
}: RecentTransactionsProps) => {
  const rowsPerPage = 10;
  const totalPages = Math.ceil(transactions.length / rowsPerPage);

  const indexOfLastTransaction = page * rowsPerPage;
  const indexOfFirstTransaction = indexOfLastTransaction - rowsPerPage;

  const currentTransactions = transactions.slice(
    indexOfFirstTransaction, indexOfLastTransaction
  )

  return (
    <section className="recent-transactions">

      {(loadWalletTransactions.length > 0) ? (<>
        <header className="flex items-center justify-between">
          <h2 className="recent-transactions-label">Recent Load Wallet Transactions</h2>
          <Link
            href={`/transaction-history/?id=${appwriteItemId}`}
            className="view-all-btn"
          >
            View all
          </Link>
        </header>
        <TransactionsForLoadingTable category="LoadWallet" transactions={loadWalletTransactions} />
      </>
      ) : (
        <> </>)}

      {(loadBankTransactions.length > 0) ? (<>
        <header className="flex items-center justify-between">
          <h2 className="recent-transactions-label">Recent Load Bank Transactions</h2>
          <Link
            href={`/transaction-history/?id=${appwriteItemId}`}
            className="view-all-btn"
          >
            View all
          </Link>
        </header>
        <TransactionsForLoadingTable category="LoadBank" transactions={loadBankTransactions} />
      </>
      ) : (
        <> </>)}

      {(transferTransactions.length > 0) ? (<>
        <header className="flex items-center justify-between">
          <h2 className="recent-transactions-label">Recent Transfer transactions</h2>
          <Link
            href={`/transaction-history/?id=${appwriteItemId}`}
            className="view-all-btn"
          >
            View all
          </Link>
        </header>
        <TransactionsTable transactions={transferTransactions} />
      </>
      ) : (
        <> </>)
      }

      {/* {totalPages > 1 && (
        <div className="my-4 w-full">
          <Pagination totalPages={totalPages} page={page} />
        </div>
      )} */}


    </section >
  )
}

export default RecentTransactions