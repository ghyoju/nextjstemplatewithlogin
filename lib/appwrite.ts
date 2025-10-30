// src/lib/server/appwrite.js
"use server";
import { Client, Account, Databases, Users, TablesDB } from "node-appwrite";
import { cookies } from "next/headers";

export async function createSessionClient() {

  const cookieStore = await cookies();               // ← await
  const session = cookieStore.get('appwrite-session')?.value;

  const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT!)
    .setProject(process.env.APPWRITE_PROJECT!);

  //const session = await cookies().get("appwrite-session");
  //if (!session || !session.value) {
  //  throw new Error("No session");
 // }

  //client.setSession(session.value);

  if (session) {
    client.setSession(session);
  }

  return {
    get account() {
      return new Account(client);
    },
  };
}


export async function createAdminClient() {

  const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT!)
    .setProject(process.env.APPWRITE_PROJECT!)
    .setKey(process.env.APPWRITE_KEY!);

  return {
    get account() {
      return new Account(client);
    },
    get databases() {
      return new Databases(client);
    },
    get users() {
      return new Users(client);
    },
    get tablesDB() {
      return new TablesDB(client);
    },
  };
}
