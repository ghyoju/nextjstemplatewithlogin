'use server'

import { ID } from "node-appwrite";
//import { createAdminClient, createSessionClient } from "../appwrite";
import { cookies } from "next/headers";
import { encryptId, extractCustomerIdFromUrl, parseStringify } from './../utils';
import { createAdminClient, createSessionClient } from "../appwrite";
import { CountryCode, ProcessorTokenCreateRequest, ProcessorTokenCreateRequestProcessorEnum, Products } from "plaid";
import { plaidClient } from "../plaid";
import { revalidatePath } from "next/cache";
import { addFundingSource, createDwollaCustomer } from './dwolla.actions';


const {
  APPWRITE_DATABASE_ID : DATABASE_ID,
  APPWRITE_USER_COLLECTION_ID : USER_COLLECTION_ID,
  APPWRITE_BANK_COLLECTION_ID : BANK_COLLECTION_ID,
}=process.env

export const signIn = async({email, password}:signInProps) =>{
    try{
        const {account} = await createAdminClient();
        const session = await account.createEmailPasswordSession( email, password);
        console.log(parseStringify(session));

        cookies().set("appwrite-session", session.secret, {
        path: "/",
        httpOnly: true,
        sameSite: "strict",
        secure: true,
        });

        return parseStringify(session)
    }catch(error){
        console.error('An error occurred while signin:', error)
    }
}

export const signUp = async( userData: SignUpParams) =>{

  let newUserAccount;

    try{

        console.log('Inside Signup');
        const { account, databases } = await createAdminClient();
        console.log('Inside Signup after createAdminClient'+parseStringify(account));

        newUserAccount= await account.create(ID.unique(), userData.email, userData.password, `${userData.firstName} ${userData.lastName}`);
  
        if (!newUserAccount) throw new Error('Error creating user')
          const dwollaCustomerUrl = await createDwollaCustomer({
            ...userData,
            type: 'personal'
        })

        if (!newUserAccount) throw new Error('Error creating DWOLLA customer')
          const dwollaCustomerId = extractCustomerIdFromUrl(dwollaCustomerUrl);

        


        const newUser= await databases.createDocument(
      DATABASE_ID!,
      BANK_COLLECTION_ID!,
      ID.unique(),
      {
        ...userData,
        userId:newUserAccount.$id,
        dwollaCustomerId,dwollaCustomerUrl
      }
    )

        const session = await account.createEmailPasswordSession( userData.email, userData.password);
        
        
        cookies().set("appwrite-session", session.secret, {
        path: "/",
        httpOnly: true,
        sameSite: "strict",
        secure: true,
    });

        return parseStringify(newUserAccount)

    }catch(error){
        console.error('Error', error);
        console.error('An error occurred while signup:', error)
    }
}


// ... your initilization functions

export async function getLoggedInUser() {
  try {
    const { account } = await createSessionClient();
    const userAccount= await account.get();
    return parseStringify(userAccount)
    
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

export const  createLinkToken=async (user:User)=>{
  try {
    console.log('*****Creating LinkToken')

    const tokenParams={
      user:{
        client_user_id:user.$id
      },
      client_name:`${user.firstName} ${user.lastName}`,
      products:['auth'] as Products[],
      language: 'en',
      country_codes: ['US'] as CountryCode[],
    }

    const response = await plaidClient.linkTokenCreate(tokenParams)
    return parseStringify({linkToken:response.data.link_token})
  } catch (error) {
    console.error('An error occurred while creating linkToken:', error)
  }
}

export const createBankAccount = async ({userId,
      bankId,
      accountId,
      accessToken,
      fundingSourceUrl,
      sharableId}:createBankAccountProps )=>{
  try {

    console.log('*****Creating BankAccount')
    const{databases}= await createAdminClient();
    const {database}= await databases.createDocument(
      DATABASE_ID!,
      BANK_COLLECTION_ID!,
      ID.unique(),
      {
        userId,
      bankId,
      accountId,
      accessToken,
      fundingSourceUrl,
      sharableId
      }
    )


  } catch (error) {
    console.error('An error occurred while creating BankAccount:', error)
  }
}

export const exchangePublicToken=async ({publicToken, user}:exchangePublicTokenProps)=>{
  try {
    console.log('*****exchangePublicToken Entered')
    const response = await plaidClient.itemPublicTokenExchange({
      public_token:publicToken
    })

    const accessToken=response.data.access_token;
    const itemId=response.data.item_id;

    const accountResponse = await plaidClient.accountsBalanceGet({
      access_token:accessToken,
    })

    const accountData= accountResponse.data.accounts[0];

    const request:ProcessorTokenCreateRequest={
      access_token:accessToken,
      account_id:accountData.account_id,
      processor:'dwolla' as ProcessorTokenCreateRequestProcessorEnum,
    }

    console.log('*****calling plaidClient.processorTokenCreate');
    const processorTokenResponse = await plaidClient.processorTokenCreate(request);

    const processorToken = processorTokenResponse.data.processor_token;


    console.log('*****calling addFundingSource');
    const fundingSourceUrl = await addFundingSource({
      dwollaCustomerId:user.dwollaCustomerId,
      processorToken,
      bankName:accountData.name,
    })

    if (!fundingSourceUrl) throw Error;

    await createBankAccount({
      userId:user.$id,
      bankId:itemId,
      accountId:accountData.account_id,
      accessToken,
      fundingSourceUrl,
      sharableId:encryptId(accountData.account_id)
    })

    revalidatePath('/')

    return parseStringify({
      publicTokenExchange:'complete'
    })
  
  } catch (error) {
    console.error('An error occurred while creating exchange token:', error)
  }
}