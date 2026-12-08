package com.laviab.backend.config.chatbot;

import com.laviab.backend.service.chatbot.LlmProvider;
import com.laviab.backend.service.chatbot.retrieval.EmbeddingProvider;
import com.laviab.backend.service.chatbot.retrieval.VectorStore;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(
        prefix = "app.chatbot",
        name = "enabled",
        havingValue = "true",
        matchIfMissing = true
)
public class ChatbotStartupHealthCheck implements ApplicationRunner {

    private static final Logger log =
            LoggerFactory.getLogger(ChatbotStartupHealthCheck.class);

    private final LlmProvider llmProvider;
    private final VectorStore vectorStore;
    private final EmbeddingProvider embeddingProvider;

    public ChatbotStartupHealthCheck(
            LlmProvider llmProvider,
            VectorStore vectorStore,
            EmbeddingProvider embeddingProvider
    ) {
        this.llmProvider = llmProvider;
        this.vectorStore = vectorStore;
        this.embeddingProvider = embeddingProvider;
    }

    @Override
    public void run(ApplicationArguments args) {

        log.info("========== CHATBOT CONNECTIVITY CHECK ==========");

        check("GROQ", llmProvider::checkConnection);
        check("PINECONE", vectorStore::checkConnection);

        check("EMBEDDING", () -> {
            float[] vector = embeddingProvider.embed(
                    "LuviaB chatbot connectivity test"
            );

            return vector != null
                    && vector.length == embeddingProvider.dimensions();
        });

        log.info("================================================");
    }

    private void check(String provider, ConnectionCheck connectionCheck) {
        try {
            if (connectionCheck.isConnected()) {
                log.info("[CONNECTED] {} is reachable", provider);
            } else {
                log.error("[DISCONNECTED] {} returned an unsuccessful response",
                        provider);
            }
        } catch (Exception ex) {
            log.error("[DISCONNECTED] {} - {}",
                    provider, ex.getMessage());
        }
    }

    @FunctionalInterface
    private interface ConnectionCheck {
        boolean isConnected() throws Exception;
    }
}