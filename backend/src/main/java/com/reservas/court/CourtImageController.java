package com.reservas.court;

import com.reservas.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.concurrent.TimeUnit;

@RestController
@Tag(name = "Imágenes de Canchas", description = "Galería de fotografías por cancha")
public class CourtImageController {

    private final CourtImageService imageService;

    public CourtImageController(CourtImageService imageService) {
        this.imageService = imageService;
    }

    @GetMapping("/api/canchas/{canchaId}/imagenes")
    @Operation(summary = "Listar imágenes de una cancha")
    public ResponseEntity<List<CourtImageService.CourtImageResponse>> listByCourt(@PathVariable Long canchaId) {
        return ResponseEntity.ok(imageService.listByCourt(canchaId));
    }

    @GetMapping("/api/canchas/imagenes/{imageId}/archivo")
    @Operation(summary = "Obtener archivo de imagen de cancha")
    public ResponseEntity<Resource> serveFile(@PathVariable Long imageId) {
        CourtImageService.LoadedImage loaded = imageService.loadFile(imageId);
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(loaded.mimeType()))
            .cacheControl(CacheControl.maxAge(1, TimeUnit.HOURS).cachePublic())
            .body(loaded.resource());
    }

    @PostMapping(value = "/api/admin/canchas/{canchaId}/imagenes", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Subir imagen para una cancha")
    public ResponseEntity<CourtImageService.CourtImageResponse> upload(
        @PathVariable Long canchaId,
        @RequestParam("file") MultipartFile file,
        @RequestParam(defaultValue = "false") boolean esPrincipal,
        @AuthenticationPrincipal AuthenticatedUser admin
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(imageService.upload(canchaId, file, esPrincipal, admin.getId()));
    }

    @PutMapping(value = "/api/admin/canchas/imagenes/{imageId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Reemplazar imagen existente")
    public ResponseEntity<CourtImageService.CourtImageResponse> replace(
        @PathVariable Long imageId,
        @RequestParam("file") MultipartFile file,
        @AuthenticationPrincipal AuthenticatedUser admin
    ) {
        return ResponseEntity.ok(imageService.replace(imageId, file, admin.getId()));
    }

    @PatchMapping("/api/admin/canchas/{canchaId}/imagenes/{imageId}/principal")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Marcar imagen como principal")
    public ResponseEntity<Void> setPrincipal(
        @PathVariable Long canchaId,
        @PathVariable Long imageId,
        @AuthenticationPrincipal AuthenticatedUser admin
    ) {
        imageService.setPrincipal(canchaId, imageId, admin.getId());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/api/admin/canchas/imagenes/{imageId}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Eliminar imagen de cancha")
    public ResponseEntity<Void> delete(
        @PathVariable Long imageId,
        @AuthenticationPrincipal AuthenticatedUser admin
    ) {
        imageService.delete(imageId, admin.getId());
        return ResponseEntity.noContent().build();
    }
}
