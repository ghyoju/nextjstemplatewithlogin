"use server";

import { ID, Models, Query } from "node-appwrite";
import { createAdminClient } from "../appwrite";
import { parseStringify } from "../utils";

const {
  APPWRITE_DATABASE_ID: DATABASE_ID,
  APPWRITE_USER_COLLECTION_ID: USER_COLLECTION_ID,
  APPWRITE_BANK_COLLECTION_ID: BANK_COLLECTION_ID,
  APPWRITE_TRANSACTION_COLLECTION_ID: TRANSACTION_COLLECTION_ID,
} = process.env;

export const createTransaction = async (transaction: CreateTransactionProps) => {
  try {
    console.log('Creating transaction:', transaction);
    const { databases } = await createAdminClient();
    const newTransaction = await databases.createDocument(
      DATABASE_ID!,
      TRANSACTION_COLLECTION_ID!,
      ID.unique(),
      {
        channel: 'online',
        ...transaction
      }
    )

    return parseStringify(newTransaction);
  } catch (error) {
    console.log(error);
  }
}

export const getTransactionsByBankId = async ({ bankId }: getTransactionsByBankIdProps) => {
  try {

    const { databases } = await createAdminClient();

    const senderTransactions = await databases.listDocuments(
      DATABASE_ID!,
      TRANSACTION_COLLECTION_ID!,
      [Query.equal('senderBankId', bankId)],
    )

    const receiverTransactions = await databases.listDocuments(
      DATABASE_ID!,
      TRANSACTION_COLLECTION_ID!,
      [Query.equal('receiverBankId', bankId)],
    );

    const transactions = {
      total: senderTransactions.total + receiverTransactions.total,
      documents: [
        ...senderTransactions.documents,
        ...receiverTransactions.documents,
      ]
    }

    return parseStringify(transactions);
  } catch (error) {
    console.log(error);
  }
}

export const getTransactionsByUserId = async ({ userId }: getTransactionsByUserIdProps) => {
  try {

    const { databases } = await createAdminClient();

    //const balanceAmount = await getBalanceAmount(`${bank.balanceSourceUrl}/balance`);


    console.log("Getting transactions for userId:", userId);
    const senderTransactions = await databases.listDocuments(
      DATABASE_ID!,
      TRANSACTION_COLLECTION_ID!,
      [Query.equal('senderId', userId)],
    )
    //console.log("senderTransactions:", senderTransactions);
    const populatedSenderTransactions = await populateTransactionsUserAndBank(senderTransactions);
    console.log("populatedSenderTransactions:", populatedSenderTransactions);
    const receiverTransactions = await databases.listDocuments(
      DATABASE_ID!,
      TRANSACTION_COLLECTION_ID!,
      [Query.equal('receiverId', userId)],
    );
    //console.log("receiverTransactions:", receiverTransactions);
    const populatedReceiverTransactions = await populateTransactionsUserAndBank(receiverTransactions);
    console.log("populatedReceiverTransactions:", populatedReceiverTransactions);

    const allTransactions = [...populatedSenderTransactions, ...populatedReceiverTransactions];
    const uniqueTransactions = Array.from(new Map(allTransactions.map(item => [item.$id, item])).values());

    const groupedByCategory = uniqueTransactions.reduce((acc, item) => {
      const category = item.category;
      acc[category] = acc[category] || [];
      acc[category].push(item);
      return acc;
    }, {});

    console.log("groupedByCategory:", groupedByCategory);

    const transactions = {
      total: senderTransactions.total + receiverTransactions.total,
      loadWallet: groupedByCategory.LoadWallet || [],
      loadBank: groupedByCategory.LoadBank || [],
      transfer: groupedByCategory.Transfer || [],
      documents: [
        ...uniqueTransactions
      ]
    }

    // const transactions = {
    //   total: senderTransactions.total + receiverTransactions.total,
    //   documents: [
    //     ...senderTransactions.documents,
    //     ...receiverTransactions.documents
    //   ]
    // }

    //console.log("all populatedReceiverTransactions:", transactions);
    //console.log("all Transactions:", transactions);

    return parseStringify(transactions);
  } catch (error) {
    console.log(error);
  }
}


export const populateTransactionsUserAndBank = async (transactions: Models.DocumentList<Models.DefaultDocument>
) => {
  try {
    const { databases } = await createAdminClient();

    console.log("1. Populating transactions:", transactions);

    const banks = await databases.listDocuments(
      DATABASE_ID!,
      BANK_COLLECTION_ID!
    );
    const users = await databases.listDocuments(
      DATABASE_ID!,
      USER_COLLECTION_ID!
    );
    const userMap = users.documents.reduce((acc: any, user: any) => {
      acc[user.$id] = user;
      return acc;
    }, {});
    const bankMap = banks.documents.reduce((acc: any, bank: any) => {
      acc[bank.$id] = bank;
      return acc;
    }, {});

    const populatedTransactions = transactions.documents.map((transaction: any) => {
      return {
        ...transaction,
        sender: userMap[transaction.senderId].firstName + ' ' + userMap[transaction.senderId].lastName,
        receiver: userMap[transaction.receiverId]?.firstName ? userMap[transaction.receiverId].firstName + ' ' + userMap[transaction.receiverId]?.lastName : 'N/A',
        senderBank: bankMap[transaction.senderBankId].name,
        receiverBank: bankMap[transaction.receiverBankId].name,
      };
    });

    console.log("1. Populated transactions:", populatedTransactions);
    return parseStringify(populatedTransactions);

  } catch (error) {
    console.log(error)
  }
}