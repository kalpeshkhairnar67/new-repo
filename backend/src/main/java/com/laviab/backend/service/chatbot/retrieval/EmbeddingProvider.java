package com.laviab.backend.service.chatbot.retrieval;

import java.util.ArrayList;
import java.util.List;

public interface EmbeddingProvider {

    float[] embed(String text);

    default List<float[]> embedBatch(List<String> texts) {

        List<float[]> embeddings = new ArrayList<>();

        for (String text : texts) {
            embeddings.add(embed(text));
        }

        return embeddings;
    }

    int dimensions();

    String modelName();

    String providerName();

    default boolean isAvailable() {
        return true;
    }
}