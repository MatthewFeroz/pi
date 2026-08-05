import { afterEach, describe, expect, it } from "vitest";
import { getModel, streamSimple } from "../src/compat.ts";
import { findEnvKeys, getEnvApiKey } from "../src/env-api-keys.ts";
import { getSupportedThinkingLevels } from "../src/models.ts";

const originalMergeGatewayApiKey = process.env.MERGE_GATEWAY_API_KEY;

afterEach(() => {
	if (originalMergeGatewayApiKey === undefined) {
		delete process.env.MERGE_GATEWAY_API_KEY;
	} else {
		process.env.MERGE_GATEWAY_API_KEY = originalMergeGatewayApiKey;
	}
});

describe("Merge Gateway models", () => {
	it("registers Claude Sonnet 4.6 through OpenAI-compatible Responses", () => {
		const model = getModel("merge-gateway", "anthropic/claude-sonnet-4-6");

		expect(model).toMatchObject({
			api: "openai-responses",
			provider: "merge-gateway",
			baseUrl: "https://api-gateway.merge.dev/v1/openai",
			reasoning: true,
			input: ["text", "image"],
			contextWindow: 1000000,
			maxTokens: 128000,
			cost: {
				input: 3,
				output: 15,
				cacheRead: 0.3,
				cacheWrite: 3.75,
			},
			compat: { supportsLongCacheRetention: false },
		});
	});

	it("exposes the model's supported reasoning effort choices", () => {
		const model = getModel("merge-gateway", "anthropic/claude-sonnet-4-6");

		expect(getSupportedThinkingLevels(model)).toEqual(["low", "medium", "high", "max"]);
	});

	it("exposes GPT-5.6 Sol's verified reasoning effort choices", () => {
		const model = getModel("merge-gateway", "openai/gpt-5.6-sol");

		expect(getSupportedThinkingLevels(model)).toEqual(["off", "low", "medium", "high", "xhigh", "max"]);
	});

	it("does not advertise unverified reasoning effort choices", () => {
		const model = getModel("merge-gateway", "qwen/qwen-flash");

		expect(model.reasoning).toBe(false);
		expect(getSupportedThinkingLevels(model)).toEqual(["off"]);
	});

	it("registers the Gateway policy routing sentinel", () => {
		expect(getModel("merge-gateway", "default_routing")).toMatchObject({
			name: "Default Routing",
			api: "openai-responses",
			provider: "merge-gateway",
			baseUrl: "https://api-gateway.merge.dev/v1/openai",
			reasoning: true,
			thinkingLevelMap: {
				off: "none",
				minimal: null,
				low: "low",
				medium: "medium",
				high: "high",
				xhigh: null,
				max: null,
			},
			input: ["text", "image"],
			contextWindow: 128000,
			maxTokens: 16384,
			cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
			compat: { supportsLongCacheRetention: false },
		});
	});

	it("sends normalized reasoning effort to Gateway Responses", async () => {
		const model = getModel("merge-gateway", "openai/gpt-5.6-sol");
		let payload: Record<string, unknown> | undefined;

		await streamSimple(
			model,
			{ messages: [{ role: "user", content: "test", timestamp: 0 }] },
			{
				apiKey: "test-merge-key",
				reasoning: "high",
				onPayload: (value) => {
					payload = value as Record<string, unknown>;
					throw new Error("payload captured");
				},
			},
		).result();

		expect(payload).toMatchObject({
			model: "openai/gpt-5.6-sol",
			max_output_tokens: 128000,
			reasoning: { effort: "high", summary: "auto" },
		});
		expect(payload?.reasoning_effort).toBeUndefined();
	});

	it("sends normalized reasoning effort through the default routing policy", async () => {
		const model = getModel("merge-gateway", "default_routing");
		let payload: Record<string, unknown> | undefined;

		await streamSimple(
			model,
			{ messages: [{ role: "user", content: "test", timestamp: 0 }] },
			{
				apiKey: "test-merge-key",
				reasoning: "high",
				onPayload: (value) => {
					payload = value as Record<string, unknown>;
					throw new Error("payload captured");
				},
			},
		).result();

		expect(payload).toMatchObject({
			model: "default_routing",
			max_output_tokens: 16384,
			reasoning: { effort: "high", summary: "auto" },
		});
	});

	it("resolves MERGE_GATEWAY_API_KEY from the environment", () => {
		process.env.MERGE_GATEWAY_API_KEY = "test-merge-key";

		expect(findEnvKeys("merge-gateway")).toEqual(["MERGE_GATEWAY_API_KEY"]);
		expect(getEnvApiKey("merge-gateway")).toBe("test-merge-key");
	});
});
