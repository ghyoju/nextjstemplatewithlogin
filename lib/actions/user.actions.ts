import { sensitiveHeaders } from './../../node_modules/@types/node/http2.d';
'use server'

import { ID, Query } from "node-appwrite";
//import { createAdminClient, createSessionClient } from "../appwrite";
import { cookies } from "next/headers";
import { encryptId, extractCustomerIdFromUrl, parseStringify } from './../utils';
import { createAdminClient, createSessionClient } from "../appwrite";
import { CountryCode, CustomSandboxTransaction, ProcessorTokenCreateRequest, ProcessorTokenCreateRequestProcessorEnum, Products } from "plaid";
import { plaidClient } from "../plaid";
import { revalidatePath } from "next/cache";
import { addFundingSource, createDwollaCustomer, getBalanceSourceUrl, processDwollaSimulation } from './dwolla.actions';


const {
  APP_SIMULATE_SANDBOX,
  APPWRITE_DATABASE_ID: DATABASE_ID,
  APPWRITE_USER_COLLECTION_ID: USER_COLLECTION_ID,
  APPWRITE_BANK_COLLECTION_ID: BANK_COLLECTION_ID,
} = process.env

export const getUserInfo = async ({ userId }: getUserInfoProps) => {
  try {
    const { databases } = await createAdminClient();

    const user = await databases.listDocuments(
      DATABASE_ID!,
      USER_COLLECTION_ID!,
      [Query.equal('userId', [userId])]
    )

    return parseStringify(user.documents[0]);
  } catch (error) {
    console.log(error)
  }
}

export const signIn = async ({ email, password }: signInProps) => {
  try {
    const { account } = await createAdminClient();
    const session = await account.createEmailPasswordSession(email, password);
    console.log("  ***************  signin session created", session);

    cookies().set("appwrite-session", session.secret, {
      path: "/",
      httpOnly: true,
      sameSite: "strict",
      secure: true,
    });

    const user = await getUserInfo({ userId: session.userId })
    console.log("  ***************  user from database", user);

    return parseStringify(user)

  } catch (error) {
    console.error('An error occurred while signin:', error)
  }
}

export const signUp = async (userData: SignUpParams) => {

  let newUserAccount;

  try {
    const { account, databases, tablesDB } = await createAdminClient();
    newUserAccount = await account.create(ID.unique(), userData.email, userData.password, `${userData.firstName} ${userData.lastName}`);
    console.log("  ***************  signup user created:", newUserAccount);
    if (!newUserAccount) throw new Error('Error creating user')

    const dwollaCustomerUrl = await createDwollaCustomer({
      ...userData,
      type: 'personal'
    })
    console.log("  ***************  signup dwollaCustomerUrl created:", dwollaCustomerUrl);

    if (!newUserAccount) throw new Error('Error creating DWOLLA customer')

    const dwollaCustomerId = extractCustomerIdFromUrl(dwollaCustomerUrl!);

    console.log("  ***************  signup newUserAccount.$id", newUserAccount.$id);
    const newUser = await databases.createDocument(
      '68b88aef001aa4af447c',
      'users',
      ID.unique(),
      {
        ...userData,
        userId: newUserAccount.$id,
        dwollaCustomerId, dwollaCustomerUrl
      }
    )

    console.log("  ***************  signup db user created:", newUser);
    const session = await account.createEmailPasswordSession(userData.email, userData.password);
    cookies().set("appwrite-session", session.secret, {
      path: "/",
      httpOnly: true,
      sameSite: "strict",
      secure: true,
    });
    return parseStringify(newUser)

  } catch (error) {
    console.error('An error occurred while signup:', error)
  }
}


// ... your initilization functions

export async function getLoggedInUser() {
  try {
    const { account } = await createSessionClient();
    const result = await account.get();
    const user = await getUserInfo({ userId: result.$id })
    return parseStringify(user)
  } catch (error) {
    console.error('An error occurred while getting LoggedinUser:', error)
  }
}


export async function logoutAccount() {
  try {
    const { account } = await createSessionClient();
    cookies().delete('appwwrite-session');
    await account.deleteSession('current');
  } catch (error) {
    console.error('An error occurred while logout:', error)
  }
}

export const createLinkToken = async (user: User) => {
  try {
    const tokenParams = {
      user: {
        client_user_id: user.$id
      },
      client_name: `${user.firstName} ${user.lastName}`,
      products: ['auth', 'transactions'] as Products[],
      language: 'en',
      country_codes: ['US'] as CountryCode[],
    }

    const response = await plaidClient.linkTokenCreate(tokenParams)
    return parseStringify({ linkToken: response.data.link_token })
  } catch (error) {
    console.error('An error occurred while creating linkToken:', error)
  }
}

export const createBankAccount = async ({ userId,
  bankId,
  name,
  subtype,
  accountId,
  accessToken,
  fundingSourceUrl,
  balanceSourceUrl,
  sharableId }: createBankAccountProps) => {
  try {
    const { databases } = await createAdminClient();

    console.log('Creating BankAccount with:', {
      userId,
      bankId,
      name,
      subtype,
      accountId,
      accessToken,
      fundingSourceUrl,
      balanceSourceUrl,
      sharableId
    });

    const { bankAccount } = await databases.createDocument(
      '68b88aef001aa4af447c',
      'banks',
      ID.unique(),
      {
        userId,
        bankId,
        name,
        subtype,
        accountId,
        accessToken,
        fundingSourceUrl,
        balanceSourceUrl,
        sharableId
      }
    )

    return parseStringify(bankAccount);

  } catch (error) {
    console.error('An error occurred while creating BankAccount:', error)
  }
}

export const exchangePublicToken = async ({ publicToken, user }: exchangePublicTokenProps) => {
  try {

    const response = await plaidClient.itemPublicTokenExchange({
      public_token: publicToken
    })

    const accessToken = response.data.access_token;
    const itemId = response.data.item_id;

    const accountResponse = await plaidClient.accountsGet({
      access_token: accessToken,
    })


    const accountData = accountResponse.data.accounts[0];
    /*
        const fruits = ['apple', 'banana', 'cherry'];
        for (const fruit of fruits) {
          console.log(fruit); // Output: apple, banana, cherry
        }
          */


    const request: ProcessorTokenCreateRequest = {
      access_token: accessToken,
      account_id: accountData.account_id,
      processor: 'dwolla' as ProcessorTokenCreateRequestProcessorEnum,
    }

    const processorTokenResponse = await plaidClient.processorTokenCreate(request);
    const processorToken = processorTokenResponse.data.processor_token;

    const fundingSourceUrl = await addFundingSource({
      dwollaCustomerId: user.dwollaCustomerId,
      processorToken,
      bankName: accountData.name,
    })

    if (!fundingSourceUrl) throw Error;

    const balanceSourceUrl = await getBalanceSourceUrl(user.dwollaCustomerId);

    await createBankAccount({
      userId: user.$id,
      bankId: itemId,
      name: accountData.name,
      subtype: accountData.subtype,
      accountId: accountData.account_id,
      accessToken,
      fundingSourceUrl,
      balanceSourceUrl,
      sharableId: encryptId(accountData.account_id)
    })

    revalidatePath('/')

    return parseStringify({
      publicTokenExchange: 'complete'
    })

  } catch (error) {
    console.error('An error occurred while creating exchange token:', error)
  }
}

export const getBanks = async ({ userId }: getBanksProps) => {
  try {
    const { databases } = await createAdminClient();

    const banks = await databases.listDocuments(
      DATABASE_ID!,
      BANK_COLLECTION_ID!,
      [Query.equal('userId', [userId])]
    )

    return parseStringify(banks.documents);
  } catch (error) {
    console.log(error)
  }
}

export const getBank = async ({ documentId }: getBankProps) => {
  try {
    const { databases } = await createAdminClient();

    const banks = await databases.listDocuments(
      DATABASE_ID!,
      BANK_COLLECTION_ID!,
      [Query.equal('$id', [documentId])]
    )

    return parseStringify(banks.documents[0]);
  } catch (error) {
    console.log(error)
  }
}

export const getAllBanks1 = async () => {
  try {
    const { databases } = await createAdminClient();

    const response = await databases.listDocuments(DATABASE_ID!, BANK_COLLECTION_ID!)


    return parseStringify(response.documents)

  } catch (error) {
    console.log(error)
  }
}

export const getAllBanks = async () => {
  try {
    const { databases } = await createAdminClient();

    const banksRes = await databases.listDocuments(
      DATABASE_ID!,
      BANK_COLLECTION_ID!
    );

    // 2. Get all user documents
    const usersRes = await databases.listDocuments(
      DATABASE_ID!,
      USER_COLLECTION_ID!
    );

    const users = usersRes.documents;

    // 3. Map users into an object for quick lookup
    const userMap = users.reduce((acc: any, user: any) => {
      acc[user.$id] = user;
      return acc;
    }, {});

    // 4. Populate user info into each bank
    const populatedBanks = banksRes.documents.map((bank: any) => {
      return {
        ...bank,
        user: userMap[bank.userId] || null,
      };
    });

    //console.log("Populated Banks:", JSON.stringify(populatedBanks, null, 2));
    return parseStringify(populatedBanks);

  } catch (error) {
    console.log(error)
  }
}


export const getBankByAccountId = async ({ accountId }: getBankByAccountIdProps) => {
  try {
    const { databases } = await createAdminClient();

    const banks = await databases.listDocuments(
      DATABASE_ID!,
      BANK_COLLECTION_ID!,
      [Query.equal('accountId', [accountId])]
    )

    if (banks.total !== 1) return null;

    return parseStringify(banks.documents[0]);
  } catch (error) {
    console.log(error)
  }
}

// Create a Dwolla Balance Source using a Plaid Processor Token
export const processPlaidSimulation = async (
  { access_token, amount }: simulatePlaidProps

) => {
  try {
    const simulationResponse = await plaidClient.sandboxTransactionsCreate({
      access_token,
      transactions: [
        {
          amount: parseFloat(amount),
          date_transacted: new Date().toISOString().split("T")[0],
          date_posted: new Date().toISOString().split("T")[0],
          description: "Dwolla Transfer Test",
        },
      ],
    });

    console.log('******************processPlaidSimulation:res:' + JSON.stringify(simulationResponse.data, null, 2));

    const txns = await plaidClient.transactionsGet({
      access_token: access_token,
      start_date: "2025-09-01",
      end_date: "2025-10-30",
    });
    console.log(JSON.stringify(txns.data, null, 2));

    return simulationResponse.data;

  } catch (error) {
    console.error('**************Error Occurred while performing PlaidSimulation ', error)
  }
};


// Create a Dwolla Balance Source using a Plaid Processor Token
export const trySimulatingSandbox = async ({ access_token, amount }: simulatePlaidProps) => {
  try {

    console.log(`******************inside trySimulatingSandbox APP_SIMULATE_SANDBOX: ${APP_SIMULATE_SANDBOX}`);

    if (APP_SIMULATE_SANDBOX !== 'true') {
      return
    }

    console.log(`****************** simulating sandBox with accessToken ${access_token}, amount ${amount} `);

    await processDwollaSimulation();
    await processPlaidSimulation({ access_token, amount });


  } catch (error) {
    console.error('**************Error Occurred while performing All Simulaiton', error)
  }
};

/*

import { Configuration, PlaidApi, PlaidEnvironments } from 'plaid';
import axios from 'axios';

const plaidConfig = new Configuration({
  basePath: PlaidEnvironments.sandbox,
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
      'PLAID-SECRET': process.env.PLAID_SECRET,
    },
  },
});
const plaidClient = new PlaidApi(plaidConfig);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  try {
    const { accessToken, accountId, dwollaSourceId, dwollaDestinationId, amount } = req.body;

    // 1. Create fake Plaid transaction (simulate bank debit)
    const plaidTx = await plaidClient.sandboxTransactionsCreate({
      access_token: accessToken,
      transactions: [
        {
          account_id: accountId,
          date: new Date().toISOString().split('T')[0],
          amount: amount,
          description: 'Dwolla Wallet Funding',
        },
      ],
    });

    // 2. Create Dwolla transfer
    const dwollaRes = await axios.post(
      'https://api-sandbox.dwolla.com/transfers',
      {
        _links: {
          source: { href: `https://api-sandbox.dwolla.com/funding-sources/${dwollaSourceId}` },
          destination: { href: `https://api-sandbox.dwolla.com/funding-sources/${dwollaDestinationId}` },
        },
        amount: { currency: 'USD', value: amount.toString() },
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.DWOLLA_AUTH_TOKEN}`,
          'Content-Type': 'application/json',
          Accept: 'application/vnd.dwolla.v1.hal+json',
        },
      }
    );

    // 3. Optionally simulate Dwolla settlement → processed
    // POST https://api-sandbox.dwolla.com/sandbox-simulations
    await axios.post(
      'https://api-sandbox.dwolla.com/sandbox-simulations',
      { 
        _links: { resource: { href: dwollaRes.headers['location'] } },
        status: 'processed'
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.DWOLLA_AUTH_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );

    return res.status(200).json({
      plaidSimulation: plaidTx.data,
      dwollaTransfer: dwollaRes.headers['location'],
      message: 'Simulated Plaid debit + Dwolla transfer → marked processed.',
    });

  } catch (err) {
    console.error(err.response?.data || err.message);
    return res.status(500).json({ error: 'Simulation failed', details: err.response?.data });
  }
}


*/

/*
try {
  const newUser = await tablesDB.createRow({
    databaseId: '68b05f1200353f1ec07c',
    tableId: 'users',
    rowId: ID.unique(),
    data: {
      ...userData,
      userId: newUserAccount.$id,
      dwollaCustomerId, dwollaCustomerUrl
    },
  });
  console.log('Inside Signup after creating bank');
} catch (error) {
  console.error('Error occurred while creating row', error)
}*/