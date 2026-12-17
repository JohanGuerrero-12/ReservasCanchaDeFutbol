package com.reservas.payment;

import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;

@Service
public class WompiSignatureService {

    public String buildIntegritySignature(String reference, long amountInCents, String currency, String integritySecret) {
        if (integritySecret == null || integritySecret.isBlank()) {
            return "";
        }
        String raw = reference + amountInCents + currency + integritySecret;
        return sha256Hex(raw);
    }

    @SuppressWarnings("unchecked")
    public boolean verifyWebhookSignature(Map<String, Object> payload, String headerChecksum, String eventsSecret) {
        if (eventsSecret == null || eventsSecret.isBlank()) {
            return false;
        }
        Object sigObj = payload.get("signature");
        Object dataObj = payload.get("data");
        Object timestampObj = payload.get("timestamp");
        if (!(sigObj instanceof Map<?, ?> sigMap) || !(dataObj instanceof Map<?, ?> dataMap) || timestampObj == null) {
            return false;
        }
        Object propsObj = sigMap.get("properties");
        Object checksumObj = sigMap.get("checksum");
        String expectedChecksum = checksumObj != null ? checksumObj.toString() : headerChecksum;
        if (!(propsObj instanceof List<?> properties) || expectedChecksum == null || expectedChecksum.isBlank()) {
            return false;
        }

        StringBuilder concatenated = new StringBuilder();
        for (Object prop : properties) {
            Object val = resolveNestedProperty((Map<String, Object>) dataMap, prop.toString());
            if (val != null) {
                concatenated.append(val);
            }
        }
        concatenated.append(timestampObj).append(eventsSecret);
        String computed = sha256Hex(concatenated.toString());
        return MessageDigest.isEqual(
            computed.toLowerCase().getBytes(StandardCharsets.UTF_8),
            expectedChecksum.toLowerCase().getBytes(StandardCharsets.UTF_8)
        );
    }

    @SuppressWarnings("unchecked")
    private Object resolveNestedProperty(Map<String, Object> root, String path) {
        String[] parts = path.split("\\.");
        Object current = root;
        for (String part : parts) {
            if (current instanceof Map<?, ?> map) {
                current = ((Map<String, Object>) map).get(part);
            } else {
                return null;
            }
        }
        return current;
    }

    private String sha256Hex(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 no disponible", e);
        }
    }
}
