package com.laviab.backend.service.storage;

import com.laviab.backend.enums.BusinessDocumentType;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;
import java.util.stream.Stream;

/** Stores uploaded business documents on disk, outside any publicly served folder. */
@Service
public class FileStorageService {

    private final Path root;

    public FileStorageService(@Value("${app.uploads.dir:uploads}") String dir) {
        this.root = Paths.get(dir).toAbsolutePath().normalize();
    }

    /** Saves a business document and returns its path relative to the upload root. */
    public String store(
            Long applicationId,
            BusinessDocumentType docType,
            byte[] data,
            String extension
    ) {
        String area = "business/" + applicationId;
        return store(area, docType.name(), data, extension);
    }

    /** Saves a file in a named upload area and returns its relative path. */
    public String store(
            String area,
            String prefix,
            byte[] data,
            String extension
    ) {
        try {
            Path folder = root.resolve(area).normalize();

            if (!folder.startsWith(root)) {
                throw new IllegalArgumentException("Invalid upload area");
            }

            Files.createDirectories(folder);

            String name = prefix + "_" + UUID.randomUUID() + "." + extension;

            Files.write(folder.resolve(name), data);

            return area + "/" + name;

        } catch (IOException e) {
            throw new UncheckedIOException(
                    "Could not save the uploaded file", e
            );
        }
    }

    public Path resolve(String relativePath) {
        Path p = root.resolve(relativePath).normalize();

        if (!p.startsWith(root)) {
            throw new IllegalArgumentException("Invalid file path");
        }

        return p;
    }

    public void delete(String relativePath) {
        try {
            Files.deleteIfExists(resolve(relativePath));
        } catch (IOException ignored) {
            
        }
    }

    public void deleteFolder(Long applicationId) {
        Path folder = root.resolve("business")
                .resolve(String.valueOf(applicationId))
                .normalize();

        if (!folder.startsWith(root) || !Files.exists(folder)) {
            return;
        }

        try (Stream<Path> files = Files.walk(folder)) {
            files.sorted((a, b) -> b.compareTo(a)).forEach(p -> {
                try {
                    Files.deleteIfExists(p);
                } catch (IOException ignored) {
                    
                }
            });
        } catch (IOException ignored) {
            
        }
    }
}
