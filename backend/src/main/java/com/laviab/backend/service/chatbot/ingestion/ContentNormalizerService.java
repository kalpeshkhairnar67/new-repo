
package com.laviab.backend.service.chatbot.ingestion;

import org.springframework.stereotype.Service;

import javax.swing.text.MutableAttributeSet;
import javax.swing.text.html.HTML;
import javax.swing.text.html.HTMLEditorKit;
import javax.swing.text.html.parser.ParserDelegator;
import java.io.IOException;
import java.io.StringReader;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class ContentNormalizerService {

    private static final Pattern HTML_TAG_PATTERN =
            Pattern.compile("<\\s*[a-zA-Z][^>]*>");

    private static final Pattern MARKDOWN_LINK_PATTERN =
            Pattern.compile("\\[([^\\]]+)]\\(([^)]+)\\)");

    private static final Pattern MARKDOWN_IMAGE_PATTERN =
            Pattern.compile("!\\[([^\\]]*)]\\(([^)]+)\\)");

    private static final Pattern HTML_ENTITY_PATTERN =
            Pattern.compile("&(nbsp|amp|lt|gt|quot|#39);");

    public String normalize(String content) {
        if (content == null || content.isBlank()) {
            return "";
        }

        String normalized = content.trim();

        if (looksLikeHtml(normalized)) {
            normalized = htmlToText(normalized);
        }

        normalized = markdownToText(normalized);
        normalized = decodeCommonEntities(normalized);

        normalized = normalized
                .replace("\r\n", "\n")
                .replace('\r', '\n')
                .replace('\u00A0', ' ');

        normalized = normalized.replaceAll("[ \\t]+", " ");
        normalized = normalized.replaceAll(" *\\n *", "\n");
        normalized = normalized.replaceAll("\\n{3,}", "\n\n");

        return normalized.trim();
    }

    private boolean looksLikeHtml(String content) {
        return HTML_TAG_PATTERN.matcher(content).find();
    }

    private String htmlToText(String html) {
        StringBuilder text = new StringBuilder();

        HTMLEditorKit.ParserCallback callback =
                new HTMLEditorKit.ParserCallback() {

                    private int ignoredElementDepth = 0;

                    @Override
                    public void handleStartTag(
                            HTML.Tag tag,
                            MutableAttributeSet attributes,
                            int position
                    ) {
                        if (isIgnoredElement(tag)) {
                            ignoredElementDepth++;
                            return;
                        }

                        if (ignoredElementDepth == 0
                                && isBlockElement(tag)) {
                            appendNewLine(text);
                        }
                    }

                    @Override
                    public void handleEndTag(
                            HTML.Tag tag,
                            int position
                    ) {
                        if (isIgnoredElement(tag)) {
                            ignoredElementDepth = Math.max(
                                    0,
                                    ignoredElementDepth - 1
                            );
                            return;
                        }

                        if (ignoredElementDepth == 0
                                && isBlockElement(tag)) {
                            appendNewLine(text);
                        }
                    }

                    @Override
                    public void handleSimpleTag(
                            HTML.Tag tag,
                            MutableAttributeSet attributes,
                            int position
                    ) {
                        if (ignoredElementDepth > 0) {
                            return;
                        }

                        if (tag == HTML.Tag.BR
                                || tag == HTML.Tag.HR
                                || tag == HTML.Tag.IMG) {
                            appendNewLine(text);
                        }
                    }

                    @Override
                    public void handleText(
                            char[] data,
                            int position
                    ) {
                        if (ignoredElementDepth == 0) {
                            text.append(data);
                        }
                    }
                };

        try {
            new ParserDelegator().parse(
                    new StringReader(html),
                    callback,
                    true
            );
        } catch (IOException exception) {
            throw new IllegalArgumentException(
                    "Unable to normalize HTML content.",
                    exception
            );
        }

        return text.toString();
    }

    private boolean isIgnoredElement(HTML.Tag tag) {
        return tag == HTML.Tag.SCRIPT
                || tag == HTML.Tag.STYLE;
    }

    private boolean isBlockElement(HTML.Tag tag) {
        String tagName = tag.toString();

        return tag == HTML.Tag.P
                || tag == HTML.Tag.DIV
                || tag == HTML.Tag.H1
                || tag == HTML.Tag.H2
                || tag == HTML.Tag.H3
                || tag == HTML.Tag.H4
                || tag == HTML.Tag.H5
                || tag == HTML.Tag.H6
                || tag == HTML.Tag.UL
                || tag == HTML.Tag.OL
                || tag == HTML.Tag.LI
                || tag == HTML.Tag.BLOCKQUOTE
                || tag == HTML.Tag.TABLE
                || tag == HTML.Tag.TR
                || tag == HTML.Tag.TD
                || tag == HTML.Tag.TH
                || "section".equalsIgnoreCase(tagName)
                || "article".equalsIgnoreCase(tagName);
    }

    private void appendNewLine(StringBuilder text) {
        if (!text.isEmpty()
                && text.charAt(text.length() - 1) != '\n') {
            text.append('\n');
        }
    }

    private String markdownToText(String content) {
        String text = content;

        // Preserve the readable text of Markdown images and links.
        Matcher imageMatcher = MARKDOWN_IMAGE_PATTERN.matcher(text);
        text = imageMatcher.replaceAll("$1");

        Matcher linkMatcher = MARKDOWN_LINK_PATTERN.matcher(text);
        text = linkMatcher.replaceAll("$1");

        // Preserve headings as readable text.
        text = text.replaceAll("(?m)^\\s{0,3}#{1,6}\\s+", "");

        // Preserve list content while removing Markdown markers.
        text = text.replaceAll("(?m)^\\s*[-*+]\\s+", "- ");
        text = text.replaceAll("(?m)^\\s*\\d+\\.\\s+", "- ");

        // Remove fenced code block markers but keep their content.
        text = text.replaceAll("(?m)^\\s*```[^\\n]*$", "");

        // Remove inline code markers.
        text = text.replace("`", "");

        // Remove bold and italic markers.
        text = text.replaceAll("\\*\\*(.*?)\\*\\*", "$1");
        text = text.replaceAll("__(.*?)__", "$1");
        text = text.replaceAll("(?<!\\*)\\*(?!\\*)(.*?)\\*(?!\\*)", "$1");
        text = text.replaceAll("(?<!_)_(?!_)(.*?)_(?!_)", "$1");

        // Remove Markdown blockquote markers.
        text = text.replaceAll("(?m)^\\s*>\\s?", "");

        // Remove horizontal rules.
        text = text.replaceAll("(?m)^\\s*([-*_])\\1{2,}\\s*$", "");

        return text;
    }

    private String decodeCommonEntities(String content) {
        Matcher matcher = HTML_ENTITY_PATTERN.matcher(content);
        StringBuffer result = new StringBuffer();

        while (matcher.find()) {
            String replacement = switch (matcher.group(1)) {
                case "nbsp" -> " ";
                case "amp" -> "&";
                case "lt" -> "<";
                case "gt" -> ">";
                case "quot" -> "\"";
                case "#39" -> "'";
                default -> matcher.group();
            };

            matcher.appendReplacement(
                    result,
                    Matcher.quoteReplacement(replacement)
            );
        }

        matcher.appendTail(result);

        return result.toString();
    }
}
