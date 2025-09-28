"use server";

import { Client } from "dwolla-v2";
import { revalidatePath } from "next/cache";
import { parseStringify } from './../utils';

const getEnvironment = (): "production" | "sandbox" => {
  const environment = process.env.DWOLLA_ENV as string;

  switch (environment) {
    case "sandbox":
      return "sandbox";
    case "production":
      return "production";
    default:
      throw new Error(
        "Dwolla environment should either be set to `sandbox` or `production`"
      );
  }
};

const dwollaClient = new Client({
  environment: getEnvironment(),
  key: process.env.DWOLLA_KEY as string,
  secret: process.env.DWOLLA_SECRET as string,
});

// Create a Dwolla Funding Source using a Plaid Processor Token
export const createFundingSource = async (
  options: CreateFundingSourceOptions
) => {

  try {
    return await dwollaClient
      .post(`customers/${options.customerId}/funding-sources`, {
        name: options.fundingSourceName,
        plaidToken: options.plaidToken,
      })
      .then((res) => res.headers.get("location"));
  } catch (err) {
    console.error("Creating a Funding Source Failed: ", err);
  }
};

export const createOnDemandAuthorization = async () => {
  try {
    const onDemandAuthorization = await dwollaClient.post(
      "on-demand-authorizations"
    );
    const authLink = onDemandAuthorization.body._links;
    return authLink;
  } catch (err) {
    console.error("Creating an On Demand Authorization Failed: ", err);
  }
};

export const createDwollaCustomer = async (
  newCustomer: NewDwollaCustomerParams
) => {
  try {
    return await dwollaClient
      .post("customers", newCustomer)
      .then((res) => res.headers.get("location"));
  } catch (err) {
    console.error("Creating a Dwolla Customer Failed: ", err);
  }
};

export const createTransfer = async ({
  sourceFundingSourceUrl,
  destinationFundingSourceUrl,
  amount,
}: TransferParams) => {
  try {
    const requestBody = {
      _links: {
        source: {
          href: sourceFundingSourceUrl,
        },
        destination: {
          href: destinationFundingSourceUrl,
        },
      },
      amount: {
        currency: "USD",
        value: amount,
      },
    };

    console.log("***************DwollaClient Post: ", requestBody);
    return await dwollaClient
      .post("transfers", requestBody)
      .then((res) => res.headers.get("location"));
  } catch (err) {
    console.error("Transfer fund failed: ", err);
  }
};

export const addFundingSource = async ({
  dwollaCustomerId,
  processorToken,
  bankName,
}: AddFundingSourceParams) => {
  try {
    // create dwolla auth link
    const dwollaAuthLinks = await createOnDemandAuthorization();

    // add funding source to the dwolla customer & get the funding source url
    const fundingSourceOptions = {
      customerId: dwollaCustomerId,
      fundingSourceName: bankName,
      plaidToken: processorToken,
      _links: dwollaAuthLinks,
    };
    return await createFundingSource(fundingSourceOptions);
  } catch (err) {
    console.error("Transfer fund failed: ", err);
  }
};

// Create a Dwolla Balance Source using a Plaid Processor Token
export const getBalanceSourceUrl = async (
  dwollaCustomerId: string
) => {
  try {
    // Retrieve user's balance funding source URL
    try {
      const fundingSourcesResponse = await dwollaClient.get(`customers/${dwollaCustomerId}/funding-sources`);
      try {
        const fundingSources = fundingSourcesResponse.body._embedded["funding-sources"];
        const balanceSource = fundingSources.find((source: { type: string; }) => source.type === "balance");
        //return balanceSource?._links.balance?.href
        return balanceSource?._links.self.href
      } catch (error) {
        console.error('Error accessing balance node:', error);
        return null;
      }
    } catch (error) {
      console.error('**************Error Occurred while getting fundingSourcesResponse', error)
    }
  } catch (err) {
    console.error("Getting Balance Source Failed: ", err);
  }
};

// Create a Dwolla Balance Source using a Plaid Processor Token
export const getBalanceAmount = async (
  balanceSourceUrl: string
) => {
  try {
    const balanceResponse = await dwollaClient.get(balanceSourceUrl)
    //console.log('balanceResponse:' + JSON.stringify(balanceResponse))
    return balanceResponse.body.balance.value;
  } catch (error) {
    console.error('**************Error Occurred while getting balanceAmount', error)
  }
};

// Create a Dwolla Balance Source using a Plaid Processor Token
export const processDwollaSimulation = async () => {
  try {
    const simulationResponse = await dwollaClient.post("sandbox-simulations", { /* optionally: type: "bank_transfer" etc */ });
    const body = await simulationResponse.body;
    console.log('******simulationResponse:' + JSON.stringify(simulationResponse))
    revalidatePath('/')
    return simulationResponse.body;
  } catch (error) {
    console.error('**************Error Occurred while performing DwollaSimulation', error)
  }

};