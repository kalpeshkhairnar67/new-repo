
package com.laviab.backend.service.chatbot;

import com.laviab.backend.config.chatbot.ChatbotProperties;
import com.laviab.backend.service.chatbot.retrieval.EmbeddingProvider;
import com.laviab.backend.service.chatbot.retrieval.VectorStore;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Locale;

@Component
public class ChatbotProviderRegistry {

    private final LlmProvider llmProvider;
    private final VectorStore vectorStore;
    private final EmbeddingProvider embeddingProvider;

    public ChatbotProviderRegistry(
            List<LlmProvider> llmProviders,
            List<VectorStore> vectorStores,
            List<EmbeddingProvider> embeddingProviders,
            ChatbotProperties chatbotProperties
    ) {
        this.llmProvider = selectProvider(
                llmProviders,
                chatbotProperties.getProviders().getLlm(),
                "LLM"
        );

        this.vectorStore = selectProvider(
                vectorStores,
                chatbotProperties.getProviders().getVectorStore(),
                "Vector store"
        );

        this.embeddingProvider = selectProvider(
                embeddingProviders,
                chatbotProperties.getEmbedding().getProvider(),
                "Embedding"
        );
    }

    private <T> T selectProvider(
            List<T> providers,
            String configuredProvider,
            String providerType
    ) {
        if (configuredProvider == null || configuredProvider.isBlank()) {
            throw new IllegalStateException(
                    providerType + " provider is not configured."
            );
        }

        String expectedProvider = normalize(configuredProvider);

        List<T> matchingProviders = providers.stream()
                .filter(provider -> {
                    String actualProvider = getProviderName(provider);
                    return normalize(actualProvider).equals(expectedProvider);
                })
                .toList();

        if (matchingProviders.isEmpty()) {
            throw new IllegalStateException(
                    "Configured " + providerType + " provider '"
                            + configuredProvider
                            + "' was not found. Available providers: "
                            + getAvailableProviders(providers)
            );
        }

        if (matchingProviders.size() > 1) {
            throw new IllegalStateException(
                    "Multiple " + providerType + " providers found for '"
                            + configuredProvider
                            + "'. Ensure provider names are unique."
            );
        }

        return matchingProviders.get(0);
    }

    private String getProviderName(Object provider) {
        if (provider instanceof LlmProvider llm) {
            return llm.providerName();
        }

        if (provider instanceof VectorStore store) {
            return store.providerName();
        }

        if (provider instanceof EmbeddingProvider embedding) {
            return embedding.providerName();
        }

        throw new IllegalArgumentException(
                "Unsupported chatbot provider type: "
                        + provider.getClass().getName()
        );
    }

    private String getAvailableProviders(List<?> providers) {
        if (providers.isEmpty()) {
            return "none";
        }

        return providers.stream()
                .map(this::getProviderName)
                .toList()
                .toString();
    }

    private String normalize(String value) {
        return value == null
                ? ""
                : value.trim().toLowerCase(Locale.ROOT);
    }

    public LlmProvider getLlmProvider() {
        return llmProvider;
    }

    public VectorStore getVectorStore() {
        return vectorStore;
    }

    public EmbeddingProvider getEmbeddingProvider() {
        return embeddingProvider;
    }
}
