'use server'

import { ID, Query } from "node-appwrite";
//import { createAdminClient, createSessionClient } from "../appwrite";
import { cookies } from "next/headers";
import { encryptId, extractCustomerIdFromUrl, parseStringify } from './../utils';
import { createAdminClient, createSessionClient } from "../appwrite";
import { CountryCode, ProcessorTokenCreateRequest, ProcessorTokenCreateRequestProcessorEnum, Products } from "plaid";
import { plaidClient } from "../plaid";
import { revalidatePath } from "next/cache";
import { addFundingSource, createDwollaCustomer, getBalanceSourceUrl } from './dwolla.actions';


const {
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
    cookies().set("appwrite-session", session.secret, {
      path: "/",
      httpOnly: true,
      sameSite: "strict",
      secure: true,
    });

    const user = await getUserInfo({ userId: session.userId })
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

    if (!newUserAccount) throw new Error('Error creating user')

    const dwollaCustomerUrl = await createDwollaCustomer({
      ...userData,
      type: 'personal'
    })

    if (!newUserAccount) throw new Error('Error creating DWOLLA customer')

    const dwollaCustomerId = extractCustomerIdFromUrl(dwollaCustomerUrl!);

    console.log("signup newUserAccount.$id", newUserAccount.$id);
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
  accountId,
  accessToken,
  fundingSourceUrl,
  balanceSourceUrl,
  sharableId }: createBankAccountProps) => {
  try {
    const { databases } = await createAdminClient();

    const { bankAccount } = await databases.createDocument(
      '68b88aef001aa4af447c',
      'banks',
      ID.unique(),
      {
        userId,
        bankId,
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
    console.log('Inside Signup after getBalanceSourceUrl:balanceSourceUrl:' + balanceSourceUrl);

    await createBankAccount({
      userId: user.$id,
      bankId: itemId,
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