"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import * as z from "zod";

import { createTransfer } from "@/lib/actions/dwolla.actions";
import { createTransaction } from "@/lib/actions/transaction.actions";
import { getBank, getBankByAccountId, getUserInfo, trySimulatingSandbox } from "@/lib/actions/user.actions";
import { decryptId } from "@/lib/utils";

import { BankDropdown } from "./BankDropdown";
import { Button } from "./ui/button";
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "./ui/form";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

const formSchema = z.object({
    amount: z.string().min(4, "Amount is too short"),
    bank: z.string().min(4, "Please select a valid bank account")
});

const LoadWalletForm = ({ accounts }: PaymentTransferFormProps) => {

    console.log("Inside LoadWalletForm")

    const {
        APPWRITE_DATABASE_ID: DATABASE_ID,
        APPWRITE_USER_COLLECTION_ID: USER_COLLECTION_ID,
        APPWRITE_BANK_COLLECTION_ID: BANK_COLLECTION_ID,
        APP_SIMULATE_SANDBOX,
        NEXT_PUBLIC_APP_SIMULATE_SANDBOX
    } = process.env

    //console.log("LoadWalletForm process.env: ", process.env);
    console.log("LoadWalletForm process.env:DATABASE_ID ", DATABASE_ID);
    console.log("LoadWalletForm process.env:USER_COLLECTION_ID ", USER_COLLECTION_ID);
    console.log("LoadWalletForm process.env:BANK_COLLECTION_ID ", BANK_COLLECTION_ID);
    console.log("LoadWalletForm process.env:APP_SIMULATE_SANDBOX ", APP_SIMULATE_SANDBOX);
    console.log("LoadWalletForm process.env:NEXT_PUBLIC_APP_SIMULATE_SANDBOX ", NEXT_PUBLIC_APP_SIMULATE_SANDBOX);

    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            amount: "",
            bank: "",
        },
    });

    const submit = async (data: z.infer<typeof formSchema>) => {
        setIsLoading(true);

        try {

            const bank = await getBank({ documentId: data.bank });

            console.log("Selected bank: ", bank);

            console.log("Data: ", bank.fundingSourceUrl, bank.balanceSourceUrl, data.amount);

            if (!bank) throw new Error("Bank not found");


            // create transfer params
            const transferParams = {
                sourceFundingSourceUrl: bank.fundingSourceUrl,
                destinationFundingSourceUrl: bank.balanceSourceUrl,
                amount: data.amount,
            };

            // create transfer
            console.log("Creating transfer with transferdata: ", transferParams);
            const transfer = await createTransfer(transferParams);
            console.log("After Creating transfer: ", transfer);

            // create transfer transaction
            const note = `Loading wallet from ${bank.fundingSourceUrl}`
            const email = 'get.email@from.db'
            if (transfer) {
                const transaction = {
                    note: note,
                    amount: parseFloat(data.amount),
                    senderId: bank.userId,
                    senderBankId: bank.$id,
                    receiverId: bank.userId,
                    receiverBankId: bank.$id,
                    email: email,
                    category: 'LoadWallet',
                };

                console.log("Creating transaction in Database with : ", transaction);
                const newTransaction = await createTransaction(transaction);

                console.log("trying simulation with  : ", bank.accessToken, data.amount);
                trySimulatingSandbox({ access_token: bank.accessToken, amount: data.amount });

                if (newTransaction) {
                    form.reset();
                    router.push("/");
                }
            }


        } catch (error) {
            console.error("Submitting create transfer request failed: ", error);
        }

        setIsLoading(false);
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(submit)} className="flex flex-col">
                <FormField
                    control={form.control}
                    name="bank"
                    render={() => (
                        <FormItem className="border-t border-gray-200">
                            <div className="payment-transfer_form-item pb-6 pt-5">
                                <div className="payment-transfer_form-content">
                                    <FormLabel className="text-14 font-medium text-gray-700">
                                        Select Source Bank
                                    </FormLabel>
                                    <FormDescription className="text-12 font-normal text-gray-600">
                                        Select the bank account you want to transfer funds from
                                    </FormDescription>
                                </div>
                                <div className="flex w-full flex-col">
                                    <FormControl>
                                        <BankDropdown
                                            accounts={accounts}
                                            setValue={form.setValue}
                                            destinationObject="bank"
                                            otherStyles="!w-full"
                                        />
                                    </FormControl>
                                    <FormMessage className="text-12 text-red-500" />
                                </div>
                            </div>
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="amount"
                    render={({ field }) => (
                        <FormItem className="border-y border-gray-200">
                            <div className="payment-transfer_form-item py-5">
                                <FormLabel className="text-14 w-full max-w-[280px] font-medium text-gray-700">
                                    Amount
                                </FormLabel>
                                <div className="flex w-full flex-col">
                                    <FormControl>
                                        <Input
                                            placeholder="ex: 5.00"
                                            className="input-class"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage className="text-12 text-red-500" />
                                </div>
                            </div>
                        </FormItem>
                    )}
                />

                <div className="payment-transfer_btn-box">
                    <Button type="submit" className="payment-transfer_btn">
                        {isLoading ? (
                            <>
                                <Loader2 size={20} className="animate-spin" /> &nbsp; Loading...
                            </>
                        ) : (
                            "Loading Wallet"
                        )}
                    </Button>
                </div>
            </form>
        </Form>
    );
};

export default LoadWalletForm;