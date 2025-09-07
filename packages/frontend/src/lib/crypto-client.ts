import { createClient } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-web";
import { CryptoPriceService } from "../generated/crypto_service_connect";

const transport = createConnectTransport({
  baseUrl: "http://localhost:8080",
  useBinaryFormat: false,
});

export const cryptoClient = createClient(CryptoPriceService, transport);

export { CryptoPriceService };
