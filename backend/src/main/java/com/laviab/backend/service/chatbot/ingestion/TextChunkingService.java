
package com.laviab.backend.service.chatbot.ingestion;

import com.laviab.backend.service.chatbot.retrieval.EmbeddingProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.text.BreakIterator;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
public class TextChunkingService {

    private static final Pattern PARAGRAPH_SEPARATOR =
            Pattern.compile("\\R\\s*\\R");

    private static final Pattern MARKDOWN_HEADING =
            Pattern.compile("^#{1,6}\\s+.+");

    private final EmbeddingProvider embeddingProvider;
    private final int maxChunkSize;
    private final int overlapSize;
    private final int minChunkSize;
    private final double similarityThreshold;

    public TextChunkingService(
            EmbeddingProvider embeddingProvider,

            @Value("${app.chatbot.ingestion.chunk-size:1200}")
            int maxChunkSize,

            @Value("${app.chatbot.ingestion.chunk-overlap:150}")
            int overlapSize,

            @Value("${app.chatbot.ingestion.min-chunk-size:300}")
            int minChunkSize,

            @Value("${app.chatbot.ingestion.semantic-similarity-threshold:0.55}")
            double similarityThreshold) {

        if (maxChunkSize <= 0) {
            throw new IllegalArgumentException(
                    "Maximum chunk size must be greater than zero.");
        }

        if (overlapSize < 0 || overlapSize >= maxChunkSize) {
            throw new IllegalArgumentException(
                    "Chunk overlap must be non-negative and smaller than maximum chunk size.");
        }

        if (minChunkSize < 0 || minChunkSize > maxChunkSize) {
            throw new IllegalArgumentException(
                    "Minimum chunk size must be between zero and maximum chunk size.");
        }

        if (similarityThreshold < -1.0 || similarityThreshold > 1.0) {
            throw new IllegalArgumentException(
                    "Semantic similarity threshold must be between -1 and 1.");
        }

        this.embeddingProvider = embeddingProvider;
        this.maxChunkSize = maxChunkSize;
        this.overlapSize = overlapSize;
        this.minChunkSize = minChunkSize;
        this.similarityThreshold = similarityThreshold;
    }

    /**
     * Creates semantic chunks using embeddings.
     *
     * Similar sentences remain together.
     * A new chunk begins when semantic similarity drops below
     * the configured threshold.
     */
    public List<Chunk> chunk(String content) {

        if (content == null || content.isBlank()) {
            return List.of();
        }

        List<String> semanticUnits = createSemanticUnits(content);

        if (semanticUnits.isEmpty()) {
            return List.of();
        }

        // Generate embeddings for all semantic units.
        List<float[]> embeddings =
                embeddingProvider.embedBatch(semanticUnits);

        validateEmbeddings(semanticUnits, embeddings);

        List<EmbeddedUnit> units = new ArrayList<>();

        for (int i = 0; i < semanticUnits.size(); i++) {
            units.add(new EmbeddedUnit(
                    semanticUnits.get(i),
                    embeddings.get(i)
            ));
        }

        return createSemanticChunks(units);
    }

    /**
     * Splits content into sentences while preserving paragraph
     * and heading context.
     */
    private List<String> createSemanticUnits(String content) {

        String normalized = content
                .replace("\r\n", "\n")
                .replace('\r', '\n')
                .trim();

        String[] paragraphs =
                PARAGRAPH_SEPARATOR.split(normalized);

        List<String> units = new ArrayList<>();

        String pendingHeading = null;

        for (String paragraph : paragraphs) {

            String cleaned = paragraph.trim();

            if (cleaned.isBlank()) {
                continue;
            }

            // Preserve standalone Markdown headings.
            if (MARKDOWN_HEADING.matcher(cleaned).matches()) {
                pendingHeading = cleaned;
                continue;
            }

            List<String> sentences = splitIntoSentences(cleaned);

            for (int i = 0; i < sentences.size(); i++) {

                String sentence = sentences.get(i).trim();

                if (sentence.isBlank()) {
                    continue;
                }

                if (i == 0 && pendingHeading != null) {
                    sentence = pendingHeading + "\n" + sentence;
                    pendingHeading = null;
                }

                // A very long sentence is divided into smaller
                // word-preserving units before embedding.
                units.addAll(splitOversizedText(sentence));
            }
        }

        // Preserve a heading even if it has no following paragraph.
        if (pendingHeading != null) {
            units.add(pendingHeading);
        }

        return units;
    }

    private List<String> splitIntoSentences(String paragraph) {

        List<String> sentences = new ArrayList<>();

        BreakIterator iterator =
                BreakIterator.getSentenceInstance(Locale.ROOT);

        iterator.setText(paragraph);

        int start = iterator.first();

        for (int end = iterator.next();
             end != BreakIterator.DONE;
             start = end, end = iterator.next()) {

            String sentence = paragraph
                    .substring(start, end)
                    .trim();

            if (!sentence.isBlank()) {
                sentences.add(sentence);
            }
        }

        if (sentences.isEmpty() && !paragraph.isBlank()) {
            sentences.add(paragraph);
        }

        return sentences;
    }

    /**
     * Fallback for individual sentences exceeding the maximum
     * chunk size. Splits at word boundaries.
     */
    private List<String> splitOversizedText(String text) {

        if (text.length() <= maxChunkSize) {
            return List.of(text);
        }

        List<String> parts = new ArrayList<>();

        StringBuilder current = new StringBuilder();

        for (String word : text.split("\\s+")) {

            if (word.isBlank()) {
                continue;
            }

            int requiredLength = current.isEmpty()
                    ? word.length()
                    : current.length() + 1 + word.length();

            if (requiredLength > maxChunkSize && !current.isEmpty()) {
                parts.add(current.toString().trim());
                current.setLength(0);
            }

            // Handle a single word longer than the maximum size.
            if (word.length() > maxChunkSize) {

                if (!current.isEmpty()) {
                    parts.add(current.toString().trim());
                    current.setLength(0);
                }

                for (int start = 0;
                     start < word.length();
                     start += maxChunkSize) {

                    int end = Math.min(
                            start + maxChunkSize,
                            word.length()
                    );

                    parts.add(word.substring(start, end));
                }

                continue;
            }

            if (!current.isEmpty()) {
                current.append(" ");
            }

            current.append(word);
        }

        if (!current.isEmpty()) {
            parts.add(current.toString().trim());
        }

        return parts;
    }

    /**
     * Groups semantic units by comparing each new sentence
     * against the centroid of the current chunk.
     */
    private List<Chunk> createSemanticChunks(
            List<EmbeddedUnit> units) {

        List<Chunk> result = new ArrayList<>();

        List<EmbeddedUnit> currentUnits = new ArrayList<>();

        for (EmbeddedUnit candidate : units) {

            if (currentUnits.isEmpty()) {
                currentUnits.add(candidate);
                continue;
            }

            String currentText = combineText(currentUnits);

            int combinedLength =
                    currentText.length() + 1 + candidate.content().length();

            boolean exceedsMaximum =
                    combinedLength > maxChunkSize;

            float[] centroid = calculateCentroid(currentUnits);

            double similarity =
                    cosineSimilarity(centroid, candidate.embedding());

            boolean semanticBoundary =
                    similarity < similarityThreshold
                    && currentText.length() >= minChunkSize;

            if (exceedsMaximum || semanticBoundary) {

                result.add(new Chunk(
                        result.size(),
                        currentText
                ));

                List<EmbeddedUnit> overlapUnits =
                        getOverlapUnits(currentUnits);

                currentUnits = new ArrayList<>(overlapUnits);

                // If overlap plus candidate exceeds the limit,
                // discard overlap rather than create an oversized chunk.
                if (!currentUnits.isEmpty()
                        && combineText(currentUnits).length()
                        + 1 + candidate.content().length()
                        > maxChunkSize) {

                    currentUnits.clear();
                }
            }

            currentUnits.add(candidate);
        }

        if (!currentUnits.isEmpty()) {
            result.add(new Chunk(
                    result.size(),
                    combineText(currentUnits)
            ));
        }

        return List.copyOf(result);
    }

    /**
     * Keeps the final units of the previous chunk as context
     * for the next chunk.
     */
    private List<EmbeddedUnit> getOverlapUnits(
            List<EmbeddedUnit> units) {

        if (overlapSize == 0 || units.isEmpty()) {
            return List.of();
        }

        List<EmbeddedUnit> overlap = new ArrayList<>();

        int characterCount = 0;

        for (int i = units.size() - 1; i >= 0; i--) {

            EmbeddedUnit unit = units.get(i);

            int requiredLength =
                    characterCount + unit.content().length();

            if (requiredLength > overlapSize && !overlap.isEmpty()) {
                break;
            }

            // Keep at least the last semantic unit, even if it
            // is slightly larger than the configured overlap.
            overlap.add(0, unit);
            characterCount = requiredLength;

            if (characterCount >= overlapSize) {
                break;
            }
        }

        return overlap;
    }

    private float[] calculateCentroid(
            List<EmbeddedUnit> units) {

        if (units.isEmpty()) {
            throw new IllegalArgumentException(
                    "Cannot calculate centroid from empty units.");
        }

        int dimensions = units.get(0).embedding().length;

        float[] centroid = new float[dimensions];

        for (EmbeddedUnit unit : units) {

            float[] embedding = unit.embedding();

            for (int i = 0; i < dimensions; i++) {
                centroid[i] += embedding[i];
            }
        }

        for (int i = 0; i < dimensions; i++) {
            centroid[i] /= units.size();
        }

        return centroid;
    }

    private double cosineSimilarity(
            float[] first,
            float[] second) {

        if (first.length != second.length) {
            throw new IllegalArgumentException(
                    "Embedding dimensions do not match.");
        }

        double dotProduct = 0.0;
        double firstMagnitude = 0.0;
        double secondMagnitude = 0.0;

        for (int i = 0; i < first.length; i++) {

            dotProduct += first[i] * second[i];

            firstMagnitude += first[i] * first[i];

            secondMagnitude += second[i] * second[i];
        }

        if (firstMagnitude == 0.0 || secondMagnitude == 0.0) {
            return 0.0;
        }

        return dotProduct
                / (Math.sqrt(firstMagnitude) * Math.sqrt(secondMagnitude));
    }

    private String combineText(List<EmbeddedUnit> units) {

        StringBuilder result = new StringBuilder();

        for (EmbeddedUnit unit : units) {

            if (!result.isEmpty()) {
                result.append("\n");
            }

            result.append(unit.content());
        }

        return result.toString().trim();
    }

    private void validateEmbeddings(
            List<String> texts,
            List<float[]> embeddings) {

        if (embeddings == null || embeddings.size() != texts.size()) {
            throw new IllegalStateException(
                    "Embedding provider returned an unexpected number of embeddings.");
        }

        int expectedDimensions = embeddingProvider.dimensions();

        for (int i = 0; i < embeddings.size(); i++) {

            float[] embedding = embeddings.get(i);

            if (embedding == null
                    || embedding.length != expectedDimensions) {

                throw new IllegalStateException(
                        "Invalid embedding dimensions at semantic unit " + i
                                + ". Expected " + expectedDimensions + ".");
            }
        }
    }

    private record EmbeddedUnit(
            String content,
            float[] embedding) {
    }

    public record Chunk(
            int index,
            String content) {
    }
}
