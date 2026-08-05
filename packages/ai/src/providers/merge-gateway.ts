import { openAIResponsesApi } from "../api/openai-responses.lazy.ts";
import { envApiKeyAuth } from "../auth/helpers.ts";
import { createProvider, type Provider } from "../models.ts";
import { MERGE_GATEWAY_MODELS } from "./merge-gateway.models.ts";

export function mergeGatewayProvider(): Provider<"openai-responses"> {
	return createProvider({
		id: "merge-gateway",
		name: "Merge Gateway",
		baseUrl: "https://api-gateway.merge.dev/v1/openai",
		auth: { apiKey: envApiKeyAuth("Merge Gateway API key", ["MERGE_GATEWAY_API_KEY"]) },
		models: Object.values(MERGE_GATEWAY_MODELS),
		api: openAIResponsesApi(),
	});
}
