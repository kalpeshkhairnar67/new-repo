package com.laviab.backend.service.support;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import com.laviab.backend.exception.SupportException;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class SupportStorageService {
    private static final long MAX_BYTES = 10L * 1024 * 1024;
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp", "pdf", "txt", "doc",
            "docx", "xls", "xlsx");
    private final Path root;

    public SupportStorageService(
            @Value("${app.support.storage-directory:./uploads/support}") String directory) {
        this.root = Paths.get(directory).toAbsolutePath().normalize();
        try {
            Files.createDirectories(root);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not initialize support storage", ex);
        }
    }

    public StoredFile store(MultipartFile file) {
        return store(file, null);
    }

    public StoredFile store(MultipartFile file, String folder) {
        if (file == null || file.isEmpty())
            throw SupportException.badRequest("Choose a file to upload");
        if (file.getSize() > MAX_BYTES)
            throw SupportException.badRequest("File size must not exceed 10 MB");
        String original = StringUtils
                .cleanPath(file.getOriginalFilename() == null ? "attachment" : file.getOriginalFilename());
        if (original.contains("..") || original.contains("/") || original.contains("\\"))
            throw SupportException.badRequest("Invalid filename");
        String extension = extension(original);
        if (!ALLOWED_EXTENSIONS.contains(extension))
            throw SupportException.badRequest("This file type is not allowed");
        String contentType = switch (extension) {
            case "jpg", "jpeg" -> "image/jpeg";
            case "png" -> "image/png";
            case "webp" -> "image/webp";
            case "pdf" -> "application/pdf";
            case "txt" -> "text/plain";
            case "doc" -> "application/msword";
            case "docx" -> "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
            case "xls" -> "application/vnd.ms-excel";
            case "xlsx" -> "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
            default -> "application/octet-stream";
        };
        String filename = UUID.randomUUID() + "." + extension;
        String safeFolder = folder == null ? "" : folder.trim().replaceAll("[^a-zA-Z0-9._-]", "_");
        String key = safeFolder.isEmpty() ? filename : safeFolder + "/" + filename;
        Path target = root.resolve(key).normalize();
        if (!target.startsWith(root))
            throw SupportException.badRequest("Invalid file path");
        try {
            Files.createDirectories(target.getParent());
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not store attachment", ex);
        }
        return new StoredFile(key, contentType, file.getSize());
    }

    public Resource load(String key) {
        try {
            Path path = root.resolve(key).normalize();
            if (!path.startsWith(root) || !Files.exists(path))
                throw SupportException.notFound("Attachment not found");
            Resource resource = new UrlResource(path.toUri());
            if (!resource.exists() || !resource.isReadable())
                throw SupportException.notFound("Attachment not found");
            return resource;
        } catch (IOException ex) {
            throw SupportException.notFound("Attachment not found");
        }
    }

    public void delete(String key) {
        try {
            Files.deleteIfExists(root.resolve(key).normalize());
        } catch (IOException ignored) {
        }
    }

    private String extension(String name) {
        int dot = name.lastIndexOf('.');
        if (dot < 0 || dot == name.length() - 1)
            return "";
        return name.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

    public record StoredFile(String key, String contentType, long size) {
    }
}
