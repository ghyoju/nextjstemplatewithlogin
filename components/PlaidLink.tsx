import React, { useCallback, useEffect, useState } from "react";
import { Button } from "./ui/button";
import { useRouter } from "next/navigation";

import {
  PlaidLinkOnSuccess,
  PlaidLinkOptions,
  usePlaidLink,
} from "react-plaid-link";
import {
  createLinkToken,
  exchangePublicToken,
} from "@/lib/actions/user.actions";

const PlaidLink = ({ user, variant }: PlaidLinkProps) => {
  const router = useRouter();
  const [token, setToken] = useState("");
  user;
  useEffect(() => {
    const getLinkToken = async () => {
      const data = await createLinkToken(user);
      if (data?.linkToken) {
        setToken(data.linkToken);
      }

    };

    getLinkToken();
  }, [user]);

  const onSuccess = useCallback<PlaidLinkOnSuccess>(
    async (public_token: string) => {
      console.log('inside onSuccess:user:' + JSON.stringify(user))
      await exchangePublicToken({
        publicToken: public_token,
        user,
      });
      router.push("/");
    },
    [user]
  );
  const config: PlaidLinkOptions = {
    token,
    onSuccess,
  };

  const { open, ready } = usePlaidLink(config);

  return (
    <>
      {token ? (
        variant === "primary" ? (
          <Button className="plaidlink-primary" onClick={() => open()}>
            Connect Bank
          </Button>
        ) : variant === "ghost" ? (
          <Button>Connect Bank</Button>
        ) : (
          <Button>Connect Bank</Button>
        )
      ) : (
        <Button disabled>Loading...</Button>
      )}
    </>
  );
};

export default PlaidLink;
