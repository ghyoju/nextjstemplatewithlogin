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
    console.log("  ***************  signin session created", session);

    cookies().set("appwrite-session", session.secret, {
      path: "/",
      httpOnly: true,
      sameSite: "strict",
      secure: true,
    });

    //const user = await getUserInfo({ userId: session.userId })
    //console.log("  ***************  user from database", user);

    //return parseStringify(user)
    return parseStringify(session)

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

    //console.log("  ***************  signup db user created:", newUser);
    const session = await account.createEmailPasswordSession(userData.email, userData.password);
    cookies().set("appwrite-session", session.secret, {
      path: "/",
      httpOnly: true,
      sameSite: "strict",
      secure: true,
    });
    //return parseStringify(newUser)
    return parseStringify(newUserAccount)

  } catch (error) {
    console.error('An error occurred while signup:', error)
  }
}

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