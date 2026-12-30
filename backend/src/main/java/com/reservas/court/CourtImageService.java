package com.reservas.court;

import com.reservas.audit.AuditService;
import com.reservas.common.TimeConstants;
import com.reservas.common.exception.BusinessException;
import com.reservas.common.exception.ResourceNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class CourtImageService {

    private static final long MAX_FILE_SIZE_BYTES = 5L * 1024L * 1024L;
    private static final Map<String, String> ALLOWED_MIME_TO_EXT = Map.of(
        "image/jpeg", ".jpg",
        "image/jpg", ".jpg",
        "image/png", ".png",
        "image/webp", ".webp"
    );

    public record CourtImageResponse(
        Long id,
        Long canchaId,
        String nombreArchivo,
        String tipoMime,
        long tamanoBytes,
        boolean esPrincipal,
        int orden,
        String url,
        LocalDateTime createdAt
    ) {}

    private final CourtImageRepository imageRepository;
    private final CourtRepository courtRepository;
    private final AuditService auditService;
    private final Path uploadRoot;

    public CourtImageService(
        CourtImageRepository imageRepository,
        CourtRepository courtRepository,
        AuditService auditService,
        @Value("${app.uploads.dir:./uploads/canchas}") String uploadsDir
    ) {
        this.imageRepository = imageRepository;
        this.courtRepository = courtRepository;
        this.auditService = auditService;
        this.uploadRoot = Paths.get(uploadsDir).toAbsolutePath().normalize();
    }

    public List<CourtImageResponse> listByCourt(Long canchaId) {
        return imageRepository.findByCanchaIdOrderByEsPrincipalDescOrdenAscIdAsc(canchaId)
            .stream()
            .map(this::toDto)
            .toList();
    }

    @Transactional
    public CourtImageResponse upload(Long canchaId, MultipartFile file, boolean esPrincipal, Long adminId) {
        Court court = courtRepository.findById(canchaId)
            .orElseThrow(() -> new ResourceNotFoundException("Cancha no encontrada."));

        String ext = validateFile(file);
        List<CourtImage> existing = imageRepository.findByCanchaIdOrderByEsPrincipalDescOrdenAscIdAsc(canchaId);
        boolean makePrincipal = esPrincipal || existing.isEmpty();

        if (makePrincipal) {
            imageRepository.clearPrincipalForCourt(canchaId);
        }

        String storedName = UUID.randomUUID() + ext;
        String relativePath = "cancha-" + canchaId + "/" + storedName;
        storePhysicalFile(relativePath, file);

        LocalDateTime now = TimeConstants.nowBogota().toLocalDateTime();
        CourtImage img = new CourtImage();
        img.setCanchaId(canchaId);
        img.setNombreArchivo(sanitizeOriginalName(file.getOriginalFilename(), storedName));
        img.setRutaRelativa(relativePath);
        img.setTipoMime(file.getContentType().toLowerCase());
        img.setTamanoBytes(file.getSize());
        img.setEsPrincipal(makePrincipal);
        img.setOrden(existing.size());
        img.setCreatedAt(now);
        img = imageRepository.save(img);

        if (makePrincipal) {
            court.setImagenUrl("/api/canchas/imagenes/" + img.getId() + "/archivo");
            court.setUpdatedAt(now);
            courtRepository.save(court);
        }

        auditService.log(adminId, "SUBIR_IMAGEN_CANCHA", "cancha_imagenes", img.getId().toString(),
            "{\"canchaId\":" + canchaId + "}", null);
        return toDto(img);
    }

    @Transactional
    public CourtImageResponse replace(Long imageId, MultipartFile file, Long adminId) {
        CourtImage img = imageRepository.findById(imageId)
            .orElseThrow(() -> new ResourceNotFoundException("Imagen no encontrada."));
        String ext = validateFile(file);

        deletePhysicalFile(img.getRutaRelativa());
        String storedName = UUID.randomUUID() + ext;
        String relativePath = "cancha-" + img.getCanchaId() + "/" + storedName;
        storePhysicalFile(relativePath, file);

        img.setNombreArchivo(sanitizeOriginalName(file.getOriginalFilename(), storedName));
        img.setRutaRelativa(relativePath);
        img.setTipoMime(file.getContentType().toLowerCase());
        img.setTamanoBytes(file.getSize());
        img = imageRepository.save(img);

        auditService.log(adminId, "REEMPLAZAR_IMAGEN_CANCHA", "cancha_imagenes", imageId.toString(), null, null);
        return toDto(img);
    }

    @Transactional
    public void setPrincipal(Long canchaId, Long imageId, Long adminId) {
        Court court = courtRepository.findById(canchaId)
            .orElseThrow(() -> new ResourceNotFoundException("Cancha no encontrada."));
        CourtImage img = imageRepository.findById(imageId)
            .orElseThrow(() -> new ResourceNotFoundException("Imagen no encontrada."));
        if (!img.getCanchaId().equals(canchaId)) {
            throw new BusinessException("La imagen no pertenece a esta cancha.");
        }

        imageRepository.clearPrincipalForCourt(canchaId);
        img.setEsPrincipal(true);
        imageRepository.save(img);

        court.setImagenUrl("/api/canchas/imagenes/" + img.getId() + "/archivo");
        court.setUpdatedAt(TimeConstants.nowBogota().toLocalDateTime());
        courtRepository.save(court);

        auditService.log(adminId, "IMAGEN_PRINCIPAL_CANCHA", "cancha_imagenes", imageId.toString(), null, null);
    }

    @Transactional
    public void delete(Long imageId, Long adminId) {
        CourtImage img = imageRepository.findById(imageId)
            .orElseThrow(() -> new ResourceNotFoundException("Imagen no encontrada."));
        Long canchaId = img.getCanchaId();
        boolean wasPrincipal = img.isEsPrincipal();

        deletePhysicalFile(img.getRutaRelativa());
        imageRepository.delete(img);
        imageRepository.flush();

        if (wasPrincipal) {
            List<CourtImage> remaining = imageRepository.findByCanchaIdOrderByEsPrincipalDescOrdenAscIdAsc(canchaId);
            Court court = courtRepository.findById(canchaId).orElse(null);
            if (!remaining.isEmpty()) {
                CourtImage next = remaining.get(0);
                next.setEsPrincipal(true);
                imageRepository.save(next);
                if (court != null) {
                    court.setImagenUrl("/api/canchas/imagenes/" + next.getId() + "/archivo");
                    courtRepository.save(court);
                }
            } else if (court != null) {
                court.setImagenUrl(null);
                courtRepository.save(court);
            }
        }

        auditService.log(adminId, "ELIMINAR_IMAGEN_CANCHA", "cancha_imagenes", imageId.toString(), null, null);
    }

    public LoadedImage loadFile(Long imageId) {
        CourtImage img = imageRepository.findById(imageId)
            .orElseThrow(() -> new ResourceNotFoundException("Imagen no encontrada."));
        Path target = uploadRoot.resolve(img.getRutaRelativa()).normalize();
        if (!target.startsWith(uploadRoot) || !Files.exists(target)) {
            throw new ResourceNotFoundException("Archivo de imagen no encontrado en almacenamiento.");
        }
        try {
            Resource resource = new UrlResource(target.toUri());
            return new LoadedImage(resource, img.getTipoMime());
        } catch (MalformedURLException e) {
            throw new ResourceNotFoundException("No se pudo leer la imagen.");
        }
    }

    public record LoadedImage(Resource resource, String mimeType) {}

    private String validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("Debes seleccionar un archivo de imagen.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new BusinessException("La imagen supera el tamaño máximo permitido de 5 MB.");
        }
        String mime = file.getContentType() != null ? file.getContentType().toLowerCase() : "";
        String ext = ALLOWED_MIME_TO_EXT.get(mime);
        if (ext == null) {
            throw new BusinessException("Formato inválido. Solo se permiten imágenes JPEG, JPG, PNG o WebP.");
        }
        return ext;
    }

    private void storePhysicalFile(String relativePath, MultipartFile file) {
        try {
            Path target = uploadRoot.resolve(relativePath).normalize();
            if (!target.startsWith(uploadRoot)) {
                throw new BusinessException("Ruta de almacenamiento inválida.");
            }
            Files.createDirectories(target.getParent());
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new BusinessException("No se pudo guardar la imagen en el servidor.");
        }
    }

    private void deletePhysicalFile(String relativePath) {
        try {
            Path target = uploadRoot.resolve(relativePath).normalize();
            if (target.startsWith(uploadRoot)) {
                Files.deleteIfExists(target);
            }
        } catch (IOException ignored) {
        }
    }

    private String sanitizeOriginalName(String original, String fallback) {
        if (original == null || original.isBlank()) return fallback;
        return original.replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    private CourtImageResponse toDto(CourtImage img) {
        return new CourtImageResponse(
            img.getId(),
            img.getCanchaId(),
            img.getNombreArchivo(),
            img.getTipoMime(),
            img.getTamanoBytes(),
            img.isEsPrincipal(),
            img.getOrden(),
            "/api/canchas/imagenes/" + img.getId() + "/archivo",
            img.getCreatedAt()
        );
    }
}
